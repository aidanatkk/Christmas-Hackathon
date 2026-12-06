from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ProfileOut(BaseModel):
    id: UUID
    name: str
    avatar_url: Optional[str] = None
    email: Optional[str] = None
    created_at: datetime


class ProfileUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    avatar_url: Optional[str] = Field(default=None, max_length=500)

    @field_validator("name")
    @classmethod
    def strip_name(cls, v):
        if v is None:
            return v
        v = v.strip()
        if not v:
            raise ValueError("Name must not be empty")
        return v

    @field_validator("avatar_url")
    @classmethod
    def https_only(cls, v):
        if v is not None and not v.startswith("https://"):
            raise ValueError("avatar_url must start with https://")
        return v
