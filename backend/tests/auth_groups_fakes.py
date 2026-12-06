from __future__ import annotations

import secrets
from collections import Counter
from datetime import datetime, timezone
from typing import Optional
from uuid import UUID, uuid4

from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

import security
from modules.auth.repository import get_auth_repository
from modules.auth.router import router as auth_router
from modules.groups.repository import RPC_ERRORS, get_groups_repository
from modules.groups.router import router as groups_router


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _rpc_error(code: str):
    status_code, detail = RPC_ERRORS[code]
    raise HTTPException(status_code=status_code, detail=detail)


class FakeStore:
    def __init__(self):
        self.profiles: dict[str, dict] = {}
        self.groups: dict[str, dict] = {}
        self.members: list[dict] = []
        self.deleted_users: list[str] = []

    def add_user(self, name: str = "User", email: Optional[str] = None) -> UUID:
        uid = uuid4()
        self.profiles[str(uid)] = {"id": str(uid), "name": name, "avatar_url": None, "created_at": _now()}
        return uid


class FakeGroupsRepo:
    def __init__(self, store: FakeStore):
        self.s = store

    def get_group(self, group_id):
        g = self.s.groups.get(str(group_id))
        return dict(g) if g else None

    def get_membership(self, group_id, user_id):
        for m in self.s.members:
            if m["group_id"] == str(group_id) and m["user_id"] == str(user_id):
                return {"role": m["role"], "joined_at": m["joined_at"]}
        return None

    def count_members(self, group_id):
        return sum(1 for m in self.s.members if m["group_id"] == str(group_id))

    def list_user_groups(self, user_id):
        counts = Counter(m["group_id"] for m in self.s.members)
        out = []
        for m in self.s.members:
            if m["user_id"] == str(user_id):
                g = dict(self.s.groups[m["group_id"]])
                g["my_role"] = m["role"]
                g["member_count"] = counts[g["id"]]
                out.append(g)
        return sorted(out, key=lambda g: g["created_at"], reverse=True)

    def list_members(self, group_id):
        return [
            {
                "user_id": m["user_id"],
                "name": self.s.profiles[m["user_id"]]["name"],
                "avatar_url": self.s.profiles[m["user_id"]]["avatar_url"],
                "role": m["role"],
                "joined_at": m["joined_at"],
            }
            for m in self.s.members
            if m["group_id"] == str(group_id)
        ]

    def create_group(self, organizer_id, data):
        gid = str(uuid4())
        g = {
            "id": gid,
            "name": data["name"],
            "description": data.get("description"),
            "organizer_id": str(organizer_id),
            "budget": str(data["budget"]),
            "currency": data["currency"],
            "draw_date": data["draw_date"].isoformat(),
            "exchange_date": data["exchange_date"].isoformat(),
            "invite_code": secrets.token_hex(3).upper(),
            "status": "pending",
            "created_at": _now(),
        }
        self.s.groups[gid] = g
        self.s.members.append({"group_id": gid, "user_id": str(organizer_id), "role": "organizer", "joined_at": _now()})
        return dict(g)

    def update_group(self, group_id, fields, expected_status):
        g = self.s.groups[str(group_id)]
        if g["status"] != expected_status:
            raise HTTPException(409, "The group changed while you were editing, reload and try again")
        for k, v in fields.items():
            g[k] = v.isoformat() if hasattr(v, "isoformat") else (str(v) if k == "budget" else v)
        return dict(g)

    def join_group(self, user_id, invite_code):
        g = next((g for g in self.s.groups.values() if g["invite_code"] == invite_code.strip().upper()), None)
        if g is None:
            _rpc_error("GROUP_NOT_FOUND")
        if self.get_membership(g["id"], user_id):
            return UUID(g["id"]), True
        if g["status"] != "pending":
            _rpc_error("GROUP_LOCKED")
        self.s.members.append({"group_id": g["id"], "user_id": str(user_id), "role": "member", "joined_at": _now()})
        return UUID(g["id"]), False

    def leave_group(self, user_id, group_id):
        g = self.s.groups.get(str(group_id))
        if g is None:
            _rpc_error("GROUP_NOT_FOUND")
        m = self.get_membership(group_id, user_id)
        if m is None:
            _rpc_error("GROUP_NOT_FOUND")
        if m["role"] == "organizer":
            _rpc_error("ORGANIZER_CANNOT_LEAVE")
        if g["status"] != "pending":
            _rpc_error("GROUP_LOCKED")
        self.s.members = [
            x for x in self.s.members if not (x["group_id"] == str(group_id) and x["user_id"] == str(user_id))
        ]


class FakeAuthRepo:
    def __init__(self, store: FakeStore):
        self.s = store

    def get_profile(self, user_id):
        p = self.s.profiles.get(str(user_id))
        return dict(p) if p else None

    def create_profile(self, user_id, name):
        self.s.profiles[str(user_id)] = {"id": str(user_id), "name": name, "avatar_url": None, "created_at": _now()}
        return dict(self.s.profiles[str(user_id)])

    def update_profile(self, user_id, fields):
        self.s.profiles[str(user_id)].update(fields)
        return dict(self.s.profiles[str(user_id)])

    def delete_account(self, user_id):
        uid = str(user_id)
        now = datetime.now(timezone.utc)
        for m in self.s.members:
            g = self.s.groups[m["group_id"]]
            if m["user_id"] == uid and g["status"] == "drawn" and datetime.fromisoformat(g["exchange_date"]) > now:
                raise HTTPException(409, "You are in an exchange that has already been drawn.")
        self.s.deleted_users.append(uid)
        self.s.profiles.pop(uid, None)
        organized = {gid for gid, g in self.s.groups.items() if g["organizer_id"] == uid}
        for gid in organized:
            self.s.groups.pop(gid)
        self.s.members = [m for m in self.s.members if m["user_id"] != uid and m["group_id"] not in organized]


class FakeVerifier:

    def verify(self, token: str) -> dict:
        if not token.startswith("valid-"):
            raise security.unauthorized()
        return {"sub": token[len("valid-"):], "email": "user@example.com"}


def build_client(store: FakeStore) -> TestClient:
    app = FastAPI()
    app.include_router(auth_router, prefix="/api/v1")
    app.include_router(groups_router, prefix="/api/v1")
    app.dependency_overrides[security.get_token_verifier] = lambda: FakeVerifier()
    app.dependency_overrides[get_groups_repository] = lambda: FakeGroupsRepo(store)
    app.dependency_overrides[get_auth_repository] = lambda: FakeAuthRepo(store)
    return TestClient(app)


def auth(user_id) -> dict[str, str]:
    return {"Authorization": f"Bearer valid-{user_id}"}
