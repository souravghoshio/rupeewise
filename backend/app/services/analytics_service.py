import calendar
import uuid
from collections.abc import Iterator
from datetime import date, timedelta
from decimal import Decimal

from sqlalchemy.orm import Session

from app.repositories.account_repository import AccountRepository
from app.repositories.analytics_repository import AnalyticsRepository
from app.schemas.analytics import (
    BreakdownParams,
    BreakdownResponse,
    CategoryAmount,
    DateRange,
    GroupBy,
    IncomeExpensePeriod,
    IncomeExpenseResponse,
    SeriesParams,
    SummaryResponse,
    TrendPeriod,
    TrendsResponse,
)

_DAY = timedelta(days=1)
_ZERO = Decimal("0.00")


class AnalyticsService:
    def __init__(self, db: Session, user_id: uuid.UUID) -> None:
        self.user_id = user_id
        self.analytics = AnalyticsRepository(db)
        self.accounts = AccountRepository(db)

    def summary(self, params: DateRange) -> SummaryResponse:
        totals = self.analytics.totals(self.user_id, params.date_from, params.date_to)
        # Archived accounts count too: archiving hides an account, but its money still exists.
        accounts = self.accounts.list_with_balances(self.user_id, is_active=None)
        return SummaryResponse(
            total_balance=sum((account.balance for account in accounts), _ZERO),
            income=totals.income + _ZERO,
            expenses=totals.expense + _ZERO,
            net_savings=totals.income - totals.expense + _ZERO,
        )

    def category_breakdown(self, params: BreakdownParams) -> BreakdownResponse:
        previous_from, previous_to = previous_range(params.date_from, params.date_to)
        current = self.analytics.totals_by_category(
            self.user_id, params.date_from, params.date_to, params.type
        )
        previous = self.analytics.totals_by_category(
            self.user_id, previous_from, previous_to, params.type
        )
        total = sum(current.values(), _ZERO)
        items = [
            CategoryAmount(
                category_id=key[0],
                category_name=key[1],
                amount=current.get(key, _ZERO),
                share=round(current.get(key, _ZERO) * 100 / total, 1) if total else Decimal("0.0"),
                previous_amount=previous.get(key, _ZERO),
                change=current.get(key, _ZERO) - previous.get(key, _ZERO),
            )
            for key in current.keys() | previous.keys()
        ]
        items.sort(key=lambda item: (-item.amount, -item.previous_amount, item.category_name))
        return BreakdownResponse(
            total=total,
            previous_total=sum(previous.values(), _ZERO),
            previous_from=previous_from,
            previous_to=previous_to,
            items=items,
        )

    def income_expense(self, params: SeriesParams) -> IncomeExpenseResponse:
        return IncomeExpenseResponse(items=self._series(params))

    def trends(self, params: SeriesParams) -> TrendsResponse:
        items = []
        running = spent = _ZERO
        for period in self._series(params):
            net = period.income - period.expenses
            running += net
            spent += period.expenses
            items.append(
                TrendPeriod(
                    period_start=period.period_start,
                    period_end=period.period_end,
                    expenses=period.expenses,
                    net_savings=net,
                    cumulative_savings=running,
                )
            )
        # A range always holds at least one period.
        return TrendsResponse(average_expenses=round(spent / len(items), 2), items=items)

    def _series(self, params: SeriesParams) -> list[IncomeExpensePeriod]:
        """Every period in the range. Those without entries are zero, not missing."""
        rows = self.analytics.totals_by_period(
            self.user_id, params.date_from, params.date_to, params.group_by
        )
        totals = {row.start: row for row in rows}
        series = []
        for start, end in split_periods(params.date_from, params.date_to, params.group_by):
            row = totals.get(_period_start(start, params.group_by))
            series.append(
                IncomeExpensePeriod(
                    period_start=start,
                    period_end=end,
                    income=row.income + _ZERO if row else _ZERO,
                    expenses=row.expense + _ZERO if row else _ZERO,
                )
            )
        return series


def _month_end(day: date) -> date:
    return day.replace(day=calendar.monthrange(day.year, day.month)[1])


def _period_start(day: date, group_by: GroupBy) -> date:
    if group_by == GroupBy.MONTH:
        return day.replace(day=1)
    if group_by == GroupBy.WEEK:
        return day - timedelta(days=day.weekday())
    return day


def _period_end(day: date, group_by: GroupBy) -> date:
    if group_by == GroupBy.MONTH:
        return _month_end(day)
    if group_by == GroupBy.WEEK:
        return day + timedelta(days=6 - day.weekday())
    return day


def split_periods(start: date, end: date, group_by: GroupBy) -> Iterator[tuple[date, date]]:
    while start <= end:
        period_end = min(_period_end(start, group_by), end)
        yield start, period_end
        start = period_end + _DAY


def _months_back(day: date, months: int) -> date:
    """The same day of an earlier month, or that month's last day if it is shorter."""
    year, month = divmod(day.year * 12 + day.month - 1 - months, 12)
    first = date(year, month + 1, 1)
    return first.replace(day=min(day.day, _month_end(first).day))


def previous_range(start: date, end: date) -> tuple[date, date]:
    """
    What to compare a range with. One that starts on the 1st is compared by calendar month:
    all of March with all of February, and 1-10 March with 1-10 February. Any other range is
    compared with the same number of days just before it.
    """
    if start.day == 1:
        months = (end.year - start.year) * 12 + end.month - start.month + 1
        previous_end = _months_back(end, months)
        if end == _month_end(end):
            previous_end = _month_end(previous_end)
        return _months_back(start, months), previous_end
    return start - (end - start) - _DAY, start - _DAY
