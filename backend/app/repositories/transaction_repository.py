import uuid
from collections.abc import Sequence
from datetime import date
from decimal import Decimal

from sqlalchemy import Row, Select, func, or_, select
from sqlalchemy.orm import Session, aliased

from app.models import Account, Category, Transaction
from app.models.enums import TransactionType
from app.schemas.transaction import TransactionFilters, TransactionSort

_Parent = aliased(Category)

_ORDER = {
    TransactionSort.NEWEST: (Transaction.occurred_on.desc(), Transaction.created_at.desc()),
    TransactionSort.OLDEST: (Transaction.occurred_on, Transaction.created_at),
    TransactionSort.AMOUNT_HIGH: (Transaction.amount.desc(), Transaction.occurred_on.desc()),
    TransactionSort.AMOUNT_LOW: (Transaction.amount, Transaction.occurred_on.desc()),
}


class TransactionRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, user_id: uuid.UUID, transaction_id: uuid.UUID) -> Transaction | None:
        return self.db.scalar(
            select(Transaction).where(
                Transaction.id == transaction_id, Transaction.user_id == user_id
            )
        )

    def _details(self, user_id: uuid.UUID) -> Select:
        """Transactions with the names of their account and category."""
        return (
            select(
                *Transaction.__table__.columns,
                Account.name.label("account_name"),
                Category.name.label("category_name"),
                _Parent.id.label("parent_category_id"),
                _Parent.name.label("parent_category_name"),
            )
            .join(Account, Account.id == Transaction.account_id)
            .join(Category, Category.id == Transaction.category_id)
            .outerjoin(_Parent, _Parent.id == Category.parent_id)
            .where(Transaction.user_id == user_id)
        )

    def get_details(self, user_id: uuid.UUID, transaction_id: uuid.UUID) -> Row | None:
        return self.db.execute(
            self._details(user_id).where(Transaction.id == transaction_id)
        ).one_or_none()

    def find_expense(
        self, user_id: uuid.UUID, amount: Decimal, occurred_on: date | None
    ) -> Row | None:
        return self.db.execute(
            self._details(user_id)
            .where(
                Transaction.type == TransactionType.EXPENSE,
                Transaction.amount == amount,
                Transaction.occurred_on == occurred_on,
            )
            .limit(1)
        ).one_or_none()

    def search(self, user_id: uuid.UUID, filters: TransactionFilters) -> tuple[Sequence[Row], int]:
        """Return one page of matches and how many there are in total."""
        query = self._details(user_id)
        if filters.type:
            query = query.where(Transaction.type == filters.type)
        if filters.account_id:
            query = query.where(Transaction.account_id == filters.account_id)
        if filters.category_id:
            query = query.where(
                or_(
                    Category.id == filters.category_id,
                    Category.parent_id == filters.category_id,
                )
            )
        if filters.date_from:
            query = query.where(Transaction.occurred_on >= filters.date_from)
        if filters.date_to:
            query = query.where(Transaction.occurred_on <= filters.date_to)
        if filters.search:
            searchable = (
                Transaction.description,
                Transaction.merchant,
                Category.name,
                _Parent.name,
                Account.name,
            )
            query = query.where(
                # autoescape makes % and _ ordinary characters.
                or_(*(column.icontains(filters.search, autoescape=True) for column in searchable))
            )

        total = self.db.scalar(select(func.count()).select_from(query.subquery())) or 0
        page = query.order_by(*_ORDER[filters.sort], Transaction.id)
        rows = self.db.execute(page.offset(filters.offset).limit(filters.page_size)).all()
        return rows, total

    def add(self, transaction: Transaction) -> None:
        self.db.add(transaction)
        self.db.flush()

    def delete(self, transaction: Transaction) -> None:
        self.db.delete(transaction)
        self.db.flush()
