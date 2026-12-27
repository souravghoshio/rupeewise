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
