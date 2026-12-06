import os
from datetime import datetime, timezone

from fastapi import HTTPException

AFTER_DRAW_OK = {"name", "description", "exchange_date"}
CAN_BE_NULL = {"description"}


def invite_link(code):
    base = os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/")
    return f"{base}/join/{code}"


def to_dt(value):
    if isinstance(value, datetime):
        return value
    return datetime.fromisoformat(str(value).replace("Z", "+00:00"))


def group_out(group, my_role, member_count):
    out = dict(group)
    out["my_role"] = my_role
    out["member_count"] = member_count
    out["invite_link"] = invite_link(group["invite_code"])
    return out


class GroupsService:
    def __init__(self, repo):
        self.repo = repo

    def create_group(self, user_id, data):
        if data.exchange_date <= datetime.now(timezone.utc):
            raise HTTPException(400, "exchange_date must be in the future")
        group = self.repo.create_group(user_id, data.model_dump())
        return group_out(group, "organizer", 1)

    def list_groups(self, user_id):
        groups = self.repo.list_user_groups(user_id)
        return [group_out(g, g["my_role"], g["member_count"]) for g in groups]

    def get_group(self, group, my_role):
        return group_out(group, my_role, self.repo.count_members(group["id"]))

    def update_group(self, group, data):
        fields = data.model_dump(exclude_unset=True)
        if not fields:
            raise HTTPException(400, "Nothing to update")
        for key, value in fields.items():
            if value is None and key not in CAN_BE_NULL:
                raise HTTPException(400, f"{key} cannot be empty")

        if group["status"] == "completed":
            raise HTTPException(409, "The exchange is completed and can no longer be edited")
        if group["status"] == "drawn":
            blocked = sorted(set(fields) - AFTER_DRAW_OK)
            if blocked:
                raise HTTPException(409, "After the draw these fields cannot change: " + ", ".join(blocked))

        draw_date = to_dt(fields.get("draw_date", group["draw_date"]))
        exchange_date = to_dt(fields.get("exchange_date", group["exchange_date"]))
        if exchange_date <= draw_date:
            raise HTTPException(400, "exchange_date must be after draw_date")

        updated = self.repo.update_group(group["id"], fields, group["status"])
        return group_out(updated, "organizer", self.repo.count_members(group["id"]))

    def join_group(self, user_id, code):
        group_id, already = self.repo.join_group(user_id, code)
        group = self.repo.get_group(group_id)
        member = self.repo.get_membership(group_id, user_id)
        out = group_out(group, member["role"], self.repo.count_members(group_id))
        out["already_member"] = already
        return out

    def leave_group(self, user_id, group_id):
        self.repo.leave_group(user_id, group_id)

    def list_members(self, group_id):
        return self.repo.list_members(group_id)
