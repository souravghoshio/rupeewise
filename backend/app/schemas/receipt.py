import uuid
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import ReceiptStatus
from app.schemas.transaction import EntryFields

MAX_IMAGE_BYTES = 5 * 1024 * 1024


class ReceiptUpload(BaseModel):
    """A JPEG, PNG or WebP photo as base64, without a data: prefix."""

    image: str = Field(min_length=1, max_length=MAX_IMAGE_BYTES * 4 // 3 + 4)


class ReceiptConfirm(EntryFields):
    """The details after the user has checked them."""


class ReceiptItem(BaseModel):
    name: str
    quantity: Decimal | None
    amount: Decimal | None


class PossibleDuplicate(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    merchant: str | None
    category_name: str


class ReceiptResponse(BaseModel):
    id: uuid.UUID
    status: ReceiptStatus
    failure_reason: str | None
    merchant: str | None
    bill_date: date | None
    total_amount: Decimal | None
    tax_amount: Decimal | None
    line_items: list[ReceiptItem]
    # None when there is no total, or when some item has no amount.
    total_matches_items: bool | None
    suggested_category_id: uuid.UUID | None
    suggested_parent_category_id: uuid.UUID | None
    # An expense that already has the same date and amount.
    possible_duplicate: PossibleDuplicate | None
    transaction_id: uuid.UUID | None
    created_at: datetime
