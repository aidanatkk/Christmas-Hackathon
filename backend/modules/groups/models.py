from datetime import datetime
from decimal import Decimal
from typing import Annotated, Literal, Optional
from uuid import UUID

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, field_validator, model_validator

MAX_BUDGET = Decimal("100000000")


def clean_name(v):
    if v is None:
        return v
    v = v.strip()
    if not v:
        raise ValueError("Name must not be empty")
    return v


def clean_description(v):
    if v is None:
        return v
    v = v.strip()
    return v or None


def need_tz(v):
    if v is not None and v.tzinfo is None:
        raise ValueError("Date must have a timezone, e.g. 2026-12-20T18:00:00+05:00")
    return v


Name = Annotated[str, Field(min_length=1, max_length=100), AfterValidator(clean_name)]
Description = Annotated[Optional[str], Field(max_length=500), AfterValidator(clean_description)]
Budget = Annotated[Decimal, Field(gt=0, le=MAX_BUDGET)]
Currency = Annotated[str, Field(pattern=r"^[A-Z]{3}$")]
TzDate = Annotated[datetime, AfterValidator(need_tz)]


class GroupCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Name
    description: Description = None
    budget: Budget
    currency: Currency = "KZT"
    draw_date: TzDate
    exchange_date: TzDate

    @model_validator(mode="after")
    def check_dates(self):
        if self.exchange_date <= self.draw_date:
            raise ValueError("exchange_date must be after draw_date")
        return self


class GroupUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Optional[Name] = None
    description: Description = None
    budget: Optional[Budget] = None
    currency: Optional[Currency] = None
    draw_date: Optional[TzDate] = None
    exchange_date: Optional[TzDate] = None


class JoinGroupRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    invite_code: str = Field(min_length=4, max_length=16)

    @field_validator("invite_code")
    @classmethod
    def upper_code(cls, v):
        return v.strip().upper()


class GroupOut(BaseModel):
    id: UUID
    name: str
    description: Optional[str] = None
    organizer_id: UUID
    budget: Decimal
    currency: str
    draw_date: datetime
    exchange_date: datetime
    invite_code: str
    invite_link: str
    status: Literal["pending", "drawn", "completed"]
    created_at: datetime
    my_role: Literal["organizer", "member"]
    member_count: int


class JoinGroupOut(GroupOut):
    already_member: bool


class MemberOut(BaseModel):
    user_id: UUID
    name: str
    avatar_url: Optional[str] = None
    role: Literal["organizer", "member"]
    joined_at: datetime


class MessageOut(BaseModel):
    detail: str
