from uuid import UUID

from fastapi import APIRouter, Depends

from security import get_current_user, require_group_member, require_group_organizer

from .models import GroupCreate, GroupOut, GroupUpdate, JoinGroupOut, JoinGroupRequest, MemberOut, MessageOut
from .repository import get_groups_repository
from .service import GroupsService

from .wishlists import router as wishlist_router

router = APIRouter(prefix="/groups", tags=["groups"])
router.include_router(wishlist_router)


def get_service(repo=Depends(get_groups_repository)):
    return GroupsService(repo)


@router.get("", response_model=list[GroupOut])
def my_groups(user=Depends(get_current_user), service=Depends(get_service)):
    return service.list_groups(user.id)


@router.post("", response_model=GroupOut, status_code=201)
def create_group(body: GroupCreate, user=Depends(get_current_user), service=Depends(get_service)):
    return service.create_group(user.id, body)


@router.post("/join", response_model=JoinGroupOut)
def join_group(body: JoinGroupRequest, user=Depends(get_current_user), service=Depends(get_service)):
    return service.join_group(user.id, body.invite_code)


@router.get("/{group_id}", response_model=GroupOut)
def get_group(access=Depends(require_group_member), service=Depends(get_service)):
    return service.get_group(access.group, access.role)


@router.patch("/{group_id}", response_model=GroupOut)
def update_group(body: GroupUpdate, access=Depends(require_group_organizer), service=Depends(get_service)):
    return service.update_group(access.group, body)


@router.post("/{group_id}/leave", response_model=MessageOut)
def leave_group(group_id: UUID, user=Depends(get_current_user), service=Depends(get_service)):
    service.leave_group(user.id, group_id)
    return {"detail": "You left the group"}


@router.get("/{group_id}/members", response_model=list[MemberOut])
def members(access=Depends(require_group_member), service=Depends(get_service)):
    return service.list_members(access.group_id)
