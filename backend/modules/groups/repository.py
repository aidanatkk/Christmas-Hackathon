from collections import Counter
from uuid import UUID

from fastapi import HTTPException
from postgrest.exceptions import APIError

RPC_ERRORS = {
    "GROUP_NOT_FOUND": (404, "Group not found"),
    "GROUP_LOCKED": (409, "The draw has already happened, group members can no longer change"),
    "ORGANIZER_CANNOT_LEAVE": (409, "The organizer cannot leave their own group"),
    "INVITE_CODE_EXHAUSTED": (500, "Could not generate an invite code, try again"),
}


def raise_rpc_error(e):
    if e.code == "23503":
        raise HTTPException(401, "Account not found, please sign in again") from e
    text = f"{e.message or ''} {e.details or ''}"
    for code, (status, detail) in RPC_ERRORS.items():
        if code in text:
            raise HTTPException(status, detail) from e
    raise e


def to_json(fields):
    out = {}
    for k, v in fields.items():
        if hasattr(v, "isoformat"):
            v = v.isoformat()
        elif k == "budget" and v is not None:
            v = str(v)
        out[k] = v
    return out


class GroupsRepository:
    def __init__(self, db):
        self.db = db

    def get_group(self, group_id):
        res = self.db.table("groups").select("*").eq("id", str(group_id)).limit(1).execute()
        return res.data[0] if res.data else None

    def get_membership(self, group_id, user_id):
        res = (
            self.db.table("group_members")
            .select("role, joined_at")
            .eq("group_id", str(group_id))
            .eq("user_id", str(user_id))
            .limit(1)
            .execute()
        )
        return res.data[0] if res.data else None

    def count_members(self, group_id):
        res = self.db.table("group_members").select("id", count="exact").eq("group_id", str(group_id)).execute()
        return res.count or 0

    def list_user_groups(self, user_id):
        res = self.db.table("group_members").select("role, groups(*)").eq("user_id", str(user_id)).execute()
        rows = [r for r in res.data if r.get("groups")]
        if not rows:
            return []

        ids = [r["groups"]["id"] for r in rows]
        all_members = self.db.table("group_members").select("group_id").in_("group_id", ids).execute()
        counts = Counter(m["group_id"] for m in all_members.data)

        groups = []
        for r in rows:
            g = dict(r["groups"])
            g["my_role"] = r["role"]
            g["member_count"] = counts.get(g["id"], 0)
            groups.append(g)
        groups.sort(key=lambda g: g["created_at"], reverse=True)
        return groups

    def list_members(self, group_id):
        res = (
            self.db.table("group_members")
            .select("user_id, role, joined_at, profiles(name, avatar_url)")
            .eq("group_id", str(group_id))
            .order("joined_at")
            .execute()
        )
        members = []
        for r in res.data:
            p = r.get("profiles") or {}
            members.append({
                "user_id": r["user_id"],
                "name": p.get("name", ""),
                "avatar_url": p.get("avatar_url"),
                "role": r["role"],
                "joined_at": r["joined_at"],
            })
        return members

    def create_group(self, organizer_id, data):
        params = {
            "p_user_id": str(organizer_id),
            "p_name": data["name"],
            "p_description": data.get("description"),
            "p_budget": str(data["budget"]),
            "p_currency": data["currency"],
            "p_draw_date": data["draw_date"].isoformat(),
            "p_exchange_date": data["exchange_date"].isoformat(),
        }
        try:
            res = self.db.rpc("create_group_with_organizer", params).execute()
        except APIError as e:
            raise_rpc_error(e)
        return res.data[0] if isinstance(res.data, list) else res.data

    def update_group(self, group_id, fields, expected_status):
        res = (
            self.db.table("groups")
            .update(to_json(fields))
            .eq("id", str(group_id))
            .eq("status", expected_status)
            .execute()
        )
        if not res.data:
            raise HTTPException(409, "The group changed while you were editing, reload and try again")
        return res.data[0]

    def join_group(self, user_id, code):
        try:
            res = self.db.rpc("join_group_by_code", {"p_user_id": str(user_id), "p_invite_code": code}).execute()
        except APIError as e:
            raise_rpc_error(e)
        row = res.data[0]
        return UUID(row["group_id"]), bool(row["already_member"])

    def leave_group(self, user_id, group_id):
        try:
            self.db.rpc("leave_group", {"p_user_id": str(user_id), "p_group_id": str(group_id)}).execute()
        except APIError as e:
            raise_rpc_error(e)


def get_groups_repository():
    from database import get_service_client
    return GroupsRepository(get_service_client())
