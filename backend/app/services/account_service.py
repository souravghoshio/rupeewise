import uuid
from collections.abc import Sequence

from sqlalchemy import Row
from sqlalchemy.orm import Session

from app.core.errors import ConflictError, InvalidFieldError, NotFoundError
from app.models import Account
from app.models.enums import AccountType
from app.repositories.account_repository import AccountRepository
from app.schemas.account import AccountCreate, AccountUpdate

_BANK_ACCOUNTS = {AccountType.SAVINGS, AccountType.CURRENT}


class AccountService:
    def __init__(self, db: Session, user_id: uuid.UUID) -> None:
        self.db = db
        self.user_id = user_id
        self.accounts = AccountRepository(db)

    def list(self, is_active: bool | None) -> Sequence[Row]:
        return self.accounts.list_with_balances(self.user_id, is_active)

    def get(self, account_id: uuid.UUID) -> Row:
        row = self.accounts.get_with_balance(self.user_id, account_id)
        if row is None:
            raise NotFoundError("Account")
        return row

    def create(self, data: AccountCreate) -> Row:
        self._check_bank_name(data.type, data.bank_name)
        account = Account(user_id=self.user_id, **data.model_dump())
        self.accounts.add(account)
        self.db.commit()
        return self.get(account.id)

    def update(self, account_id: uuid.UUID, data: AccountUpdate) -> Row:
        account = self._get_model(account_id)
        changes = data.changes()
        self._check_bank_name(
            changes.get("type", account.type), changes.get("bank_name", account.bank_name)
        )
        for field, value in changes.items():
            setattr(account, field, value)
        self.db.commit()
        return self.get(account_id)

    def delete(self, account_id: uuid.UUID) -> None:
        account = self._get_model(account_id)
        if self.accounts.has_movements(self.user_id, account_id):
            raise ConflictError(
                "account_in_use",
                "This account has transactions or transfers. Archive it instead.",
            )
        self.accounts.delete(account)
        self.db.commit()

    def get_open_account(self, account_id: uuid.UUID, field: str) -> Account:
        """The account for a new entry. `field` is the input to blame if it is archived."""
        account = self._get_model(account_id)
        if not account.is_active:
            raise InvalidFieldError(field, "This account is archived")
        return account

    def _get_model(self, account_id: uuid.UUID) -> Account:
        account = self.accounts.get(self.user_id, account_id)
        if account is None:
            raise NotFoundError("Account")
        return account

    @staticmethod
    def _check_bank_name(type_: AccountType, bank_name: str | None) -> None:
        if type_ in _BANK_ACCOUNTS and not bank_name:
            raise InvalidFieldError("bank_name", "Enter the bank name")
