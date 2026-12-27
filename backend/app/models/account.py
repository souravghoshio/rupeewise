import uuid
from decimal import Decimal

from sqlalchemy import CheckConstraint, ForeignKey, Numeric, String, UniqueConstraint, text, true
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, IdAndTimestamps
from app.models.enums import AccountType, enum_column


class Account(IdAndTimestamps, Base):
    """The current balance is never stored: it is derived from opening_balance and movements."""

    __tablename__ = "accounts"
    __table_args__ = (
        # Target for composite foreign keys, so a row can only point at its own user's account.
        UniqueConstraint("id", "user_id"),
        CheckConstraint("currency ~ '^[A-Z]{3}$'", name="currency_code"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str] = mapped_column(String(100))
    bank_name: Mapped[str | None] = mapped_column(String(100))
    type: Mapped[AccountType] = mapped_column(enum_column(AccountType, "account_type"))
    opening_balance: Mapped[Decimal] = mapped_column(Numeric(14, 2), server_default=text("0"))
    currency: Mapped[str] = mapped_column(String(3), server_default=text("'INR'"), default="INR")
    is_active: Mapped[bool] = mapped_column(server_default=true(), default=True)
