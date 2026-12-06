from datetime import datetime
from typing import Literal
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, StringConstraints
from typing import Annotated
from postgrest.exceptions import APIError
from database import get_service_client
from security import require_group_member

router = APIRouter(prefix='/groups', tags=['chat'])

class MessageIn(BaseModel):
    model_config = ConfigDict(extra='forbid')
    content: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)]

class MessageOut(BaseModel):
    id: UUID
    content: str
    is_mine: bool
    created_at: datetime

class ChatOut(BaseModel):
    id: UUID
    type: Literal['santa', 'recipient']
    title: str
    avatar_url: str | None = None
    unread_count: int = 0

class ChatRepository:
    def __init__(self, client):
        self.client = client

    def call(self, name, access, **kwargs):
        try:
            return self.client.rpc(name, {'p_group_id': str(access.group_id), 'p_user_id': str(access.user_id), **kwargs}).execute().data
        except APIError as exc:
            if exc.message in ('GROUP_NOT_FOUND', 'CHAT_NOT_FOUND'):
                raise HTTPException(404, 'Chat not found') from exc
            if exc.message == 'INVALID_MESSAGE':
                raise HTTPException(422, 'Invalid message') from exc
            raise HTTPException(503, 'Chat database operation failed') from exc

def get_chat_repository():
    return ChatRepository(get_service_client())

@router.get('/{group_id}/chats', response_model=list[ChatOut])
def chats(access=Depends(require_group_member), repo=Depends(get_chat_repository)):
    return repo.call('chat_list', access)

@router.get('/{group_id}/chats/{chat_id}/messages', response_model=list[MessageOut])
def messages(chat_id: UUID, access=Depends(require_group_member), repo=Depends(get_chat_repository)):
    return repo.call('chat_read', access, p_chat_id=str(chat_id))

@router.post('/{group_id}/chats/{chat_id}/messages', response_model=MessageOut, status_code=201)
def send(chat_id: UUID, body: MessageIn, access=Depends(require_group_member), repo=Depends(get_chat_repository)):
    return repo.call('chat_send', access, p_chat_id=str(chat_id), p_content=body.content)
