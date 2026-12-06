from fastapi import HTTPException
from .algorithm import generate_draw

class DrawService:
    def __init__(self, repo):
        self.repo = repo

    def run(self, group_id, user_id):
        snapshot = self.repo.snapshot(group_id, user_id)
        try:
            assignments = generate_draw(snapshot['participants'], snapshot['exclusions'])
        except ValueError as exc:
            raise HTTPException(409, str(exc)) from exc
        return self.repo.save(group_id, user_id, snapshot, assignments)
