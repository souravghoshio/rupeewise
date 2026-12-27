import uuid
from datetime import UTC, datetime, timedelta

import jwt
import pytest
from sqlalchemy import select

from app.core.config import get_settings
from app.models import Category, User
from app.repositories.user_repository import UserRepository


def bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def signed(payload: dict, key: str | None = None) -> str:
    return jwt.encode(payload, key or get_settings().jwt_secret_key.get_secret_value(), "HS256")


def test_register_returns_a_working_token(client, register):
    body = register()
    assert body["user"]["email"] == "asha@example.com"
    assert "password" not in str(body)

    me = client.get("/auth/me", headers=bearer(body["access_token"]))
    assert me.status_code == 200
    assert me.json() == body["user"]


def test_password_is_stored_as_an_argon2_hash(db, register):
    register(password="correct-horse")
    user = db.scalar(select(User))
    assert user.password_hash.startswith("$argon2id$")
    assert "correct-horse" not in user.password_hash


def test_register_creates_default_categories_for_that_user_only(db, register):
    first = uuid.UUID(register()["user"]["id"])
    second = uuid.UUID(register(email="ravi@example.com")["user"]["id"])

    for user_id in (first, second):
        rows = db.scalars(select(Category).where(Category.user_id == user_id)).all()
        top_level = {c.id: c for c in rows if c.parent_id is None}
        children = [c for c in rows if c.parent_id]
        assert len(top_level) == 16  # 6 income + 10 expense
        assert len(children) == 32
        groceries = next(c for c in children if c.name == "Groceries")
        assert top_level[groceries.parent_id].name == "Food & Dining"


def test_duplicate_email_is_rejected_whatever_its_case(client, register):
    register()
    response = client.post(
        "/auth/register",
        json={"full_name": "Other", "email": "ASHA@Example.com", "password": "another-pass"},
    )
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "email_taken"


def test_simultaneous_duplicate_sign_up_is_a_conflict(client, register, monkeypatch):
    register()
    # Pretend the first check ran before the other sign-up was saved.
    monkeypatch.setattr(UserRepository, "get_by_email", lambda self, email: None)
    response = client.post(
        "/auth/register",
        json={"full_name": "Other", "email": "asha@example.com", "password": "another-pass"},
    )
    assert response.status_code == 409


@pytest.mark.parametrize(
    ("change", "field"),
    [
        ({"email": "not-an-email"}, "email"),
        ({"password": "short"}, "password"),
        ({"full_name": "   "}, "full_name"),
        ({"full_name": "a\x00b"}, "full_name"),
    ],
)
def test_register_validation_names_the_field_without_echoing_input(client, change, field):
    data = {"full_name": "Asha", "email": "asha@example.com", "password": "correct-horse"} | change
    response = client.post("/auth/register", json=data)
    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert [f["field"] for f in error["fields"]] == [field]
    if field == "password":
        assert "short" not in response.text


def test_login_succeeds_whatever_the_email_case(client, register):
    register()
    response = client.post(
        "/auth/login", json={"email": "Asha@EXAMPLE.com", "password": "correct-horse"}
    )
    assert response.status_code == 200
    token = response.json()["access_token"]
    assert client.get("/auth/me", headers=bearer(token)).status_code == 200


def test_wrong_password_and_unknown_email_look_identical(client, register):
    register()
    wrong = client.post("/auth/login", json={"email": "asha@example.com", "password": "wrong"})
    unknown = client.post("/auth/login", json={"email": "no@example.com", "password": "wrong"})
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


def test_deactivated_user_cannot_log_in_or_use_an_old_token(client, db, register):
    token = register()["access_token"]
    db.scalar(select(User)).is_active = False
    db.commit()
    login = client.post(
        "/auth/login", json={"email": "asha@example.com", "password": "correct-horse"}
    )
    assert login.status_code == 401
    assert client.get("/auth/me", headers=bearer(token)).status_code == 401


def test_me_rejects_bad_tokens(client, register):
    user_id = register()["user"]["id"]
    now = datetime.now(UTC)
    later = now + timedelta(hours=1)
    bad_tokens = {
        "garbage": "abc.def.ghi",
        "expired": signed({"sub": user_id, "exp": now - timedelta(seconds=1)}),
        "wrong key": signed({"sub": user_id, "exp": later}, key="x" * 48),
        "no expiry": signed({"sub": user_id}),
        "unknown user": signed({"sub": str(uuid.uuid4()), "exp": later}),
        "unsigned": jwt.encode({"sub": user_id, "exp": later}, None, algorithm="none"),
    }
    for name, token in bad_tokens.items():
        response = client.get("/auth/me", headers=bearer(token))
        assert response.status_code == 401, name
        assert response.json()["error"]["code"] == "not_authenticated"
    assert client.get("/auth/me").status_code == 401


def test_each_token_only_reveals_its_own_user(client, register):
    asha = register()
    ravi = register(email="ravi@example.com")
    for account in (asha, ravi):
        me = client.get("/auth/me", headers=bearer(account["access_token"]))
        assert me.json()["id"] == account["user"]["id"]


def test_changing_the_name_affects_only_the_current_user(asha, ravi):
    before = asha.get("/auth/me").json()
    response = asha.patch("/auth/me", full_name="  Asha Rao  ")
    assert response.status_code == 200
    assert response.json() == before | {"full_name": "Asha Rao"}
    assert asha.get("/auth/me").json() == response.json()
    assert ravi.get("/auth/me").json()["full_name"] == "Asha"  # Every test user starts as Asha.


def test_changing_the_name_leaves_other_profile_fields_alone(asha):
    before = asha.get("/auth/me").json()
    response = asha.patch(
        "/auth/me", full_name="Asha Rao", email="new@example.com", id=str(uuid.uuid4())
    )
    assert response.json() == before | {"full_name": "Asha Rao"}


@pytest.mark.parametrize("name", ["", "   ", "a\x00b", "a" * 101, None])
def test_an_invalid_new_name_is_rejected(asha, name):
    response = asha.patch("/auth/me", full_name=name)
    assert response.status_code == 422
    assert [f["field"] for f in response.json()["error"]["fields"]] == ["full_name"]
    assert asha.get("/auth/me").json()["full_name"] == "Asha"


def test_changing_the_name_needs_a_login(client):
    assert client.patch("/auth/me", json={"full_name": "Asha Rao"}).status_code == 401
