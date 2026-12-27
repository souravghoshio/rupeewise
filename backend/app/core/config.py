from functools import lru_cache
from typing import Literal

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


def use_psycopg_driver(url: str) -> str:
    """Neon hands out postgres:// or postgresql:// URLs; SQLAlchemy needs the driver named."""
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            return "postgresql+psycopg://" + url.removeprefix(prefix)
    return url


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", hide_input_in_errors=True)

    database_url: SecretStr
    migration_database_url: SecretStr | None = None
    jwt_secret_key: SecretStr = Field(min_length=32)
    access_token_expire_minutes: int = Field(default=60 * 24 * 7, gt=0)
    # Without a key the bill scanner is off and everything else works.
    gemini_api_key: SecretStr = SecretStr("")
    gemini_model: str = "gemini-3.1-flash-lite"
    gemini_fallback_models: str = "gemini-3.5-flash-lite,gemini-3.6-flash,gemini-3.8-flash"
    allow_registration: bool = True
    cors_origins: str = "http://localhost:8081"
    environment: Literal["development", "production"] = "development"

    @field_validator("database_url")
    @classmethod
    def database_url_is_postgres(cls, value: SecretStr) -> SecretStr:
        if not value.get_secret_value().startswith(("postgres://", "postgresql")):
            raise ValueError("DATABASE_URL must be a PostgreSQL connection string")
        return value

    @property
    def sqlalchemy_url(self) -> str:
        return use_psycopg_driver(self.database_url.get_secret_value())

    @property
    def sqlalchemy_migration_url(self) -> str:
        direct = self.migration_database_url
        if direct and direct.get_secret_value():
            return use_psycopg_driver(direct.get_secret_value())
        return self.sqlalchemy_url

    @property
    def gemini_models(self) -> list[str]:
        """In the order to try them, each once."""
        names = [self.gemini_model, *self.gemini_fallback_models.split(",")]
        return list(dict.fromkeys(name.strip() for name in names if name.strip()))

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
