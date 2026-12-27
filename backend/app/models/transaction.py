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
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, IdAndTimestamps
from app.models.enums import TransactionType, enum_column


class Transaction(IdAndTimestamps, Base):
    """Income or expense. The amount is always positive; the type decides the sign."""

    __tablename__ = "transactions"
    __table_args__ = (
        UniqueConstraint("id", "user_id"),
        ForeignKeyConstraint(["account_id", "user_id"], ["accounts.id", "accounts.user_id"]),
        # Including the type stops an expense from using an income category.
        ForeignKeyConstraint(
            ["category_id", "user_id", "type"],
            ["categories.id", "categories.user_id", "categories.type"],
        ),
        CheckConstraint("amount > 0", name="amount_positive"),
        Index(None, "user_id", "occurred_on"),
        Index(None, "account_id", "occurred_on"),
        Index(None, "category_id", "occurred_on"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    account_id: Mapped[uuid.UUID]
    # A parent category or one of its subcategories; the parent is found through parent_id.
    category_id: Mapped[uuid.UUID]
    type: Mapped[TransactionType] = mapped_column(enum_column(TransactionType, "transaction_type"))
    amount: Mapped[Decimal] = mapped_column(Numeric(14, 2))
    occurred_on: Mapped[date]
    description: Mapped[str | None] = mapped_column(String(500))
    merchant: Mapped[str | None] = mapped_column(String(120))
