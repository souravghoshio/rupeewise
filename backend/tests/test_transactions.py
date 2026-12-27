import uuid
from datetime import UTC, date, datetime, timedelta

import pytest

from app.core.errors import NotFoundError
from app.services.category_service import CategoryService


def amounts(user, **filters) -> list[str]:
    response = user.get("/transactions", **filters)
    assert response.status_code == 200, response.text
    return [t["amount"] for t in response.json()["items"]]


@pytest.fixture
def history(asha):
    """Four entries over two accounts, saved out of date order."""
    bank = asha.account(name="Main bank")
    cash = asha.account(name="Pocket")
    asha.entry(bank, "250.00", "Groceries", occurred_on="2026-01-10", merchant="Big Bazaar")
    asha.entry(cash, "40.00", "Bus", occurred_on="2026-02-01", description="50% off_day pass")
    asha.entry(bank, "9000.00", "Salary", type="INCOME", occurred_on="2026-01-31")
    asha.entry(cash, "120.00", "Food & Dining", occurred_on="2026-01-20")
    return {"bank": bank, "cash": cash}


def test_create_returns_everything_the_app_shows(asha):
    account = asha.account(name="Pocket")
    entry = asha.entry(account, "99.5", description="  ", merchant=" Kirana store ")
    assert entry["amount"] == "99.50"
    assert entry["description"] is None
    assert entry["merchant"] == "Kirana store"
    assert entry["account_name"] == "Pocket"
    assert entry["category_name"] == "Groceries"
    assert entry["parent_category_name"] == "Food & Dining"
    assert asha.get(f"/transactions/{entry['id']}").json() == entry


@pytest.mark.parametrize(
    ("change", "field"),
    [
        ({"amount": "0"}, "amount"),
        ({"amount": "-5"}, "amount"),
        ({"amount": "1.005"}, "amount"),
        ({"amount": "Infinity"}, "amount"),
        ({"amount": 10.1}, "amount"),
        ({"type": "TRANSFER"}, "type"),
        ({"occurred_on": "2026-02-30"}, "occurred_on"),
        ({"description": "x" * 501}, "description"),
        ({"merchant": "a\x00b"}, "merchant"),
    ],
)
def test_validation_names_the_field(asha, change, field):
    data = asha.entry_data(asha.account(), "10") | change
    response = asha.post("/transactions", **data)
    assert response.status_code == 422
    assert [f["field"] for f in response.json()["error"]["fields"]] == [field]


@pytest.mark.parametrize("field", ["type", "amount", "account_id", "category_id", "occurred_on"])
def test_required_fields_must_be_sent_and_cannot_be_cleared(asha, field):
    data = asha.entry_data(asha.account(), "10")
    entry = asha.post("/transactions", **data).json()
    del data[field]
    for response in (
        asha.post("/transactions", **data),
        asha.patch(f"/transactions/{entry['id']}", **{field: None}),
    ):
        assert response.status_code == 422
        assert [f["field"] for f in response.json()["error"]["fields"]] == [field]


def test_future_dates_are_refused_but_today_works_in_every_time_zone(asha):
    account = asha.account()
    today_in_kiribati = (datetime.now(UTC) + timedelta(hours=14)).date()
    asha.entry(account, "1", occurred_on=str(today_in_kiribati))
    data = asha.entry_data(account, "1", occurred_on=str(today_in_kiribati + timedelta(days=1)))
    assert asha.post("/transactions", **data).status_code == 422


def test_category_must_match_the_type(asha):
    data = asha.entry_data(asha.account(), "10", type="INCOME", category="Salary")
    wrong = asha.post("/transactions", **(data | {"type": "EXPENSE"}))
    assert wrong.status_code == 422
    assert wrong.json()["error"]["fields"][0]["field"] == "category_id"

    entry = asha.post("/transactions", **data).json()
    flipped = asha.patch(f"/transactions/{entry['id']}", type="EXPENSE")
    assert flipped.status_code == 422


def test_update_can_clear_optional_text(asha):
    entry = asha.entry(asha.account(), "10", description="lunch", merchant="Cafe")
    changed = asha.patch(f"/transactions/{entry['id']}", merchant=None).json()
    assert changed["merchant"] is None
    assert changed["description"] == "lunch"


def test_sorting(asha, history):
    assert amounts(asha) == ["40.00", "9000.00", "120.00", "250.00"]
    assert amounts(asha, sort="oldest") == ["250.00", "120.00", "9000.00", "40.00"]
    assert amounts(asha, sort="amount_high") == ["9000.00", "250.00", "120.00", "40.00"]
    assert amounts(asha, sort="amount_low") == ["40.00", "120.00", "250.00", "9000.00"]


def test_filters_combine(asha, history):
    assert amounts(asha, type="INCOME") == ["9000.00"]
    assert amounts(asha, account_id=history["cash"]["id"]) == ["40.00", "120.00"]
    january = {"date_from": "2026-01-10", "date_to": "2026-01-31"}
    assert amounts(asha, **january) == ["9000.00", "120.00", "250.00"]
    assert amounts(asha, **january, type="EXPENSE", account_id=history["bank"]["id"]) == ["250.00"]


def test_parent_category_filter_includes_subcategories(asha, history):
    assert amounts(asha, category_id=asha.category_id("Food & Dining")) == ["120.00", "250.00"]
    assert amounts(asha, category_id=asha.category_id("Groceries")) == ["250.00"]


@pytest.mark.parametrize(
    ("text", "found"),
    [
        ("big baz", ["250.00"]),
        ("DAY PASS", ["40.00"]),
        ("transport", ["40.00"]),
        ("main bank", ["9000.00", "250.00"]),
        ("50%", ["40.00"]),
        ("%", ["40.00"]),
        ("off_day", ["40.00"]),
        ("o_f", []),  # An underscore is a character here, not a wildcard.
        ("nothing", []),
        ("  ", ["40.00", "9000.00", "120.00", "250.00"]),
    ],
)
def test_search(asha, history, text, found):
    assert amounts(asha, search=text) == found


def test_pages_cover_everything_once(asha, history):
    first = asha.get("/transactions", page_size=3).json()
    second = asha.get("/transactions", page_size=3, page=2).json()
    assert first["total"] == second["total"] == 4
    assert (len(first["items"]), len(second["items"])) == (3, 1)
    assert len({t["id"] for t in first["items"] + second["items"]}) == 4
    assert asha.get("/transactions", page=9).json()["items"] == []


@pytest.mark.parametrize(
    "bad",
    [
        {"page": 0},
        {"page_size": 101},
        {"sort": "random"},
        {"account_id": "abc"},
        {"date_from": "2026-02-01", "date_to": "2026-01-01"},
    ],
)
def test_bad_filters_are_refused(asha, bad):
    assert asha.get("/transactions", **bad).status_code == 422


def test_concurrent_change_is_a_conflict_not_a_crash(asha, monkeypatch):
    """The category disappears between the check and the save."""
    data = asha.entry_data(asha.account(), "10")
    monkeypatch.setattr(
        "app.services.transaction_service.TransactionService._check_category", lambda *_: None
    )
    response = asha.post("/transactions", **(data | {"category_id": str(uuid.uuid4())}))
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "conflict"


def test_services_check_ownership_themselves(db, asha, ravi):
    ravis_id = uuid.UUID(ravi.get("/auth/me").json()["id"])
    with pytest.raises(NotFoundError):
        CategoryService(db, ravis_id).get(uuid.UUID(asha.category_id("Health")))


def test_dates_are_plain_dates(asha):
    entry = asha.entry(asha.account(), "1", occurred_on=str(date(2024, 2, 29)))
    assert entry["occurred_on"] == "2024-02-29"
