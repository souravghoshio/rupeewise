import uuid
from datetime import date
from decimal import Decimal
from enum import StrEnum
from typing import Annotated

from pydantic import BaseModel, Field, model_validator

from app.models.enums import TransactionType
from app.schemas.common import PastOrPresentDate

MAX_RANGE_DAYS = 3660  # Ten years.
_EARLIEST = date(1900, 1, 1)


class DateRange(BaseModel):
    """Both dates are included."""

    date_from: Annotated[date, Field(ge=_EARLIEST)]
    date_to: PastOrPresentDate

    @model_validator(mode="after")
    def check_range(self) -> "DateRange":
        if self.date_from > self.date_to:
            raise ValueError("The start date must not be after the end date")
        if (self.date_to - self.date_from).days > MAX_RANGE_DAYS:
            raise ValueError("Choose a range of ten years or less")
        return self


class GroupBy(StrEnum):
    """The values are also PostgreSQL date_trunc units. Weeks start on Monday."""

    DAY = "day"
    WEEK = "week"
    MONTH = "month"


class BreakdownParams(DateRange):
    type: TransactionType = TransactionType.EXPENSE


class SeriesParams(DateRange):
    group_by: GroupBy = GroupBy.MONTH


class SummaryResponse(BaseModel):
    # Today's balance of every account, whatever range was asked for.
    total_balance: Decimal
    income: Decimal
    expenses: Decimal
    net_savings: Decimal


class CategoryAmount(BaseModel):
    category_id: uuid.UUID
    category_name: str
    amount: Decimal
    # Percentage of the total, to one decimal place.
    share: Decimal
    previous_amount: Decimal
    # How much more was spent or earned than in the previous period; negative for less.
    change: Decimal


class BreakdownResponse(BaseModel):
    total: Decimal
    previous_total: Decimal
    previous_from: date
    previous_to: date
    # Largest first. Subcategories are counted under their parent.
    items: list[CategoryAmount]


class Period(BaseModel):
    """One step of a series, cut off at the ends of the requested range."""

    period_start: date
    period_end: date


class IncomeExpensePeriod(Period):
    income: Decimal
    expenses: Decimal


class TrendPeriod(Period):
    expenses: Decimal
    net_savings: Decimal
    # Net savings added up since the start of the range.
    cumulative_savings: Decimal


class IncomeExpenseResponse(BaseModel):
    items: list[IncomeExpensePeriod]


class TrendsResponse(BaseModel):
    average_expenses: Decimal
    items: list[TrendPeriod]
