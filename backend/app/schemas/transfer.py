import uuid
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict

from app.schemas.common import PageParams, PastOrPresentDate, PositiveMoney, optional_text


class TransferCreate(BaseModel):
    from_account_id: uuid.UUID
    to_account_id: uuid.UUID
    amount: PositiveMoney
    occurred_on: PastOrPresentDate
    description: optional_text(500) = None


class TransferFilters(PageParams):
    # Matches transfers into or out of the account.
    account_id: uuid.UUID | None = None


class TransferResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    from_account_id: uuid.UUID
    from_account_name: str
    to_account_id: uuid.UUID
    to_account_name: str
    amount: Decimal
    occurred_on: date
    description: str | None
    created_at: datetime
