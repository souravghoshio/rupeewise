import uuid
from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, field_validator

from app.models.enums import AccountType
from app.schemas.common import Money, PatchModel, optional_text, required_text


class AccountCreate(BaseModel):
    name: required_text(100)
    bank_name: optional_text(100) = None
    type: AccountType
    opening_balance: Money = Decimal("0")
    currency: Literal["INR"] = "INR"


class AccountUpdate(PatchModel):
    name: required_text(100) | None = None
    bank_name: optional_text(100) = None
    type: AccountType | None = None
    opening_balance: Money | None = None
    is_active: bool | None = None

    @field_validator("name", "type", "opening_balance", "is_active")
    @classmethod
    def not_null(cls, value: object) -> object:
        if value is None:
            raise ValueError("This cannot be empty")
        return value


class AccountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    bank_name: str | None
    type: AccountType
    opening_balance: Decimal
    balance: Decimal
    currency: str
    is_active: bool
    created_at: datetime
