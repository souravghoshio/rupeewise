import base64
import binascii
import hashlib
import uuid
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
from typing import Any

from sqlalchemy import Row
from sqlalchemy.orm import Session

from app.core.errors import AppError, ConflictError, InvalidFieldError, NotFoundError
from app.models import Category, Receipt
from app.models.enums import ReceiptStatus, TransactionType
from app.repositories.receipt_repository import ReceiptRepository
from app.repositories.transaction_repository import TransactionRepository
from app.schemas.common import latest_today
from app.schemas.receipt import MAX_IMAGE_BYTES, ReceiptConfirm, ReceiptUpload
from app.schemas.transaction import TransactionCreate
from app.services.bill_reader import BillItem, BillReader, BillReaderError, BillReading
from app.services.category_service import CategoryService
from app.services.transaction_service import TransactionService

# Longer than a reader may take, so by then the request that was reading has died.
_READING_LIMIT = timedelta(minutes=2)
_MAX_ITEMS = 200
# Bills are often rounded to a whole rupee.
_ROUNDING = Decimal("1")
_OLDEST_DATE = date(2000, 1, 1)

_UNREADABLE = (
    "The details could not be read. Try again in good light, with the whole bill flat and in focus."
)


class ReceiptService:
    def __init__(self, db: Session, user_id: uuid.UUID) -> None:
        self.db = db
        self.user_id = user_id
        self.receipts = ReceiptRepository(db)
        self.transactions = TransactionService(db, user_id)
        self.categories = CategoryService(db, user_id)

    def upload(self, data: ReceiptUpload, reader: BillReader | None) -> dict[str, Any]:
        """Read a bill. A photo that was read before is not sent to the reader again."""
        if reader is None:
            raise AppError(
                503,
                "scanner_not_set_up",
                "The bill scanner is not set up yet. Add GEMINI_API_KEY to backend/.env.",
            )
        image, mime_type = _decode_image(data.image)
        receipt = self._start_reading(hashlib.sha256(image).hexdigest())
        if receipt.status == ReceiptStatus.NEEDS_REVIEW:
            return self._describe(receipt)

        category_names = list(dict.fromkeys(c.name for c in self._expense_categories()))
        # Ends the database transaction, so no connection is held while the reader works.
        self.db.commit()
        try:
            self._apply(receipt, reader.read(image, mime_type, category_names), category_names)
        except BillReaderError as exc:
            _fail(receipt, str(exc))
        self.db.commit()
        return self._describe(receipt)

    def get(self, receipt_id: uuid.UUID) -> dict[str, Any]:
        receipt = self.receipts.get(self.user_id, receipt_id)
        if receipt is None:
            raise NotFoundError("Receipt")
        return self._describe(receipt)

    def confirm(self, receipt_id: uuid.UUID, data: ReceiptConfirm) -> Row:
        """The only place where a bill becomes an expense."""
        # The lock makes a double tap wait, and then find the receipt already confirmed.
        receipt = self.receipts.lock(self.user_id, receipt_id)
        if receipt is None:
            raise NotFoundError("Receipt")
        if receipt.status == ReceiptStatus.CONFIRMED:
            raise _already_added()
        if receipt.status != ReceiptStatus.NEEDS_REVIEW:
            raise ConflictError("receipt_not_ready", "This bill has not been read yet.")
        transaction = self.transactions.add(
            TransactionCreate(type=TransactionType.EXPENSE, **data.model_dump())
        )
        receipt.status = ReceiptStatus.CONFIRMED
        receipt.transaction_id = transaction.id
        self.db.commit()
        return self.transactions.get(transaction.id)

    def _start_reading(self, image_sha256: str) -> Receipt:
        """The receipt for this photo, marked as being read unless it is waiting for review."""
        receipt = self.receipts.lock_by_image(self.user_id, image_sha256)
        if receipt is None:
            receipt = Receipt(
                user_id=self.user_id,
                status=ReceiptStatus.PROCESSING,
                image_sha256=image_sha256,
                storage_key="",
            )
            self.receipts.add(receipt)
            return receipt
        if receipt.status == ReceiptStatus.CONFIRMED:
            raise _already_added()
        if receipt.status == ReceiptStatus.NEEDS_REVIEW:
            return receipt
        now = datetime.now(UTC)
        if receipt.status == ReceiptStatus.PROCESSING and now - receipt.updated_at < _READING_LIMIT:
            raise ConflictError(
                "receipt_in_progress", "This bill is still being read. Try again in a minute."
            )
        receipt.status = ReceiptStatus.PROCESSING
        receipt.failure_reason = None
        receipt.updated_at = now
        return receipt

    def _apply(self, receipt: Receipt, reading: BillReading, category_names: list[str]) -> None:
        """Keep what is usable. Anything doubtful is left empty for the user to fill in."""
        if not reading.is_bill:
            return _fail(receipt, "This does not look like a bill. Try another photo.")
        currency = (reading.currency or "INR").upper()
        if currency != "INR":
            return _fail(
                receipt,
                f"This bill is in {currency[:3]}, and RupeeWise only handles rupees. "
                "Add the expense yourself with the amount in rupees.",
            )
        total = _money(reading.total)
        if total is not None and total <= 0:
            total = None
        merchant = _clean(reading.merchant, 120)
        if total is None and merchant is None and not reading.items:
            return _fail(receipt, _UNREADABLE)

        tax = _money(reading.tax)
        if tax is not None and (tax < 0 or (total is not None and tax > total)):
            tax = None
        bill_date = reading.bill_date
        if bill_date and not _OLDEST_DATE <= bill_date <= latest_today():
            bill_date = None

        receipt.status = ReceiptStatus.NEEDS_REVIEW
        receipt.merchant = merchant
        receipt.bill_date = bill_date
        receipt.total_amount = total
        receipt.tax_amount = tax
        receipt.line_items = [_item(item) for item in reading.items[:_MAX_ITEMS]]
        if reading.category_name in category_names:
            receipt.suggested_category_name = reading.category_name

    def _describe(self, receipt: Receipt) -> dict[str, Any]:
        category = self._suggested_category(receipt.suggested_category_name)
        duplicate = None
        if receipt.status == ReceiptStatus.NEEDS_REVIEW and receipt.total_amount:
            duplicate = TransactionRepository(self.db).find_expense(
                self.user_id, receipt.total_amount, receipt.bill_date
            )
        return {
            "id": receipt.id,
            "status": receipt.status,
            "failure_reason": receipt.failure_reason,
            "merchant": receipt.merchant,
            "bill_date": receipt.bill_date,
            "total_amount": receipt.total_amount,
            "tax_amount": receipt.tax_amount,
            "line_items": receipt.line_items or [],
            "total_matches_items": _total_matches_items(receipt),
            "suggested_category_id": category.id if category else None,
            "suggested_parent_category_id": category.parent_id if category else None,
            "possible_duplicate": duplicate,
            "transaction_id": receipt.transaction_id,
            "created_at": receipt.created_at,
        }

    def _expense_categories(self) -> list[Category]:
        return list(self.categories.list(TransactionType.EXPENSE))

    def _suggested_category(self, name: str | None) -> Category | None:
        """Found by name each time, because it may have been renamed or deleted since."""
        if name is None:
            return None
        matches = [c for c in self._expense_categories() if c.name == name]
        # A subcategory says more than a parent with the same name.
        return next((c for c in matches if c.parent_id), matches[0] if matches else None)


def _decode_image(text: str) -> tuple[bytes, str]:
    try:
        image = base64.b64decode(text, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise InvalidFieldError("image", "This is not a valid image") from exc
    if len(image) > MAX_IMAGE_BYTES:
        raise InvalidFieldError("image", "Use an image smaller than 5 MB")
    # The content decides, because a file name or a header can say anything.
    if image.startswith(b"\xff\xd8\xff"):
        return image, "image/jpeg"
    if image.startswith(b"\x89PNG\r\n\x1a\n"):
        return image, "image/png"
    if image.startswith(b"RIFF") and image[8:12] == b"WEBP":
        return image, "image/webp"
    raise InvalidFieldError("image", "Use a JPEG, PNG or WebP image")


def _fail(receipt: Receipt, reason: str) -> None:
    receipt.status = ReceiptStatus.FAILED
    receipt.failure_reason = reason[:500]


def _already_added() -> ConflictError:
    return ConflictError("receipt_already_added", "You have already added this bill.")


def _clean(text: str | None, max_length: int) -> str | None:
    """PostgreSQL text cannot hold NUL characters."""
    return (text or "").replace("\x00", "").strip()[:max_length].strip() or None


def _money(value: Decimal | None) -> Decimal | None:
    """Two decimals, or None if it does not fit NUMERIC(14, 2)."""
    if value is None or not value.is_finite() or abs(value) >= Decimal("999999999999.99"):
        return None
    return value.quantize(Decimal("0.01"))


def _item(item: BillItem) -> dict[str, str | None]:
    """Numbers are kept as text, because JSON would turn them into floats."""
    amount = _money(item.amount)
    quantity = _money(item.quantity)
    return {
        "name": _clean(item.name, 200) or "Item",
        "quantity": None if quantity is None else f"{quantity.normalize():f}",
        "amount": None if amount is None else str(amount),
    }


def _total_matches_items(receipt: Receipt) -> bool | None:
    amounts = [item["amount"] for item in receipt.line_items or []]
    if receipt.total_amount is None or not amounts or None in amounts:
        return None
    items_total = sum(Decimal(amount) for amount in amounts)
    # Some bills print prices with the tax included, others add it at the end.
    return any(
        abs(items_total + tax - receipt.total_amount) <= _ROUNDING
        for tax in (Decimal(0), receipt.tax_amount or Decimal(0))
    )
