import uuid

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models import Receipt


class ReceiptRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, user_id: uuid.UUID, receipt_id: uuid.UUID) -> Receipt | None:
        return self.db.scalar(
            select(Receipt).where(Receipt.id == receipt_id, Receipt.user_id == user_id)
        )

    def lock(self, user_id: uuid.UUID, receipt_id: uuid.UUID) -> Receipt | None:
        """Like get, but other requests for this receipt wait until the transaction ends."""
        return self.db.scalar(
            select(Receipt)
            .where(Receipt.id == receipt_id, Receipt.user_id == user_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )

    def lock_by_image(self, user_id: uuid.UUID, image_sha256: str) -> Receipt | None:
        return self.db.scalar(
            select(Receipt)
            .where(Receipt.user_id == user_id, Receipt.image_sha256 == image_sha256)
            .with_for_update()
            .execution_options(populate_existing=True)
        )

    def add(self, receipt: Receipt) -> None:
        self.db.add(receipt)
        self.db.flush()

    def delete_for_transaction(self, user_id: uuid.UUID, transaction_id: uuid.UUID) -> None:
        self.db.execute(
            delete(Receipt).where(
                Receipt.user_id == user_id, Receipt.transaction_id == transaction_id
            )
        )
