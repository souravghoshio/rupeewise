import uuid
from datetime import date
from decimal import Decimal

from sqlalchemy import (
    CheckConstraint,
    ForeignKey,
    ForeignKeyConstraint,
    Numeric,
    UniqueConstraint,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, IdAndTimestamps
from app.models.enums import TransactionType, enum_column


class Budget(IdAndTimestamps, Base):
    """A monthly spending limit for one expense category."""

    __tablename__ = "budgets"
    __table_args__ = (
        UniqueConstraint("user_id", "category_id", "month"),
        ForeignKeyConstraint(
            ["category_id", "user_id", "category_type"],
            ["categories.id", "categories.user_id", "categories.type"],
        ),
        CheckConstraint("category_type = 'EXPENSE'", name="expense_only"),
        CheckConstraint("amount > 0", name="amount_positive"),
        CheckConstraint("EXTRACT(DAY FROM month) = 1", name="month_is_first_day"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    category_id: Mapped[uuid.UUID]
    # Always EXPENSE. It exists so the foreign key can reject income categories.
    category_type: Mapped[TransactionType] = mapped_column(
        enum_column(TransactionType, "budget_category_type"),
        default=TransactionType.EXPENSE,
        server_default=text("'EXPENSE'"),
    )
    month: Mapped[date]
    amount: Mapped[Decimal] = mapped_column(Numeric(14, 2))
