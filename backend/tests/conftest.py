"""Tests run on real PostgreSQL, because the schema relies on its constraints."""

import os
import secrets
from collections.abc import Callable, Iterator

import pytest
from dotenv import load_dotenv
from sqlalchemy.engine import make_url

load_dotenv()

TEST_URL = os.environ.get("TEST_DATABASE_URL", "")
if not TEST_URL or "test" not in (make_url(TEST_URL).database or ""):
    pytest.exit(
        "Set TEST_DATABASE_URL to a throwaway database whose name contains 'test'. "
        "Its tables are dropped on every run.",
        returncode=2,
    )

# Set before the app is imported, so no test can reach the development database.
os.environ["DATABASE_URL"] = TEST_URL
os.environ["MIGRATION_DATABASE_URL"] = ""
os.environ["JWT_SECRET_KEY"] = secrets.token_urlsafe(48)
# So no test can send anything to Google, whatever backend/.env holds.
os.environ["GEMINI_API_KEY"] = ""
os.environ["ALLOW_REGISTRATION"] = "true"
os.environ["ENVIRONMENT"] = "development"
os.environ["CORS_ORIGINS"] = "http://localhost:8081"

from alembic.config import Config  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from alembic import command  # noqa: E402
from app.db.session import get_db, get_engine  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def alembic_config() -> Config:
    return Config("alembic.ini")


@pytest.fixture(scope="session", autouse=True)
def migrated_database(alembic_config: Config) -> None:
    """Exercises downgrade and upgrade, then leaves the newest schema in place."""
    command.upgrade(alembic_config, "head")
    command.downgrade(alembic_config, "base")
    command.upgrade(alembic_config, "head")


@pytest.fixture
def db() -> Iterator[Session]:
    """Everything a test writes, commits included, is rolled back afterwards."""
    with get_engine().connect() as connection:
        outer = connection.begin()
        with Session(
            connection, expire_on_commit=False, join_transaction_mode="create_savepoint"
        ) as session:
            yield session
        outer.rollback()


@pytest.fixture
def client(db: Session) -> Iterator[TestClient]:
    app.dependency_overrides[get_db] = lambda: db
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def register(client: TestClient) -> Callable[..., dict]:
    def _register(email: str = "asha@example.com", password: str = "correct-horse") -> dict:
        response = client.post(
            "/auth/register", json={"full_name": "Asha", "email": email, "password": password}
        )
        assert response.status_code == 201, response.text
        return response.json()

    return _register


class ApiUser:
    """Calls the API as one signed-up user, with shortcuts for the data most tests need."""

    def __init__(self, client: TestClient, token: str) -> None:
        self.client = client
        self.headers = {"Authorization": f"Bearer {token}"}

    def request(self, method: str, path: str, **kwargs):
        return self.client.request(method, path, headers=self.headers, **kwargs)

    def get(self, path: str, **params):
        return self.request("GET", path, params=params)

    def post(self, path: str, **data):
        return self.request("POST", path, json=data)

    def patch(self, path: str, **data):
        return self.request("PATCH", path, json=data)

    def delete(self, path: str):
        return self.request("DELETE", path)

    def _create(self, path: str, data: dict) -> dict:
        response = self.post(path, **data)
        assert response.status_code == 201, response.text
        return response.json()

    def account(self, **overrides) -> dict:
        return self._create("/accounts", {"name": "Wallet", "type": "CASH"} | overrides)

    def category_id(self, name: str, type_: str = "EXPENSE") -> str:
        return next(
            c["id"] for c in self.get("/categories", type=type_).json() if c["name"] == name
        )

    def entry_data(self, account: dict, amount: str, category: str = "Groceries", **overrides):
        type_ = overrides.get("type", "EXPENSE")
        return {
            "type": type_,
            "amount": amount,
            "account_id": account["id"],
            "category_id": self.category_id(category, type_),
            "occurred_on": "2026-01-15",
        } | overrides

    def entry(self, account: dict, amount: str, category: str = "Groceries", **overrides) -> dict:
        return self._create(
            "/transactions", self.entry_data(account, amount, category, **overrides)
        )

    def transfer(self, source: dict, target: dict, amount: str, **overrides) -> dict:
        data = {
            "from_account_id": source["id"],
            "to_account_id": target["id"],
            "amount": amount,
            "occurred_on": "2026-01-15",
        }
        return self._create("/transfers", data | overrides)

    def balance(self, account: dict) -> str:
        return self.get(f"/accounts/{account['id']}").json()["balance"]


@pytest.fixture
def asha(client: TestClient, register: Callable[..., dict]) -> ApiUser:
    return ApiUser(client, register()["access_token"])


@pytest.fixture
def ravi(client: TestClient, register: Callable[..., dict]) -> ApiUser:
    return ApiUser(client, register(email="ravi@example.com")["access_token"])
