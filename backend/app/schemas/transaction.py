import uuid
from datetime import date, datetime
from decimal import Decimal
from enum import StrEnum

from pydantic import BaseModel, ConfigDict, field_validator, model_validator

from app.models.enums import TransactionType
from app.schemas.common import (
    PageParams,
    PastOrPresentDate,
    PatchModel,
    PositiveMoney,
    optional_text,
)


class EntryFields(BaseModel):
    amount: PositiveMoney
    account_id: uuid.UUID
    category_id: uuid.UUID
    occurred_on: PastOrPresentDate
    description: optional_text(500) = None
    merchant: optional_text(120) = None


class TransactionCreate(EntryFields):
    type: TransactionType


class TransactionUpdate(PatchModel):
    type: TransactionType | None = None
    amount: PositiveMoney | None = None
    account_id: uuid.UUID | None = None
    category_id: uuid.UUID | None = None
    occurred_on: PastOrPresentDate | None = None
    description: optional_text(500) = None
    merchant: optional_text(120) = None

    @field_validator("type", "amount", "account_id", "category_id", "occurred_on")
    @classmethod
    def not_null(cls, value: object) -> object:
        if value is None:
            raise ValueError("This cannot be empty")
        return value


class TransactionSort(StrEnum):
    NEWEST = "newest"
    OLDEST = "oldest"
    AMOUNT_HIGH = "amount_high"
    AMOUNT_LOW = "amount_low"


class TransactionFilters(PageParams):
    search: optional_text(100) = None
    type: TransactionType | None = None
    account_id: uuid.UUID | None = None
    # A parent category also matches its subcategories.
    category_id: uuid.UUID | None = None
    date_from: date | None = None
    date_to: date | None = None
    sort: TransactionSort = TransactionSort.NEWEST

    @model_validator(mode="after")
    def dates_in_order(self) -> "TransactionFilters":
        if self.date_from and self.date_to and self.date_from > self.date_to:
            raise ValueError("The start date must not be after the end date")
        return self


class TransactionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    type: TransactionType
    amount: Decimal
    occurred_on: date
    description: str | None
    merchant: str | None
    account_id: uuid.UUID
    account_name: str
    category_id: uuid.UUID
    category_name: str
    parent_category_id: uuid.UUID | None
    parent_category_name: str | None
    created_at: datetime
    updated_at: datetime
