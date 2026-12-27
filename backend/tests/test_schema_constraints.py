"""The database itself must refuse invalid money movements and cross-user references."""

import uuid
from datetime import date
from decimal import Decimal

import pytest
from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError

from app.models import Account, Budget, Category, Receipt, Transaction, Transfer, User
from app.models.enums import AccountType, ReceiptStatus, TransactionType

TODAY = date(2026, 1, 15)


class Owner:
    def __init__(self, db, email: str) -> None:
        self.id = uuid.uuid4()
        db.add(User(id=self.id, email=email, full_name="Test", password_hash="x"))
        db.flush()
        self.bank = Account(user_id=self.id, name="Bank", type=AccountType.SAVINGS)
        self.cash = Account(user_id=self.id, name="Cash", type=AccountType.CASH)
        self.food = Category(user_id=self.id, name="Food", type=TransactionType.EXPENSE)
        self.salary = Category(user_id=self.id, name="Salary", type=TransactionType.INCOME)
        db.add_all([self.bank, self.cash, self.food, self.salary])
        db.flush()

    def expense(self, **overrides) -> Transaction:
        values = {
            "user_id": self.id,
            "account_id": self.bank.id,
            "category_id": self.food.id,
            "type": TransactionType.EXPENSE,
            "amount": Decimal("10.50"),
            "occurred_on": TODAY,
        }
        return Transaction(**(values | overrides))

    def transfer(self, **overrides) -> Transfer:
        values = {
            "user_id": self.id,
            "from_account_id": self.bank.id,
            "to_account_id": self.cash.id,
            "amount": Decimal("5"),
            "occurred_on": TODAY,
        }
        return Transfer(**(values | overrides))


@pytest.fixture
def asha(db) -> Owner:
    return Owner(db, "asha@example.com")


@pytest.fixture
def ravi(db) -> Owner:
    return Owner(db, "ravi@example.com")


def assert_rejected(db, row, constraint: str) -> None:
    db.add(row)
    with pytest.raises(IntegrityError) as error:
        db.flush()
    assert error.value.orig.diag.constraint_name == constraint


def test_valid_rows_are_accepted_and_money_stays_exact(db, asha):
    expense = asha.expense(amount=Decimal("999999999999.99"))
    db.add_all([expense, asha.transfer()])
    db.flush()
    db.refresh(expense)
    assert expense.amount == Decimal("999999999999.99")


@pytest.mark.parametrize("amount", ["0", "-1"])
def test_transaction_amount_must_be_positive(db, asha, amount):
    row = asha.expense(amount=Decimal(amount))
    assert_rejected(db, row, "ck_transactions_amount_positive")


def test_transaction_cannot_use_another_users_account(db, asha, ravi):
    row = asha.expense(account_id=ravi.bank.id)
    assert_rejected(db, row, "fk_transactions_account_id_accounts")


def test_transaction_cannot_use_another_users_category(db, asha, ravi):
    row = asha.expense(category_id=ravi.food.id)
    assert_rejected(db, row, "fk_transactions_category_id_categories")


def test_expense_cannot_use_an_income_category(db, asha):
    row = asha.expense(category_id=asha.salary.id)
    assert_rejected(db, row, "fk_transactions_category_id_categories")


def test_transfer_needs_two_different_accounts(db, asha):
    row = asha.transfer(to_account_id=asha.bank.id)
    assert_rejected(db, row, "ck_transfers_different_accounts")


def test_transfer_amount_must_be_positive(db, asha):
    assert_rejected(db, asha.transfer(amount=Decimal("-5")), "ck_transfers_amount_positive")


def test_transfer_cannot_reach_another_users_account(db, asha, ravi):
    row = asha.transfer(to_account_id=ravi.bank.id)
    assert_rejected(db, row, "fk_transfers_to_account_id_accounts")


def test_subcategory_cannot_hang_under_another_users_category(db, asha, ravi):
    row = Category(
        user_id=asha.id, parent_id=ravi.food.id, name="Snacks", type=TransactionType.EXPENSE
    )
    assert_rejected(db, row, "fk_categories_parent_id_categories")


def test_category_names_are_unique_ignoring_case(db, asha):
    row = Category(user_id=asha.id, name="FOOD", type=TransactionType.EXPENSE)
    assert_rejected(db, row, "uq_categories_top_level_name")


def test_budget_cannot_use_an_income_category(db, asha):
    row = Budget(
        user_id=asha.id, category_id=asha.salary.id, month=date(2026, 1, 1), amount=Decimal("100")
    )
    assert_rejected(db, row, "fk_budgets_category_id_categories")


def test_same_receipt_image_cannot_be_submitted_twice(db, asha):
    db.add(Receipt(user_id=asha.id, storage_key="a", image_sha256="f" * 64))
    db.flush()
    duplicate = Receipt(user_id=asha.id, storage_key="b", image_sha256="f" * 64)
    assert_rejected(db, duplicate, "uq_receipts_user_id_image_sha256")


def test_unconfirmed_receipt_cannot_have_a_transaction(db, asha):
    expense = asha.expense()
    db.add(expense)
    db.flush()
    row = Receipt(
        user_id=asha.id,
        storage_key="a",
        image_sha256="f" * 64,
        status=ReceiptStatus.NEEDS_REVIEW,
        transaction_id=expense.id,
    )
    assert_rejected(db, row, "ck_receipts_transaction_only_if_confirmed")


def test_deleting_a_user_removes_only_their_data(db, asha, ravi):
    db.add_all([asha.expense(), asha.transfer(), ravi.expense()])
    db.flush()
    db.execute(delete(User).where(User.id == asha.id))
    for model in (Account, Category, Transaction, Transfer):
        owners = set(db.scalars(select(model.user_id)))
        assert owners <= {ravi.id}
    assert db.scalar(select(func.count()).select_from(Transaction)) == 1
