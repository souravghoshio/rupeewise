import uuid
from collections.abc import Sequence
from datetime import date
from decimal import Decimal

from sqlalchemy import Date, DateTime, Row, cast, func, literal_column, select
from sqlalchemy.orm import Session, aliased

from app.models import Category, Transaction
from app.models.enums import TransactionType
from app.schemas.analytics import GroupBy

_Parent = aliased(Category)


def _total(type_: TransactionType):
    total = func.sum(Transaction.amount).filter(Transaction.type == type_)
    return func.coalesce(total, 0).label(type_.lower())


_income = _total(TransactionType.INCOME)
_expense = _total(TransactionType.EXPENSE)


class AnalyticsRepository:
    """Transfers live in their own table, so they are never counted here."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def totals(self, user_id: uuid.UUID, start: date, end: date) -> Row:
        """Income and expense for the whole range."""
        return self.db.execute(
            select(_income, _expense).where(
                Transaction.user_id == user_id, Transaction.occurred_on.between(start, end)
            )
        ).one()

    def totals_by_period(
        self, user_id: uuid.UUID, start: date, end: date, group_by: GroupBy
    ) -> Sequence[Row]:
        """Income and expense for each period that has entries, by the period's first day."""
        # An inline unit, because PostgreSQL would see two bound ones as different expressions.
        unit = literal_column(f"'{group_by.value}'")
        period = cast(func.date_trunc(unit, cast(Transaction.occurred_on, DateTime)), Date)
        return self.db.execute(
            select(period.label("start"), _income, _expense)
            .where(Transaction.user_id == user_id, Transaction.occurred_on.between(start, end))
            .group_by(period)
        ).all()

    def totals_by_category(
        self, user_id: uuid.UUID, start: date, end: date, type_: TransactionType
    ) -> dict[tuple[uuid.UUID, str], Decimal]:
        """Totals by (id, name) of the top-level category."""
        top_id = func.coalesce(_Parent.id, Category.id)
        top_name = func.coalesce(_Parent.name, Category.name)
        rows = self.db.execute(
            select(top_id, top_name, func.sum(Transaction.amount))
            .join(Category, Category.id == Transaction.category_id)
            .outerjoin(_Parent, _Parent.id == Category.parent_id)
            .where(
                Transaction.user_id == user_id,
                Transaction.type == type_,
                Transaction.occurred_on.between(start, end),
            )
            .group_by(top_id, top_name)
        )
        return {(category_id, name): amount for category_id, name, amount in rows}
