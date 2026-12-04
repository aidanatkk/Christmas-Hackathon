import time
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from uuid import uuid4

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi import HTTPException

from auth_groups_fakes import FakeStore, auth, build_client
from security import SupabaseTokenVerifier

API = "/api/v1"


@pytest.fixture
def env():
    store = FakeStore()
    return store, build_client(store)


def test_get_me(env):
    store, client = env
    uid = store.add_user("Dastan")
    r = client.get(f"{API}/me", headers=auth(uid))
    assert r.status_code == 200
    assert r.json()["name"] == "Dastan"
    assert r.json()["id"] == str(uid)


def test_get_me_creates_missing_profile(env):
    store, client = env
    uid = uuid4()
    r = client.get(f"{API}/me", headers=auth(uid))
    assert r.status_code == 200
    assert r.json()["name"] == "user"
    assert str(uid) in store.profiles


def test_me_requires_token(env):
    _, client = env
    assert client.get(f"{API}/me").status_code == 401
    assert client.patch(f"{API}/me", json={"name": "x"}).status_code == 401
    assert client.delete(f"{API}/me").status_code == 401


def test_update_me(env):
    store, client = env
    uid = store.add_user("Old")
    url = "https://xyz.supabase.co/storage/v1/object/public/avatars/a.png"
    r = client.patch(f"{API}/me", json={"name": "  New  ", "avatar_url": url}, headers=auth(uid))
    assert r.status_code == 200
    assert r.json()["name"] == "New"
    assert r.json()["avatar_url"] == url
    r = client.patch(f"{API}/me", json={"avatar_url": None}, headers=auth(uid))
    assert r.status_code == 200 and r.json()["avatar_url"] is None


@pytest.mark.parametrize(
    "body,code",
    [({"name": ""}, 422), ({"avatar_url": "javascript:alert(1)"}, 422), ({"avatar_url": "http://x"}, 422),
     ({"id": str(uuid4())}, 422), ({}, 400), ({"name": None}, 400)],
)
def test_update_me_validation(env, body, code):
    store, client = env
    uid = store.add_user()
    assert client.patch(f"{API}/me", json=body, headers=auth(uid)).status_code == code


def test_cannot_edit_other_profile(env):
    store, client = env
    me, other = store.add_user("Me"), store.add_user("Other")
    client.patch(f"{API}/me", json={"name": "Changed"}, headers=auth(me))
    assert store.profiles[str(other)]["name"] == "Other"


def test_delete_me(env):
    store, client = env
    uid = store.add_user()
    r = client.delete(f"{API}/me", headers=auth(uid))
    assert r.status_code == 200
    assert store.deleted_users == [str(uid)]


def test_delete_blocked_during_active_exchange(env):
    store, client = env
    org, alice = store.add_user("Org"), store.add_user("Alice")
    g = client.post(
        f"{API}/groups",
        json={"name": "G", "budget": 5000, "draw_date": (datetime.now(timezone.utc) + timedelta(days=1)).isoformat(),
              "exchange_date": (datetime.now(timezone.utc) + timedelta(days=5)).isoformat()},
        headers=auth(org),
    ).json()
    client.post(f"{API}/groups/join", json={"invite_code": g["invite_code"]}, headers=auth(alice))
    store.groups[g["id"]]["status"] = "drawn"
    assert client.delete(f"{API}/me", headers=auth(alice)).status_code == 409
    store.groups[g["id"]]["status"] = "completed"
    assert client.delete(f"{API}/me", headers=auth(alice)).status_code == 200


SUPABASE_URL = "https://project.supabase.co"


@pytest.fixture
def es256():
    private = ec.generate_private_key(ec.SECP256R1())
    verifier = SupabaseTokenVerifier(SUPABASE_URL, "anon")
    verifier.jwks = SimpleNamespace(get_signing_key_from_jwt=lambda _t: SimpleNamespace(key=private.public_key(), algorithm_name="ES256"))
    return private, verifier


def make_token(private, **over):
    claims = {
        "sub": str(uuid4()),
        "email": "a@b.kz",
        "aud": "authenticated",
        "iss": f"{SUPABASE_URL}/auth/v1",
        "exp": int(time.time()) + 3600,
        "role": "authenticated",
    }
    claims.update(over)
    return jwt.encode(claims, private, algorithm="ES256", headers={"kid": "k1"})


def test_verifier_accepts_valid_token(es256):
    private, verifier = es256
    token = make_token(private)
    assert verifier.verify(token)["email"] == "a@b.kz"


@pytest.mark.parametrize(
    "over",
    [{"exp": int(time.time()) - 10}, {"aud": "anon"}, {"iss": "https://evil.example/auth/v1"}],
)
def test_verifier_rejects_bad_claims(es256, over):
    private, verifier = es256
    with pytest.raises(HTTPException) as e:
        verifier.verify(make_token(private, **over))
    assert e.value.status_code == 401


def test_verifier_rejects_wrong_signature(es256):
    _, verifier = es256
    other = ec.generate_private_key(ec.SECP256R1())
    with pytest.raises(HTTPException) as e:
        verifier.verify(make_token(other))
    assert e.value.status_code == 401


def test_verifier_rejects_garbage(es256):
    _, verifier = es256
    with pytest.raises(HTTPException) as e:
        verifier.verify("not-a-jwt")
    assert e.value.status_code == 401


def test_verifier_hs256_uses_remote_check(monkeypatch):
    verifier = SupabaseTokenVerifier(SUPABASE_URL, "anon")
    token = jwt.encode({"sub": "x"}, "secret-key-that-is-long-enough-123", algorithm="HS256")
    uid = str(uuid4())
    calls = []

    def fake_get(url, headers, timeout):
        calls.append(url)
        ok = headers["Authorization"] == f"Bearer {token}"
        return SimpleNamespace(status_code=200 if ok else 401, json=lambda: {"id": uid, "email": "r@x.kz"})

    monkeypatch.setattr("security.httpx.get", fake_get)
    assert verifier.verify(token)["sub"] == uid
    assert verifier.verify(token)["sub"] == uid
    assert len(calls) == 1
    other = jwt.encode({"sub": "y"}, "another-secret-key-long-enough-456", algorithm="HS256")
    with pytest.raises(HTTPException):
        verifier.verify(other)


def test_delete_allowed_after_exchange_date(env):
    store, client = env
    org, alice = store.add_user("Org"), store.add_user("Alice")
    now = datetime.now(timezone.utc)
    g = client.post(
        f"{API}/groups",
        json={"name": "G", "budget": 5000, "draw_date": (now + timedelta(days=1)).isoformat(),
              "exchange_date": (now + timedelta(days=5)).isoformat()},
        headers=auth(org),
    ).json()
    client.post(f"{API}/groups/join", json={"invite_code": g["invite_code"]}, headers=auth(alice))
    store.groups[g["id"]]["status"] = "drawn"
    store.groups[g["id"]]["exchange_date"] = (now - timedelta(days=1)).isoformat()
    assert client.delete(f"{API}/me", headers=auth(alice)).status_code == 200


def test_verifier_rejects_alg_mismatch(es256):
    private, verifier = es256
    token = make_token(private)
    fake_header = jwt.utils.base64url_encode(b'{"alg":"RS256","typ":"JWT","kid":"k1"}').decode()
    forged = ".".join([fake_header] + token.split(".")[1:])
    with pytest.raises(HTTPException) as e:
        verifier.verify(forged)
    assert e.value.status_code == 401


def test_verifier_requires_exp_and_sub(es256):
    private, verifier = es256
    no_exp = make_token(private)
    claims = jwt.decode(no_exp, options={"verify_signature": False})
    claims.pop("exp")
    with pytest.raises(HTTPException) as e:
        verifier.verify(jwt.encode(claims, private, algorithm="ES256", headers={"kid": "k1"}))
    assert e.value.status_code == 401


def test_verifier_rejects_anonymous_users(es256):
    private, verifier = es256
    with pytest.raises(HTTPException) as e:
        verifier.verify(make_token(private, is_anonymous=True))
    assert e.value.status_code == 401


def test_verifier_jwks_down_is_503(es256):
    private, verifier = es256

    def down(_t):
        raise jwt.PyJWKClientConnectionError("down")

    verifier.jwks = SimpleNamespace(get_signing_key_from_jwt=down)
    with pytest.raises(HTTPException) as e:
        verifier.verify(make_token(private))
    assert e.value.status_code == 503


def test_verifier_remote_errors(monkeypatch):
    verifier = SupabaseTokenVerifier(SUPABASE_URL, "anon")
    token = jwt.encode({"sub": "x"}, "secret-key-that-is-long-enough-123", algorithm="HS256")
    monkeypatch.setattr("security.httpx.get", lambda *a, **k: SimpleNamespace(status_code=502, json=lambda: {}))
    with pytest.raises(HTTPException) as e:
        verifier.verify(token)
    assert e.value.status_code == 503
    monkeypatch.setattr("security.httpx.get", lambda *a, **k: SimpleNamespace(status_code=200, json=lambda: {}))
    with pytest.raises(HTTPException) as e:
        verifier.verify(token)
    assert e.value.status_code == 401


def test_delete_account_maps_db_errors():
    from postgrest.exceptions import APIError

    from modules.auth.repository import AuthRepository

    class Db:
        def rpc(self, name, params):
            assert name == "delete_account"
            raise APIError({"message": "ACCOUNT_IN_ACTIVE_EXCHANGE", "code": "P0001", "details": None, "hint": None})

    with pytest.raises(HTTPException) as e:
        AuthRepository(Db()).delete_account(uuid4())
    assert e.value.status_code == 409
