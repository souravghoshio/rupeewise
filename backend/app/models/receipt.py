import uuid
from datetime import date
from decimal import Decimal
from typing import Any

from sqlalchemy import (
    CheckConstraint,
    ForeignKey,
    ForeignKeyConstraint,
    Numeric,
    String,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, IdAndTimestamps
from app.models.enums import ReceiptStatus, enum_column


class Receipt(IdAndTimestamps, Base):
    """What was read from one photo of a bill. It becomes an expense only when confirmed."""

    __tablename__ = "receipts"
    __table_args__ = (
        # The same image cannot be submitted twice by one user.
        UniqueConstraint("user_id", "image_sha256"),
        UniqueConstraint("transaction_id"),
        ForeignKeyConstraint(
            ["transaction_id", "user_id"], ["transactions.id", "transactions.user_id"]
        ),
        CheckConstraint("total_amount > 0", name="total_positive"),
        CheckConstraint("tax_amount >= 0", name="tax_not_negative"),
        CheckConstraint(
            "transaction_id IS NULL OR status = 'CONFIRMED'", name="transaction_only_if_confirmed"
        ),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    transaction_id: Mapped[uuid.UUID | None]
    status: Mapped[ReceiptStatus] = mapped_column(
        enum_column(ReceiptStatus, "receipt_status"), default=ReceiptStatus.UPLOADED
    )
    # Where the photo is kept. Photos are not kept for now, so this is empty.
    storage_key: Mapped[str] = mapped_column(String(500))
    image_sha256: Mapped[str] = mapped_column(String(64))
    merchant: Mapped[str | None] = mapped_column(String(120))
    bill_date: Mapped[date | None]
    total_amount: Mapped[Decimal | None] = mapped_column(Numeric(14, 2))
    tax_amount: Mapped[Decimal | None] = mapped_column(Numeric(14, 2))
    line_items: Mapped[list[dict[str, Any]] | None] = mapped_column(JSONB)
    suggested_category_name: Mapped[str | None] = mapped_column(String(60))
    failure_reason: Mapped[str | None] = mapped_column(String(500))
