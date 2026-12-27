import uuid
from collections.abc import Sequence

from sqlalchemy import Row, Select, case, exists, func, or_, select
from sqlalchemy.orm import Session

from app.models import Account, Transaction, Transfer
from app.models.enums import TransactionType


def _sum_for_account(amount, account_column):
    return (
        select(func.coalesce(func.sum(amount), 0))
        .where(account_column == Account.id)
        .correlate(Account)
        .scalar_subquery()
    )


_signed_amount = case(
    (Transaction.type == TransactionType.INCOME, Transaction.amount), else_=-Transaction.amount
)
_balance = (
    Account.opening_balance
    + _sum_for_account(_signed_amount, Transaction.account_id)
    + _sum_for_account(Transfer.amount, Transfer.to_account_id)
    - _sum_for_account(Transfer.amount, Transfer.from_account_id)
).label("balance")


class AccountRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, user_id: uuid.UUID, account_id: uuid.UUID) -> Account | None:
        return self.db.scalar(
            select(Account).where(Account.id == account_id, Account.user_id == user_id)
        )

    def _with_balance(self, user_id: uuid.UUID) -> Select:
        return select(*Account.__table__.columns, _balance).where(Account.user_id == user_id)

    def get_with_balance(self, user_id: uuid.UUID, account_id: uuid.UUID) -> Row | None:
        return self.db.execute(
            self._with_balance(user_id).where(Account.id == account_id)
        ).one_or_none()

    def list_with_balances(self, user_id: uuid.UUID, is_active: bool | None) -> Sequence[Row]:
        query = self._with_balance(user_id).order_by(Account.created_at, Account.id)
        if is_active is not None:
            query = query.where(Account.is_active == is_active)
        return self.db.execute(query).all()

    def has_movements(self, user_id: uuid.UUID, account_id: uuid.UUID) -> bool:
        transactions = exists().where(
            Transaction.user_id == user_id, Transaction.account_id == account_id
        )
        transfers = exists().where(
            Transfer.user_id == user_id,
            or_(Transfer.from_account_id == account_id, Transfer.to_account_id == account_id),
        )
        return bool(self.db.scalar(select(or_(transactions, transfers))))

    def add(self, account: Account) -> None:
        self.db.add(account)
        self.db.flush()

    def delete(self, account: Account) -> None:
        self.db.delete(account)
        self.db.flush()
