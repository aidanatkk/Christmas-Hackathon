import pytest
from fastapi import HTTPException
from modules.draw.service import DrawService

class FakeRepo:
    def __init__(self, participants, exclusions=(), error=None):
        self.data = {'participants':participants,'exclusions':exclusions}
        self.error = error
        self.saved = False
    def snapshot(self, group_id, user_id):
        assert (group_id,user_id)==('group','organizer')
        return self.data
    def save(self, group_id,user_id,snapshot,assignments):
        assert snapshot == self.data
        assert set(assignments)==set(assignments.values())==set(snapshot['participants'])
        if self.error: raise self.error
        self.saved=True
        return {'success':True,'status':'drawn','participant_count':len(assignments)}

def test_success_no_pairs():
    repo=FakeRepo([1,2,3,4])
    assert DrawService(repo).run('group','organizer') == {'success':True,'status':'drawn','participant_count':4}
    assert repo.saved

def test_impossible_not_saved():
    repo=FakeRepo([1,2,3],[(1,2)])
    with pytest.raises(HTTPException) as exc: DrawService(repo).run('group','organizer')
    assert exc.value.status_code==409 and not repo.saved

@pytest.mark.parametrize('detail',['Draw already completed','Participants changed'])
def test_conflict(detail):
    repo=FakeRepo([1,2,3],error=HTTPException(409,detail))
    with pytest.raises(HTTPException) as exc: DrawService(repo).run('group','organizer')
    assert exc.value.status_code==409 and not repo.saved
