import uuid
from datetime import date
from decimal import Decimal

from sqlalchemy import (
    CheckConstraint,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Numeric,
    String,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, IdAndTimestamps


class Transfer(IdAndTimestamps, Base):
    """Money moved between a user's own accounts. Neither income nor expense."""

    __tablename__ = "transfers"
    __table_args__ = (
        ForeignKeyConstraint(["from_account_id", "user_id"], ["accounts.id", "accounts.user_id"]),
        ForeignKeyConstraint(["to_account_id", "user_id"], ["accounts.id", "accounts.user_id"]),
        CheckConstraint("amount > 0", name="amount_positive"),
        CheckConstraint("from_account_id <> to_account_id", name="different_accounts"),
        Index(None, "user_id", "occurred_on"),
        Index(None, "from_account_id"),
        Index(None, "to_account_id"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    from_account_id: Mapped[uuid.UUID]
    to_account_id: Mapped[uuid.UUID]
    amount: Mapped[Decimal] = mapped_column(Numeric(14, 2))
    occurred_on: Mapped[date]
    description: Mapped[str | None] = mapped_column(String(500))
