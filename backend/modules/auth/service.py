from fastapi import HTTPException


class AuthService:
    def __init__(self, repo):
        self.repo = repo

    def get_me(self, user):
        profile = self.repo.get_profile(user.id)
        if profile is None:
            name = (user.email or "").split("@")[0][:50] or "Santa"
            profile = self.repo.create_profile(user.id, name)
        return {**profile, "email": user.email}

    def update_me(self, user, data):
        fields = data.model_dump(exclude_unset=True)
        if not fields:
            raise HTTPException(400, "Nothing to update")
        if "name" in fields and fields["name"] is None:
            raise HTTPException(400, "Name must not be empty")
        self.get_me(user)
        profile = self.repo.update_profile(user.id, fields)
        return {**profile, "email": user.email}

    def delete_me(self, user):
        self.repo.delete_account(user.id)
