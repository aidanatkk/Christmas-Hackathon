from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field, field_validator

from database import get_service_client
from security import require_group_member

from modules.draw.repository import DrawRepository

router = APIRouter()


class Note(BaseModel):
    model_config = ConfigDict(extra="forbid")
    note: str = Field(max_length=1000)


class Wish(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=300)
    link: str = Field(default="", max_length=2048)
    price: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    priority: Literal["high", "medium", "low"] = "medium"

    @field_validator("link")
    @classmethod
    def web_link(cls, value):
        if value and not value.startswith(("http://", "https://")):
            raise ValueError("Link must start with http:// or https://")
        return value


def own_key(access):
    return {"group_id": str(access.group_id), "user_id": str(access.user_id)}


def list_for(db, key):
    rows = db.table("wishlists").select("id,user_id,note,wishlist_items(*)").match(key).execute().data
    if not rows:
        return {"id": None, "user_id": key["user_id"], "note": "", "items": []}
    row = rows[0]
    row["items"] = sorted(row.pop("wishlist_items"), key=lambda item: (item["created_at"], item["id"]))
    return row


def ensure_list(db, key):
    db.table("wishlists").upsert(key, on_conflict="group_id,user_id", ignore_duplicates=True).execute()
    return db.table("wishlists").select("id").match(key).single().execute().data["id"]


@router.get("/{group_id}/wishlist")
def own_list(access=Depends(require_group_member), db=Depends(get_service_client)):
    return list_for(db, own_key(access))


@router.patch("/{group_id}/wishlist")
def save_note(body: Note, access=Depends(require_group_member), db=Depends(get_service_client)):
    key = own_key(access)
    db.table("wishlists").upsert({**key, "note": body.note}, on_conflict="group_id,user_id").execute()
    return list_for(db, key)


@router.post("/{group_id}/wishlist/items", status_code=201)
def add_item(body: Wish, access=Depends(require_group_member), db=Depends(get_service_client)):
    list_id = ensure_list(db, own_key(access))
    return db.table("wishlist_items").insert({**body.model_dump(), "wishlist_id": list_id}).execute().data[0]


def item_filter(access, item_id, db):
    rows = db.table("wishlists").select("id").match(own_key(access)).execute().data
    if not rows:
        raise HTTPException(404, "Item not found")
    return {"id": str(item_id), "wishlist_id": rows[0]["id"]}


@router.patch("/{group_id}/wishlist/items/{item_id}")
def edit_item(item_id: UUID, body: Wish, access=Depends(require_group_member), db=Depends(get_service_client)):
    rows = db.table("wishlist_items").update(body.model_dump()).match(item_filter(access, item_id, db)).execute().data
    if not rows:
        raise HTTPException(404, "Item not found")
    return rows[0]


@router.delete("/{group_id}/wishlist/items/{item_id}")
def delete_item(item_id: UUID, access=Depends(require_group_member), db=Depends(get_service_client)):
    rows = db.table("wishlist_items").delete().match(item_filter(access, item_id, db)).execute().data
    if not rows:
        raise HTTPException(404, "Item not found")
    return {"detail": "Removed"}


@router.get("/{group_id}/recipient-wishlist")
def recipient_list(access=Depends(require_group_member), db=Depends(get_service_client)):
    recipient = DrawRepository(db).recipient(access.group_id, access.user_id)
    if not recipient:
        raise HTTPException(404, "The draw has not happened yet")
    key = {"group_id": str(access.group_id), "user_id": recipient["receiver_id"]}
    return {**list_for(db, key), "name": recipient["name"]}
