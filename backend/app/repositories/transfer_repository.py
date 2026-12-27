import uuid
from collections.abc import Sequence

from sqlalchemy import Row, Select, func, or_, select
from sqlalchemy.orm import Session, aliased

from app.models import Account, Transfer
from app.schemas.transfer import TransferFilters

_From = aliased(Account)
_To = aliased(Account)


class TransferRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def _details(self, user_id: uuid.UUID) -> Select:
        return (
            select(
                *Transfer.__table__.columns,
                _From.name.label("from_account_name"),
                _To.name.label("to_account_name"),
            )
            .join(_From, _From.id == Transfer.from_account_id)
            .join(_To, _To.id == Transfer.to_account_id)
            .where(Transfer.user_id == user_id)
        )

    def get_details(self, user_id: uuid.UUID, transfer_id: uuid.UUID) -> Row | None:
        return self.db.execute(
            self._details(user_id).where(Transfer.id == transfer_id)
        ).one_or_none()

    def search(self, user_id: uuid.UUID, filters: TransferFilters) -> tuple[Sequence[Row], int]:
        query = self._details(user_id)
        if filters.account_id:
            query = query.where(
                or_(
                    Transfer.from_account_id == filters.account_id,
                    Transfer.to_account_id == filters.account_id,
                )
            )
        total = self.db.scalar(select(func.count()).select_from(query.subquery())) or 0
        page = query.order_by(Transfer.occurred_on.desc(), Transfer.created_at.desc(), Transfer.id)
        rows = self.db.execute(page.offset(filters.offset).limit(filters.page_size)).all()
        return rows, total

    def add(self, transfer: Transfer) -> None:
        self.db.add(transfer)
        self.db.flush()
