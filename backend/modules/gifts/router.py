from fastapi import APIRouter, Depends, HTTPException
from postgrest.exceptions import APIError
from pydantic import BaseModel
from database import get_service_client
from security import require_group_member, require_group_organizer

router = APIRouter(prefix='/groups', tags=['gifts'])

class Giving(BaseModel):
    purchased: bool
    received: bool

class Receiving(BaseModel):
    received: bool

class GiftStatus(BaseModel):
    giving: Giving
    receiving: Receiving

class Progress(BaseModel):
    total: int
    purchased: int
    received: int
    members: int
    wishlists_filled: int

def call(name, access, **kwargs):
    try:
        return get_service_client().rpc(name, {
            'p_group_id': str(access.group_id),
            'p_user_id': str(access.user_id), **kwargs
        }).execute().data
    except APIError as exc:
        errors = {'GROUP_NOT_FOUND': (404, 'Group not found'),
                  'NOT_ORGANIZER': (403, 'Only the organizer can do this'),
                  'DRAW_REQUIRED': (409, 'The draw has not happened yet')}
        code, detail = errors.get(exc.message, (503, 'Gift database operation failed'))
        raise HTTPException(code, detail) from exc

@router.get('/{group_id}/gift-status', response_model=GiftStatus)
def status(access=Depends(require_group_member)):
    return call('gift_status', access, p_action='read')

@router.patch('/{group_id}/gift-status/purchased', response_model=GiftStatus)
def purchased(access=Depends(require_group_member)):
    return call('gift_status', access, p_action='purchased')

@router.patch('/{group_id}/gift-status/received', response_model=GiftStatus)
def received(access=Depends(require_group_member)):
    return call('gift_status', access, p_action='received')

@router.get('/{group_id}/progress', response_model=Progress)
def progress(access=Depends(require_group_organizer)):
    return call('gift_progress', access)
