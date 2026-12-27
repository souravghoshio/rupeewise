import uuid
from collections.abc import Sequence

from sqlalchemy import Row
from sqlalchemy.orm import Session

from app.core.errors import InvalidFieldError, NotFoundError
from app.models import Transfer
from app.repositories.transfer_repository import TransferRepository
from app.schemas.transfer import TransferCreate, TransferFilters
from app.services.account_service import AccountService


class TransferService:
    def __init__(self, db: Session, user_id: uuid.UUID) -> None:
        self.db = db
        self.user_id = user_id
        self.transfers = TransferRepository(db)
        self.accounts = AccountService(db, user_id)

    def search(self, filters: TransferFilters) -> tuple[Sequence[Row], int]:
        return self.transfers.search(self.user_id, filters)

    def create(self, data: TransferCreate) -> Row:
        if data.from_account_id == data.to_account_id:
            raise InvalidFieldError("to_account_id", "Choose a different account")
        self.accounts.get_open_account(data.from_account_id, "from_account_id")
        self.accounts.get_open_account(data.to_account_id, "to_account_id")
        transfer = Transfer(user_id=self.user_id, **data.model_dump())
        self.transfers.add(transfer)
        self.db.commit()
        row = self.transfers.get_details(self.user_id, transfer.id)
        if row is None:
            raise NotFoundError("Transfer")
        return row
