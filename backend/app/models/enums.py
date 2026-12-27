from enum import StrEnum

from sqlalchemy import Enum


class AccountType(StrEnum):
    SAVINGS = "SAVINGS"
    CURRENT = "CURRENT"
    CASH = "CASH"
    WALLET = "WALLET"
    OTHER = "OTHER"


class TransactionType(StrEnum):
    INCOME = "INCOME"
    EXPENSE = "EXPENSE"


class ReceiptStatus(StrEnum):
    UPLOADED = "UPLOADED"
    PROCESSING = "PROCESSING"
    NEEDS_REVIEW = "NEEDS_REVIEW"
    CONFIRMED = "CONFIRMED"
    FAILED = "FAILED"


def enum_column(enum: type[StrEnum], name: str) -> Enum:
    """Stored as text with a CHECK constraint, which is simpler to migrate than a PG enum."""
    return Enum(enum, name=name, native_enum=False, create_constraint=True, length=20)
