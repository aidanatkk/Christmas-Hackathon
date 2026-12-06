from fastapi import HTTPException
from postgrest.exceptions import APIError
from database import get_service_client

ERRORS = {
    'GROUP_NOT_FOUND': (404, 'Group not found'),
    'NOT_ORGANIZER': (403, 'Only the organizer can do this'),
    'GROUP_LOCKED': (409, 'Draw already completed or group locked'),
    'DRAW_CHANGED': (409, 'Participants or exclusions changed; retry draw'),
    'INVALID_EXCLUSION': (400, 'Both users must be different group members'),
    'EXCLUSION_EXISTS': (409, 'Exclusion already exists'),
    'EXCLUSION_NOT_FOUND': (404, 'Exclusion not found'),
    'INVALID_DRAW': (400, 'Invalid draw'),
}

class DrawRepository:
    def __init__(self, client):
        self.client = client

    def rpc(self, name, params):
        try:
            return self.client.rpc(name, params).execute().data
        except APIError as exc:
            status, detail = ERRORS.get(exc.message, (503, 'Draw database operation failed'))
            raise HTTPException(status, detail) from exc

    def snapshot(self, group_id, user_id):
        return self.rpc('draw_snapshot', {'p_group_id': str(group_id), 'p_user_id': str(user_id)})

    def save(self, group_id, user_id, snapshot, assignments):
        return self.rpc('draw_commit', {'p_group_id': str(group_id), 'p_user_id': str(user_id), 'p_snapshot': snapshot, 'p_assignments': assignments})

    def exclusions(self, group_id, user_id):
        return self.rpc('draw_list_exclusions', {'p_group_id': str(group_id), 'p_user_id': str(user_id)})

    def change_exclusion(self, group_id, user_id, **kwargs):
        return self.rpc('draw_change_exclusion', {'p_group_id': str(group_id), 'p_user_id': str(user_id), **kwargs})

    def recipient(self, group_id, user_id):
        return self.rpc('draw_my_recipient', {'p_group_id': str(group_id), 'p_user_id': str(user_id)})

    def status(self, group_id, user_id):
        return self.rpc('draw_status', {'p_group_id': str(group_id), 'p_user_id': str(user_id)})


def get_draw_repository():
    return DrawRepository(get_service_client())
