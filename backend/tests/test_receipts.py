"""The bill scanner with a stand-in for the AI provider. No test sends anything to Google."""

import base64
import uuid
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal

import pytest
from sqlalchemy import select, update

from app.api.deps import get_bill_reader
from app.main import app
from app.models import Receipt
from app.models.enums import ReceiptStatus
from app.services.bill_reader import BillItem, BillReaderError, BillReading

JPEG = b"\xff\xd8\xff\xe0 a photo"
BILL = {
    "is_bill": True,
    "currency": "INR",
    "merchant": "Kirana Store",
    "bill_date": date(2026, 1, 15),
    "total": Decimal("105.00"),
    "tax": Decimal("5"),
    "items": [
        BillItem("Rice", Decimal("0.5"), Decimal("60")),
        BillItem("Dal", None, Decimal("50")),
        BillItem("Discount", None, Decimal("-10")),
    ],
    "category_name": "Groceries",
}


class FakeReader:
    def __init__(self) -> None:
        self.answer: BillReading | Exception = BillReading(**BILL)
        self.calls: list[tuple] = []

    def sees(self, **changes) -> None:
        self.answer = BillReading(**(BILL | changes))

    def read(self, image, mime_type, category_names):
        self.calls.append((image, mime_type, category_names))
        if isinstance(self.answer, Exception):
            raise self.answer
        return self.answer


@pytest.fixture
def reader(client) -> FakeReader:
    fake = FakeReader()
    app.dependency_overrides[get_bill_reader] = lambda: fake
    return fake


def upload(user, image: bytes = JPEG):
    return user.post("/receipts/upload", image=base64.b64encode(image).decode())


def scan(user, image: bytes = JPEG) -> dict:
    response = upload(user, image)
    assert response.status_code == 201, response.text
    return response.json()


def confirm(user, receipt: dict, account: dict, amount: str = "105.00", **overrides):
    data = user.entry_data(account, amount) | {"merchant": "Kirana Store"} | overrides
    del data["type"]
    return user.post(f"/receipts/{receipt['id']}/confirm", **data)


def test_scan_fills_in_the_details_and_saves_no_expense(asha, reader):
    receipt = scan(asha)
    assert receipt["status"] == "NEEDS_REVIEW"
    assert receipt["merchant"] == "Kirana Store"
    assert receipt["bill_date"] == "2026-01-15"
    assert (receipt["total_amount"], receipt["tax_amount"]) == ("105.00", "5.00")
    assert receipt["line_items"][0] == {"name": "Rice", "quantity": "0.5", "amount": "60.00"}
    assert receipt["total_matches_items"] is True
    assert receipt["suggested_category_id"] == asha.category_id("Groceries")
    assert receipt["suggested_parent_category_id"] == asha.category_id("Food & Dining")
    assert receipt["possible_duplicate"] is None
    assert receipt["transaction_id"] is None
    assert asha.get(f"/receipts/{receipt['id']}").json() == receipt
    assert asha.get("/transactions").json()["total"] == 0


def test_reader_gets_the_photo_and_only_expense_categories(asha, reader):
    scan(asha)
    image, mime_type, names = reader.calls[0]
    assert (image, mime_type) == (JPEG, "image/jpeg")
    assert "Groceries" in names
    assert "Salary" not in names


def test_confirm_saves_what_the_user_checked(asha, reader):
    account = asha.account(opening_balance="500")
    receipt = scan(asha)
    response = confirm(asha, receipt, account, "99.50", merchant="Corrected name")
    assert response.status_code == 201, response.text
    expense = response.json()
    assert (expense["type"], expense["amount"]) == ("EXPENSE", "99.50")
    assert expense["merchant"] == "Corrected name"
    assert asha.balance(account) == "400.50"
    after = asha.get(f"/receipts/{receipt['id']}").json()
    assert (after["status"], after["transaction_id"]) == ("CONFIRMED", expense["id"])


def test_a_bill_can_be_added_only_once(asha, reader):
    account = asha.account()
    receipt = scan(asha)
    assert confirm(asha, receipt, account).status_code == 201
    for response in (confirm(asha, receipt, account), upload(asha)):
        assert response.status_code == 409
        assert response.json()["error"]["code"] == "receipt_already_added"
    assert asha.get("/transactions").json()["total"] == 1
    assert len(reader.calls) == 1


def test_confirm_is_validated_and_a_refusal_changes_nothing(asha, reader):
    account = asha.account()
    receipt = scan(asha)
    assert confirm(asha, receipt, account, "0").status_code == 422
    income = confirm(asha, receipt, account, category_id=asha.category_id("Salary", "INCOME"))
    assert income.json()["error"]["fields"][0]["field"] == "category_id"
    assert asha.get(f"/receipts/{receipt['id']}").json()["status"] == "NEEDS_REVIEW"
    assert asha.get("/transactions").json()["total"] == 0
    assert confirm(asha, receipt, account).status_code == 201


def test_the_same_photo_is_read_once_while_it_waits_for_review(asha, reader):
    first = scan(asha)
    assert scan(asha) == first
    assert len(reader.calls) == 1


def test_deleting_the_expense_lets_the_bill_be_added_again(asha, reader):
    account = asha.account()
    receipt = scan(asha)
    expense = confirm(asha, receipt, account).json()
    assert asha.delete(f"/transactions/{expense['id']}").status_code == 204
    assert asha.get(f"/receipts/{receipt['id']}").status_code == 404
    assert confirm(asha, scan(asha), account).status_code == 201


@pytest.mark.parametrize(
    ("seen", "reason"),
    [
        ({"is_bill": False}, "does not look like a bill"),
        ({"total": None, "merchant": " ", "items": []}, "could not be read"),
        ({"currency": "usd"}, "in USD"),
    ],
)
def test_an_unusable_photo_fails_with_a_reason(asha, reader, seen, reason):
    reader.sees(**seen)
    receipt = scan(asha)
    assert receipt["status"] == "FAILED"
    assert reason in receipt["failure_reason"]
    response = confirm(asha, receipt, asha.account())
    assert response.json()["error"]["code"] == "receipt_not_ready"


def test_a_failed_photo_can_be_tried_again(asha, reader):
    reader.answer = BillReaderError("Busy, try later.")
    failed = scan(asha)
    assert (failed["status"], failed["failure_reason"]) == ("FAILED", "Busy, try later.")
    reader.sees()
    again = scan(asha)
    assert again["id"] == failed["id"]
    assert (again["status"], again["failure_reason"]) == ("NEEDS_REVIEW", None)


def test_a_photo_being_read_is_not_read_twice_unless_that_request_died(db, asha, reader):
    receipt = scan(asha)
    row = update(Receipt).where(Receipt.id == uuid.UUID(receipt["id"]))
    now = datetime.now(UTC)
    db.execute(row.values(status=ReceiptStatus.PROCESSING, updated_at=now))
    assert upload(asha).json()["error"]["code"] == "receipt_in_progress"
    db.execute(row.values(updated_at=now - timedelta(minutes=3)))
    assert scan(asha)["status"] == "NEEDS_REVIEW"
    assert len(reader.calls) == 2


@pytest.mark.parametrize(
    ("seen", "field"),
    [
        ({"total": Decimal("0")}, "total_amount"),
        ({"total": Decimal("-5")}, "total_amount"),
        ({"total": Decimal("1e15")}, "total_amount"),
        ({"total": Decimal("NaN")}, "total_amount"),
        ({"tax": Decimal("-1")}, "tax_amount"),
        ({"tax": Decimal("106")}, "tax_amount"),
        ({"bill_date": date.today() + timedelta(days=3)}, "bill_date"),
        ({"bill_date": date(1926, 1, 1)}, "bill_date"),
        ({"merchant": "\x00"}, "merchant"),
        ({"category_name": "Invented"}, "suggested_category_id"),
        ({"category_name": None}, "suggested_category_id"),
    ],
)
def test_doubtful_values_are_left_for_the_user(asha, reader, seen, field):
    reader.sees(**seen)
    receipt = scan(asha)
    assert receipt["status"] == "NEEDS_REVIEW"
    assert receipt[field] is None


@pytest.mark.parametrize(
    ("seen", "matches"),
    [
        ({"total": Decimal("100")}, True),  # Tax was already in the prices.
        ({"total": Decimal("105.60")}, True),  # Rounded.
        ({"total": Decimal("1050")}, False),
        ({"total": None}, None),
        ({"items": []}, None),
        ({"items": [BillItem("Rice")]}, None),
    ],
)
def test_total_is_compared_with_the_items(asha, reader, seen, matches):
    reader.sees(**seen)
    assert scan(asha)["total_matches_items"] is matches


def test_an_expense_with_the_same_date_and_amount_is_pointed_out(asha, ravi, reader):
    ravi.entry(ravi.account(), "105.00")
    account = asha.account()
    asha.entry(account, "105.00", occurred_on="2026-01-14")
    asha.entry(account, "105.00", "Salary", type="INCOME")
    receipt = scan(asha)
    assert receipt["possible_duplicate"] is None
    entry = asha.entry(account, "105", merchant="Typed in")
    found = asha.get(f"/receipts/{receipt['id']}").json()["possible_duplicate"]
    assert found == {"id": entry["id"], "merchant": "Typed in", "category_name": "Groceries"}


@pytest.mark.parametrize(
    "image", ["", "not base64!", base64.b64encode(b"%PDF-1.7").decode(), "A" * 7_100_000]
)
def test_only_images_are_accepted(asha, reader, image):
    response = asha.post("/receipts/upload", image=image)
    assert response.status_code == 422
    assert [f["field"] for f in response.json()["error"]["fields"]] == ["image"]
    assert reader.calls == []


def test_receipts_belong_to_one_user(asha, ravi, reader):
    theirs = scan(ravi)
    missing = {"id": str(uuid.uuid4())}
    account = asha.account()
    for receipt in (theirs, missing):
        assert asha.get(f"/receipts/{receipt['id']}").status_code == 404
        assert confirm(asha, receipt, account).status_code == 404
    # The same photo from someone else is a separate bill, read separately.
    assert scan(asha)["id"] != theirs["id"]


def test_login_is_required(client):
    path = f"/receipts/{uuid.uuid4()}"
    assert client.get(path).status_code == 401
    assert client.post(f"{path}/confirm", json={}).status_code == 401
    assert client.post("/receipts/upload", json={}).status_code == 401


def test_without_a_key_only_the_scanner_is_off(db, asha, monkeypatch):
    monkeypatch.setattr("app.api.deps.get_settings", lambda: _settings(gemini_api_key=" "))
    response = upload(asha)
    assert response.status_code == 503
    assert response.json()["error"]["code"] == "scanner_not_set_up"
    assert db.scalar(select(Receipt)) is None
    asha.entry(asha.account(), "10")


def _settings(**overrides):
    from app.core.config import Settings

    return Settings(
        database_url="postgresql://localhost/x", jwt_secret_key="x" * 40, **overrides
    )
