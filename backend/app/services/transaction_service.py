import uuid
from collections.abc import Sequence

from sqlalchemy import Row
from sqlalchemy.orm import Session

from app.core.errors import InvalidFieldError, NotFoundError
from app.models import Transaction
from app.repositories.transaction_repository import TransactionRepository
from app.schemas.transaction import TransactionCreate, TransactionFilters, TransactionUpdate
from app.services.account_service import AccountService
from app.services.category_service import CategoryService


class TransactionService:
    def __init__(self, db: Session, user_id: uuid.UUID) -> None:
        self.db = db
        self.user_id = user_id
        self.transactions = TransactionRepository(db)
        self.accounts = AccountService(db, user_id)
        self.categories = CategoryService(db, user_id)

    def search(self, filters: TransactionFilters) -> tuple[Sequence[Row], int]:
        return self.transactions.search(self.user_id, filters)

    def get(self, transaction_id: uuid.UUID) -> Row:
        row = self.transactions.get_details(self.user_id, transaction_id)
        if row is None:
            raise NotFoundError("Transaction")
        return row

    def create(self, data: TransactionCreate) -> Row:
        self.accounts.get_open_account(data.account_id, "account_id")
        self._check_category(data.category_id, data.type)
        transaction = Transaction(user_id=self.user_id, **data.model_dump())
        self.transactions.add(transaction)
        self.db.commit()
        return self.get(transaction.id)

    def update(self, transaction_id: uuid.UUID, data: TransactionUpdate) -> Row:
        transaction = self._get_model(transaction_id)
        changes = data.changes()
        # An entry already on an archived account can still be corrected.
        if changes.get("account_id", transaction.account_id) != transaction.account_id:
            self.accounts.get_open_account(changes["account_id"], "account_id")
        self._check_category(
            changes.get("category_id", transaction.category_id),
            changes.get("type", transaction.type),
        )
        for field, value in changes.items():
            setattr(transaction, field, value)
        self.db.commit()
        return self.get(transaction_id)

    def delete(self, transaction_id: uuid.UUID) -> None:
        self.transactions.delete(self._get_model(transaction_id))
        self.db.commit()

    def _get_model(self, transaction_id: uuid.UUID) -> Transaction:
        transaction = self.transactions.get(self.user_id, transaction_id)
        if transaction is None:
            raise NotFoundError("Transaction")
        return transaction

    def _check_category(self, category_id: uuid.UUID, type_: str) -> None:
        if self.categories.get(category_id).type != type_:
            raise InvalidFieldError("category_id", f"Choose an {type_.lower()} category")
