from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest

from auth_groups_fakes import FakeStore, auth, build_client

API = "/api/v1"


def future(days: int) -> str:
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()


def group_body(**over):
    body = {"name": "AITU Santa", "budget": 10000, "currency": "KZT", "draw_date": future(1), "exchange_date": future(10)}
    body.update(over)
    return body


@pytest.fixture
def env():
    store = FakeStore()
    client = build_client(store)
    org = store.add_user("Organizer")
    alice = store.add_user("Alice")
    bob = store.add_user("Bob")
    return store, client, org, alice, bob


def create_group(client, user, **over):
    r = client.post(f"{API}/groups", json=group_body(**over), headers=auth(user))
    assert r.status_code == 201, r.text
    return r.json()


@pytest.mark.parametrize(
    "method,path",
    [("get", "/groups"), ("post", "/groups"), ("post", "/groups/join"), ("get", f"/groups/{uuid4()}"),
     ("get", f"/groups/{uuid4()}/members"), ("post", f"/groups/{uuid4()}/leave")],
)
def test_requires_token(env, method, path):
    _, client, *_ = env
    r = getattr(client, method)(API + path)
    assert r.status_code == 401
    assert "detail" in r.json()


def test_invalid_token_rejected(env):
    _, client, *_ = env
    r = client.get(f"{API}/groups", headers={"Authorization": "Bearer garbage"})
    assert r.status_code == 401


def test_create_group_organizer_becomes_member(env):
    store, client, org, *_ = env
    g = create_group(client, org)
    assert g["my_role"] == "organizer"
    assert g["member_count"] == 1
    assert g["status"] == "pending"
    assert g["organizer_id"] == str(org)
    assert g["invite_link"].endswith(f"/join/{g['invite_code']}")
    members = client.get(f"{API}/groups/{g['id']}/members", headers=auth(org)).json()
    assert [m["role"] for m in members] == ["organizer"]


def test_create_ignores_client_supplied_organizer(env):
    _, client, org, alice, _ = env
    r = client.post(f"{API}/groups", json=group_body(organizer_id=str(alice)), headers=auth(org))
    assert r.status_code == 422


@pytest.mark.parametrize(
    "over",
    [
        {"name": ""},
        {"name": "   "},
        {"budget": 0},
        {"budget": -5},
        {"currency": "tenge"},
        {"draw_date": future(5), "exchange_date": future(2)},
        {"draw_date": "2026-12-20T10:00:00"},
    ],
)
def test_create_validation(env, over):
    _, client, org, *_ = env
    r = client.post(f"{API}/groups", json=group_body(**over), headers=auth(org))
    assert r.status_code == 422


def test_create_exchange_in_past_rejected(env):
    _, client, org, *_ = env
    past = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
    past2 = (datetime.now(timezone.utc) - timedelta(days=2)).isoformat()
    r = client.post(f"{API}/groups", json=group_body(draw_date=past2, exchange_date=past), headers=auth(org))
    assert r.status_code == 400


def test_join_by_code_and_multiple_groups(env):
    _, client, org, alice, _ = env
    g1 = create_group(client, org, name="G1")
    g2 = create_group(client, org, name="G2")
    for g in (g1, g2):
        r = client.post(f"{API}/groups/join", json={"invite_code": g["invite_code"].lower()}, headers=auth(alice))
        assert r.status_code == 200, r.text
        assert r.json()["my_role"] == "member"
        assert r.json()["already_member"] is False
    mine = client.get(f"{API}/groups", headers=auth(alice)).json()
    assert {g["name"] for g in mine} == {"G1", "G2"}
    assert all(g["member_count"] == 2 for g in mine)


def test_join_twice_is_idempotent(env):
    _, client, org, alice, _ = env
    g = create_group(client, org)
    client.post(f"{API}/groups/join", json={"invite_code": g["invite_code"]}, headers=auth(alice))
    r = client.post(f"{API}/groups/join", json={"invite_code": g["invite_code"]}, headers=auth(alice))
    assert r.status_code == 200
    assert r.json()["already_member"] is True
    assert r.json()["member_count"] == 2


def test_join_wrong_code(env):
    _, client, _, alice, _ = env
    r = client.post(f"{API}/groups/join", json={"invite_code": "NOPE99"}, headers=auth(alice))
    assert r.status_code == 404


def test_join_after_draw_blocked(env):
    store, client, org, alice, _ = env
    g = create_group(client, org)
    store.groups[g["id"]]["status"] = "drawn"
    r = client.post(f"{API}/groups/join", json={"invite_code": g["invite_code"]}, headers=auth(alice))
    assert r.status_code == 409


def test_non_member_cannot_see_group(env):
    _, client, org, _, bob = env
    g = create_group(client, org)
    assert client.get(f"{API}/groups/{g['id']}", headers=auth(bob)).status_code == 404
    assert client.get(f"{API}/groups/{g['id']}/members", headers=auth(bob)).status_code == 404
    assert client.get(f"{API}/groups", headers=auth(bob)).json() == []


def test_unknown_group_404(env):
    _, client, org, *_ = env
    assert client.get(f"{API}/groups/{uuid4()}", headers=auth(org)).status_code == 404


def test_member_sees_group_and_members(env):
    _, client, org, alice, _ = env
    g = create_group(client, org)
    client.post(f"{API}/groups/join", json={"invite_code": g["invite_code"]}, headers=auth(alice))
    r = client.get(f"{API}/groups/{g['id']}", headers=auth(alice))
    assert r.status_code == 200
    assert r.json()["my_role"] == "member"
    members = client.get(f"{API}/groups/{g['id']}/members", headers=auth(alice)).json()
    assert {m["name"] for m in members} == {"Organizer", "Alice"}
    assert set(members[0]) == {"user_id", "name", "avatar_url", "role", "joined_at"}


def test_only_organizer_can_update(env):
    _, client, org, alice, _ = env
    g = create_group(client, org)
    client.post(f"{API}/groups/join", json={"invite_code": g["invite_code"]}, headers=auth(alice))
    r = client.patch(f"{API}/groups/{g['id']}", json={"name": "Hacked"}, headers=auth(alice))
    assert r.status_code == 403
    r = client.patch(f"{API}/groups/{g['id']}", json={"name": "New", "budget": 7000}, headers=auth(org))
    assert r.status_code == 200
    assert r.json()["name"] == "New"
    assert float(r.json()["budget"]) == 7000


def test_update_dates_order_checked_against_existing(env):
    _, client, org, *_ = env
    g = create_group(client, org)
    r = client.patch(f"{API}/groups/{g['id']}", json={"draw_date": future(20)}, headers=auth(org))
    assert r.status_code == 400


def test_update_empty_body(env):
    _, client, org, *_ = env
    g = create_group(client, org)
    assert client.patch(f"{API}/groups/{g['id']}", json={}, headers=auth(org)).status_code == 400


def test_update_after_draw_limited(env):
    store, client, org, *_ = env
    g = create_group(client, org)
    store.groups[g["id"]]["status"] = "drawn"
    assert client.patch(f"{API}/groups/{g['id']}", json={"budget": 1}, headers=auth(org)).status_code == 409
    assert client.patch(f"{API}/groups/{g['id']}", json={"name": "Renamed"}, headers=auth(org)).status_code == 200
    store.groups[g["id"]]["status"] = "completed"
    assert client.patch(f"{API}/groups/{g['id']}", json={"name": "X"}, headers=auth(org)).status_code == 409


def test_cannot_change_status_or_invite_code_via_patch(env):
    _, client, org, *_ = env
    g = create_group(client, org)
    for field in ({"status": "drawn"}, {"invite_code": "AAAAAA"}, {"organizer_id": str(uuid4())}):
        assert client.patch(f"{API}/groups/{g['id']}", json=field, headers=auth(org)).status_code == 422


def test_member_can_leave_before_draw(env):
    _, client, org, alice, _ = env
    g = create_group(client, org)
    client.post(f"{API}/groups/join", json={"invite_code": g["invite_code"]}, headers=auth(alice))
    r = client.post(f"{API}/groups/{g['id']}/leave", headers=auth(alice))
    assert r.status_code == 200
    assert client.get(f"{API}/groups/{g['id']}", headers=auth(alice)).status_code == 404


def test_organizer_cannot_leave(env):
    _, client, org, *_ = env
    g = create_group(client, org)
    assert client.post(f"{API}/groups/{g['id']}/leave", headers=auth(org)).status_code == 409


def test_leave_after_draw_blocked(env):
    store, client, org, alice, _ = env
    g = create_group(client, org)
    client.post(f"{API}/groups/join", json={"invite_code": g["invite_code"]}, headers=auth(alice))
    store.groups[g["id"]]["status"] = "drawn"
    assert client.post(f"{API}/groups/{g['id']}/leave", headers=auth(alice)).status_code == 409


def test_non_member_leave_404(env):
    _, client, org, _, bob = env
    g = create_group(client, org)
    assert client.post(f"{API}/groups/{g['id']}/leave", headers=auth(bob)).status_code == 404


def test_rpc_error_mapping():
    from fastapi import HTTPException
    from postgrest.exceptions import APIError

    from modules.groups.repository import raise_rpc_error

    for code, expected in [("GROUP_NOT_FOUND", 404), ("GROUP_LOCKED", 409), ("ORGANIZER_CANNOT_LEAVE", 409)]:
        with pytest.raises(HTTPException) as e:
            raise_rpc_error(APIError({"message": code, "code": "P0001", "details": None, "hint": None}))
        assert e.value.status_code == expected
    with pytest.raises(APIError):
        raise_rpc_error(APIError({"message": "something else", "code": "XX000", "details": None, "hint": None}))


def test_fk_error_means_deleted_user():
    from fastapi import HTTPException
    from postgrest.exceptions import APIError

    from modules.groups.repository import raise_rpc_error

    with pytest.raises(HTTPException) as e:
        raise_rpc_error(APIError({"message": "violates foreign key", "code": "23503", "details": None, "hint": None}))
    assert e.value.status_code == 401


def test_description_saved_and_cleared(env):
    _, client, org, *_ = env
    g = create_group(client, org, description="  Let's exchange gifts!  ")
    assert g["description"] == "Let's exchange gifts!"
    r = client.patch(f"{API}/groups/{g['id']}", json={"description": None}, headers=auth(org))
    assert r.status_code == 200
    assert r.json()["description"] is None
    assert client.post(f"{API}/groups", json=group_body(description="x" * 501), headers=auth(org)).status_code == 422


def test_update_null_required_field(env):
    _, client, org, *_ = env
    g = create_group(client, org)
    assert client.patch(f"{API}/groups/{g['id']}", json={"budget": None}, headers=auth(org)).status_code == 400


class FakeQuery:
    def __init__(self, data):
        self.data = data
        self.filters = []

    def __getattr__(self, name):
        def call(*args, **kwargs):
            self.filters.append((name, args))
            return self
        return call

    def execute(self):
        return type("Res", (), {"data": self.data, "count": None})()


class FakeDb:
    def __init__(self, data):
        self.query = FakeQuery(data)

    def table(self, name):
        return self.query


def test_update_lost_race_with_draw_gives_409():
    from fastapi import HTTPException

    from modules.groups.repository import GroupsRepository

    db = FakeDb([])
    with pytest.raises(HTTPException) as e:
        GroupsRepository(db).update_group(uuid4(), {"name": "x"}, "pending")
    assert e.value.status_code == 409
    assert ("eq", ("status", "pending")) in db.query.filters


def test_update_sends_json_values():
    from decimal import Decimal

    from modules.groups.repository import GroupsRepository

    db = FakeDb([{"id": "1"}])
    GroupsRepository(db).update_group(uuid4(), {"budget": Decimal("5000"), "draw_date": datetime(2026, 12, 20, tzinfo=timezone.utc)}, "pending")
    update = [f for f in db.query.filters if f[0] == "update"][0][1][0]
    assert update == {"budget": "5000", "draw_date": "2026-12-20T00:00:00+00:00"}
