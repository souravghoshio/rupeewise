from sqlalchemy import Index, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, IdAndTimestamps


class LoginAttempt(IdAndTimestamps, Base):
    """A recent login that has not succeeded. Holds no user_id: the email may not be registered."""

    __tablename__ = "login_attempts"
    __table_args__ = (
        Index(None, "email", "created_at"),
        Index(None, "created_at"),
    )

    email: Mapped[str] = mapped_column(String(320))
    client_ip: Mapped[str] = mapped_column(String(45))
