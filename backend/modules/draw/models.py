
from uuid import UUID
from pydantic import BaseModel, ConfigDict


class ExclusionCreate(BaseModel):
    model_config = ConfigDict(extra='forbid')
    user_id: UUID
    excluded_user_id: UUID


class ExclusionOut(ExclusionCreate):
    model_config = ConfigDict(extra='ignore')
    id: UUID


class DrawStatus(BaseModel):
    status: str
    participant_count: int


class DrawOut(DrawStatus):
    success: bool


class RecipientOut(BaseModel):
    receiver_id: UUID
    name: str
    avatar_url: str | None = None
