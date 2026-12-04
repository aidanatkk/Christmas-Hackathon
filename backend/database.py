import os
from functools import lru_cache

from dotenv import load_dotenv
from supabase import create_client

load_dotenv()


def env(name):
    value = os.getenv(name)
    if not value:
        raise RuntimeError(f"{name} is not set, see backend/.env.example")
    return value


@lru_cache
def get_service_client():
    return create_client(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"))


def get_user_client(access_token):
    client = create_client(env("SUPABASE_URL"), env("SUPABASE_ANON_KEY"))
    client.postgrest.auth(access_token)
    return client
