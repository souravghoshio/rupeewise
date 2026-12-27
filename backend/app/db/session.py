from collections.abc import Iterator
from functools import lru_cache

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import Session

from app.core.config import get_settings


@lru_cache
def get_engine() -> Engine:
    return create_engine(
        get_settings().sqlalchemy_url,
        # Neon suspends idle databases, which drops connections; check before reuse.
        pool_pre_ping=True,
        pool_recycle=300,
        pool_size=5,
        max_overflow=5,
        # Client-side prepared statements can outlive a server connection behind Neon's pooler.
        connect_args={"prepare_threshold": None, "connect_timeout": 15},
        # Keep amounts, emails and hashes out of SQL error messages.
        hide_parameters=True,
    )


def get_db() -> Iterator[Session]:
    with Session(get_engine(), expire_on_commit=False) as session:
        yield session
