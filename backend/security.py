import os
import time
from dataclasses import dataclass
from functools import lru_cache
from typing import Optional
from uuid import UUID

import httpx
import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from modules.groups.repository import get_groups_repository

bearer = HTTPBearer(auto_error=False)

ASYMMETRIC = {"RS256", "ES256", "EdDSA"}


@dataclass(frozen=True)
class CurrentUser:
    id: UUID
    email: Optional[str]
    access_token: str


@dataclass(frozen=True)
class GroupAccess:
    user_id: UUID
    group_id: UUID
    role: str
    group: dict

    @property
    def is_organizer(self):
        return self.role == "organizer"


def unauthorized(detail="Invalid or expired token"):
    return HTTPException(401, detail, headers={"WWW-Authenticate": "Bearer"})


class SupabaseTokenVerifier:

    def __init__(self, supabase_url, anon_key):
        self.url = supabase_url.rstrip("/")
        self.anon_key = anon_key
        self.jwks = jwt.PyJWKClient(f"{self.url}/auth/v1/.well-known/jwks.json", cache_keys=True)
        self.cache = {}

    def verify(self, token):
        try:
            header = jwt.get_unverified_header(token)
        except jwt.PyJWTError:
            raise unauthorized()

        if header.get("alg") in ASYMMETRIC:
            claims = self.verify_local(token, header["alg"])
        else:
            claims = self.verify_remote(token)

        if claims.get("is_anonymous"):
            raise unauthorized("Please sign in with email")
        return claims

    def verify_local(self, token, alg):
        try:
            key = self.jwks.get_signing_key_from_jwt(token)
        except jwt.PyJWKClientConnectionError:
            raise HTTPException(503, "Auth service unavailable")
        except jwt.PyJWTError:
            raise unauthorized()

        if key.algorithm_name != alg:
            raise unauthorized()
        try:
            return jwt.decode(
                token,
                key.key,
                algorithms=[key.algorithm_name],
                audience="authenticated",
                issuer=f"{self.url}/auth/v1",
                options={"require": ["exp", "sub"]},
            )
        except jwt.PyJWTError:
            raise unauthorized()

    def verify_remote(self, token):
        now = time.monotonic()
        hit = self.cache.get(token)
        if hit and hit[0] > now:
            return hit[1]

        try:
            resp = httpx.get(
                f"{self.url}/auth/v1/user",
                headers={"Authorization": f"Bearer {token}", "apikey": self.anon_key},
                timeout=5.0,
            )
        except httpx.HTTPError:
            raise HTTPException(503, "Auth service unavailable")
        if resp.status_code >= 500:
            raise HTTPException(503, "Auth service unavailable")
        if resp.status_code != 200:
            raise unauthorized()

        user = resp.json()
        if not user.get("id"):
            raise unauthorized()
        claims = {"sub": user["id"], "email": user.get("email"), "is_anonymous": user.get("is_anonymous", False)}
        if len(self.cache) > 5000:
            self.cache.clear()
        self.cache[token] = (now + 60, claims)
        return claims


@lru_cache
def get_token_verifier():
    url = os.getenv("SUPABASE_URL")
    anon = os.getenv("SUPABASE_ANON_KEY")
    if not url or not anon:
        raise RuntimeError("SUPABASE_URL and SUPABASE_ANON_KEY must be set")
    return SupabaseTokenVerifier(url, anon)


def get_current_user(
    creds: Optional[HTTPAuthorizationCredentials] = Depends(bearer),
    verifier=Depends(get_token_verifier),
):
    if creds is None or creds.scheme.lower() != "bearer" or not creds.credentials:
        raise unauthorized("Not authenticated")
    claims = verifier.verify(creds.credentials)
    try:
        user_id = UUID(str(claims["sub"]))
    except (KeyError, ValueError):
        raise unauthorized()
    return CurrentUser(id=user_id, email=claims.get("email"), access_token=creds.credentials)


def require_group_member(group_id: UUID, user=Depends(get_current_user), repo=Depends(get_groups_repository)):
    group = repo.get_group(group_id)
    member = repo.get_membership(group_id, user.id) if group else None
    if not group or not member:
        raise HTTPException(404, "Group not found")
    return GroupAccess(user_id=user.id, group_id=group_id, role=member["role"], group=group)


def require_group_organizer(access=Depends(require_group_member)):
    if not access.is_organizer:
        raise HTTPException(403, "Only the organizer can do this")
    return access
