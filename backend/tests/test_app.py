import json

import pytest
from pydantic import ValidationError
from sqlalchemy.exc import OperationalError

from alembic import command
from app.core.config import Settings
from app.db.session import get_db
from app.lambda_handler import handler
from app.main import app


def test_health_checks_the_database(client):
    assert client.get("/health").json() == {"status": "ok"}


def test_database_outage_is_a_clean_503(client):
    class DeadSession:
        def execute(self, *_):
            raise OperationalError("SELECT 1", {}, Exception("connection refused"))

    app.dependency_overrides[get_db] = DeadSession
    response = client.get("/health")
    assert response.status_code == 503
    assert response.json()["error"]["code"] == "database_unavailable"


def test_unknown_route_uses_the_same_error_shape(client):
    response = client.get("/nope")
    assert response.status_code == 404
    assert set(response.json()["error"]) == {"code", "message", "fields"}


def test_cors_allows_only_configured_origins(client):
    def allowed(origin: str) -> str | None:
        response = client.get("/health", headers={"Origin": origin})
        return response.headers.get("access-control-allow-origin")

    assert allowed("http://localhost:8081") == "http://localhost:8081"
    assert allowed("https://evil.example") is None


def test_models_and_migrations_match(alembic_config):
    command.check(alembic_config)


def test_settings_reject_a_weak_secret_without_printing_it():
    with pytest.raises(ValidationError) as error:
        Settings(database_url="postgresql://localhost/x", jwt_secret_key="weak-secret")
    assert "weak-secret" not in str(error.value)


@pytest.mark.parametrize("scheme", ["postgres", "postgresql"])
def test_neon_urls_get_the_psycopg_driver(scheme):
    settings = Settings(
        database_url=f"{scheme}://u:p@host-pooler/db?sslmode=require",
        migration_database_url=f"{scheme}://u:p@host/db",
        jwt_secret_key="x" * 40,
    )
    assert settings.sqlalchemy_url == "postgresql+psycopg://u:p@host-pooler/db?sslmode=require"
    assert settings.sqlalchemy_migration_url == "postgresql+psycopg://u:p@host/db"


def test_lambda_handler_serves_a_function_url_request():
    http = {"method": "GET", "path": "/nope", "protocol": "HTTP/1.1", "sourceIp": "203.0.113.5"}
    event = {
        "version": "2.0",
        "rawPath": "/nope",
        "rawQueryString": "",
        "headers": {"host": "example.lambda-url.ap-southeast-1.on.aws"},
        "requestContext": {"http": http},
        "isBase64Encoded": False,
    }
    response = handler(event, None)
    assert response["statusCode"] == 404
    assert json.loads(response["body"])["error"]["code"] == "http_error"
