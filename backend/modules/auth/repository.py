from fastapi import HTTPException
from postgrest.exceptions import APIError


class AuthRepository:
    def __init__(self, db):
        self.db = db

    def get_profile(self, user_id):
        res = self.db.table("profiles").select("*").eq("id", str(user_id)).limit(1).execute()
        return res.data[0] if res.data else None

    def create_profile(self, user_id, name):
        try:
            res = self.db.table("profiles").upsert({"id": str(user_id), "name": name}).execute()
        except APIError as e:
            if e.code == "23503":
                raise HTTPException(401, "Account not found, please sign in again") from e
            raise
        return res.data[0]

    def update_profile(self, user_id, fields):
        res = self.db.table("profiles").update(fields).eq("id", str(user_id)).execute()
        return res.data[0]

    def delete_account(self, user_id):
        try:
            self.db.rpc("delete_account", {"p_user_id": str(user_id)}).execute()
        except APIError as e:
            if "ACCOUNT_IN_ACTIVE_EXCHANGE" in f"{e.message} {e.details}":
                raise HTTPException(
                    409,
                    "You are in an exchange that has already been drawn. "
                    "You can delete your account after the exchange date.",
                ) from e
            raise


def get_auth_repository():
    from database import get_service_client
    return AuthRepository(get_service_client())
