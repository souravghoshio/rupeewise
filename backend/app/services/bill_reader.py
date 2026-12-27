"""What the bill scanner needs from an OCR or AI provider.

To change provider, write another class with this `read` method and return it from
`get_bill_reader` in app/api/deps.py. Nothing else knows which provider is in use.
"""

from collections.abc import Sequence
from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal
from typing import Protocol


@dataclass(frozen=True)
class BillItem:
    name: str
    quantity: Decimal | None = None
    # For the whole line, not for one piece. Negative for a discount.
    amount: Decimal | None = None


@dataclass(frozen=True)
class BillReading:
    """Exactly what the provider saw. ReceiptService decides what can be trusted."""

    is_bill: bool
    currency: str | None = None
    merchant: str | None = None
    bill_date: date | None = None
    total: Decimal | None = None
    tax: Decimal | None = None
    items: list[BillItem] = field(default_factory=list)
    category_name: str | None = None


class BillReaderError(Exception):
    """The provider could not answer. The message is shown to the user."""


class BillReader(Protocol):
    def read(self, image: bytes, mime_type: str, category_names: Sequence[str]) -> BillReading:
        """Read one bill. Raises BillReaderError."""
        ...
