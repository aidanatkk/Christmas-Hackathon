from uuid import UUID
from fastapi import APIRouter, Depends, Response, HTTPException
from security import require_group_member, require_group_organizer
from .models import ExclusionCreate, ExclusionOut, DrawOut, DrawStatus, RecipientOut
from .repository import get_draw_repository
from .service import DrawService

router = APIRouter(prefix='/groups', tags=['draw'])

@router.post('/{group_id}/draw', response_model=DrawOut)
def run_draw(access=Depends(require_group_organizer), repo=Depends(get_draw_repository)):
    return DrawService(repo).run(access.group_id, access.user_id)

@router.get('/{group_id}/my-recipient', response_model=RecipientOut | None)
def my_recipient(access=Depends(require_group_member), repo=Depends(get_draw_repository)):
    recipient = repo.recipient(access.group_id, access.user_id)
    if not recipient:
        raise HTTPException(404, "The draw has not happened yet")
    return recipient

@router.get('/{group_id}/draw-status', response_model=DrawStatus)
def draw_status(access=Depends(require_group_member), repo=Depends(get_draw_repository)):
    return repo.status(access.group_id, access.user_id)

@router.get('/{group_id}/exclusions', response_model=list[ExclusionOut])
def exclusions(access=Depends(require_group_organizer), repo=Depends(get_draw_repository)):
    return repo.exclusions(access.group_id, access.user_id)

@router.post('/{group_id}/exclusions', response_model=ExclusionOut, status_code=201)
def add_exclusion(body: ExclusionCreate, access=Depends(require_group_organizer), repo=Depends(get_draw_repository)):
    return repo.change_exclusion(access.group_id, access.user_id, p_a=str(body.user_id), p_b=str(body.excluded_user_id))

@router.delete('/{group_id}/exclusions/{exclusion_id}', status_code=204)
def delete_exclusion(exclusion_id: UUID, access=Depends(require_group_organizer), repo=Depends(get_draw_repository)):
    repo.change_exclusion(access.group_id, access.user_id, p_delete_id=str(exclusion_id))
    return Response(status_code=204)
