from datetime import date, timedelta

import pytest

from app.schemas.analytics import GroupBy
from app.services.analytics_service import previous_range, split_periods

JANUARY = {"date_from": "2026-01-01", "date_to": "2026-01-31"}
PATHS = [f"/analytics/{p}" for p in ("summary", "category-breakdown", "income-expense", "trends")]


@pytest.fixture
def history(asha) -> dict:
    """November to February, with entries on both edges of January."""
    bank = asha.account(name="Bank", type="SAVINGS", bank_name="SBI", opening_balance="1000")
    cash = asha.account(name="Cash")

    def spend(amount: str, category: str, day: str) -> None:
        asha.entry(bank, amount, category, occurred_on=day)

    def earn(amount: str, day: str) -> None:
        asha.entry(bank, amount, "Salary", type="INCOME", occurred_on=day)

    earn("500.00", "2025-11-30")
    spend("40.00", "Groceries", "2025-12-31")
    spend("25.00", "Movies", "2025-12-10")
    earn("2000.10", "2026-01-01")
    spend("100.10", "Groceries", "2026-01-01")
    spend("50.20", "Food & Dining", "2026-01-15")
    spend("300.00", "Rent", "2026-01-31")
    spend("7.00", "Groceries", "2026-02-01")
    asha.transfer(bank, cash, "400", occurred_on="2026-01-20")
    return {"bank": bank, "cash": cash}


def test_summary_counts_only_the_range_and_ignores_transfers(asha, history):
    assert asha.get("/analytics/summary", **JANUARY).json() == {
        # 1000 + 2500.10 income - 522.30 expenses, over all time.
        "total_balance": "2977.80",
        "income": "2000.10",
        "expenses": "450.30",
        "net_savings": "1549.80",
    }


def test_total_balance_matches_the_accounts_and_includes_archived_ones(asha, history):
    before = asha.get("/analytics/summary", **JANUARY).json()["total_balance"]
    assert asha.patch(f"/accounts/{history['cash']['id']}", is_active=False).status_code == 200
    assert asha.get("/analytics/summary", **JANUARY).json()["total_balance"] == before


def test_savings_can_be_negative(asha):
    asha.entry(asha.account(), "10.50")
    summary = asha.get("/analytics/summary", **JANUARY).json()
    assert summary["net_savings"] == summary["total_balance"] == "-10.50"


def test_figures_follow_edits_and_deletions(asha):
    account = asha.account()
    entry = asha.entry(account, "10")
    asha.patch(f"/transactions/{entry['id']}", amount="25")
    assert asha.get("/analytics/summary", **JANUARY).json()["expenses"] == "25.00"
    asha.patch(f"/transactions/{entry['id']}", occurred_on="2026-02-01")
    assert asha.get("/analytics/summary", **JANUARY).json()["expenses"] == "0.00"
    asha.delete(f"/transactions/{entry['id']}")
    assert asha.get("/analytics/summary", **JANUARY).json()["total_balance"] == "0.00"


def test_breakdown_rolls_subcategories_up_and_compares_with_last_month(asha, history):
    body = asha.get("/analytics/category-breakdown", **JANUARY).json()
    rows = [
        (i["category_name"], i["amount"], i["share"], i["previous_amount"]) for i in body["items"]
    ]
    assert rows == [
        ("Housing & Bills", "300.00", "66.6", "0.00"),
        ("Food & Dining", "150.30", "33.4", "40.00"),
        ("Entertainment", "0.00", "0.0", "25.00"),
    ]
    assert [i["change"] for i in body["items"]] == ["300.00", "110.30", "-25.00"]
    assert body["items"][1]["category_id"] == asha.category_id("Food & Dining")
    assert (body["total"], body["previous_total"]) == ("450.30", "65.00")
    assert (body["previous_from"], body["previous_to"]) == ("2025-12-01", "2025-12-31")


def test_breakdown_of_income(asha, history):
    body = asha.get("/analytics/category-breakdown", type="INCOME", **JANUARY).json()
    assert [(i["category_name"], i["share"]) for i in body["items"]] == [("Salary", "100.0")]


def test_income_expense_by_month_fills_quiet_months_with_zero(asha, history):
    body = asha.get(
        "/analytics/income-expense", date_from="2025-10-01", date_to="2026-01-31"
    ).json()
    assert [(i["period_start"], i["income"], i["expenses"]) for i in body["items"]] == [
        ("2025-10-01", "0.00", "0.00"),
        ("2025-11-01", "500.00", "0.00"),
        ("2025-12-01", "0.00", "65.00"),
        ("2026-01-01", "2000.10", "450.30"),
    ]


def test_weeks_start_on_monday_and_are_cut_at_the_range(asha, history):
    # 1 January 2026 is a Thursday.
    body = asha.get(
        "/analytics/income-expense", group_by="week", date_from="2026-01-01", date_to="2026-01-20"
    ).json()
    assert [(i["period_start"], i["period_end"], i["expenses"]) for i in body["items"]] == [
        ("2026-01-01", "2026-01-04", "100.10"),
        ("2026-01-05", "2026-01-11", "0.00"),
        ("2026-01-12", "2026-01-18", "50.20"),
        ("2026-01-19", "2026-01-20", "0.00"),
    ]


def test_trends_by_month(asha, history):
    body = asha.get("/analytics/trends", date_from="2025-11-01", date_to="2026-01-31").json()
    assert [(i["expenses"], i["net_savings"], i["cumulative_savings"]) for i in body["items"]] == [
        ("0.00", "500.00", "500.00"),
        ("65.00", "-65.00", "435.00"),
        ("450.30", "1549.80", "1984.80"),
    ]
    assert body["average_expenses"] == "171.77"


def test_trends_by_day(asha, history):
    body = asha.get("/analytics/trends", group_by="day", **JANUARY).json()
    assert len(body["items"]) == 31
    assert body["items"][-1]["period_start"] == body["items"][-1]["period_end"] == "2026-01-31"
    assert body["items"][-1]["cumulative_savings"] == "1549.80"


def test_every_endpoint_handles_a_new_user(asha):
    summary, breakdown, series, trends = (asha.get(p, **JANUARY).json() for p in PATHS)
    assert set(summary.values()) == {"0.00"}
    assert (breakdown["total"], breakdown["items"]) == ("0.00", [])
    assert [i["income"] for i in series["items"]] == ["0.00"]
    assert trends["average_expenses"] == "0.00"


def test_another_users_money_is_never_counted(asha, ravi, history):
    bodies = [ravi.get(path, **JANUARY).json() for path in PATHS]
    assert set(bodies[0].values()) == {"0.00"}
    assert bodies[1]["items"] == []
    assert [i["expenses"] for i in bodies[2]["items"] + bodies[3]["items"]] == ["0.00", "0.00"]


@pytest.mark.parametrize("path", PATHS)
def test_login_and_a_valid_range_are_required(client, asha, path):
    assert client.get(path, params=JANUARY).status_code == 401
    bad_ranges = [
        {},
        {"date_from": "2026-01-01"},
        {"date_from": "2026-01-02", "date_to": "2026-01-01"},
        {"date_from": "2010-01-01", "date_to": "2026-01-01"},
        {"date_from": "0001-01-01", "date_to": "0001-01-02"},
        {"date_from": "2026-01-01", "date_to": str(date.today() + timedelta(days=3))},
    ]
    for params in bad_ranges:
        response = asha.get(path, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"


def test_unknown_grouping_is_refused(asha):
    assert asha.get("/analytics/trends", group_by="year", **JANUARY).status_code == 422


@pytest.mark.parametrize(
    ("start", "end", "expected"),
    [
        # Whole months, whatever their lengths.
        ("2026-03-01", "2026-03-31", ("2026-02-01", "2026-02-28")),
        ("2026-02-01", "2026-02-28", ("2026-01-01", "2026-01-31")),
        ("2026-01-01", "2026-03-31", ("2025-10-01", "2025-12-31")),
        # Part of a month against the same part of the one before.
        ("2026-03-01", "2026-03-10", ("2026-02-01", "2026-02-10")),
        ("2026-03-01", "2026-03-30", ("2026-02-01", "2026-02-28")),
        # Anything else against the days just before it.
        ("2026-01-05", "2026-01-11", ("2025-12-29", "2026-01-04")),
        ("2026-01-15", "2026-01-15", ("2026-01-14", "2026-01-14")),
    ],
)
def test_previous_range(start, end, expected):
    result = previous_range(date.fromisoformat(start), date.fromisoformat(end))
    assert tuple(map(str, result)) == expected


@pytest.mark.parametrize("group_by", list(GroupBy))
def test_periods_cover_the_range_once(group_by):
    start, end = date(2023, 12, 20), date(2024, 3, 5)
    periods = list(split_periods(start, end, group_by))
    days = [a + timedelta(days=n) for a, b in periods for n in range((b - a).days + 1)]
    assert days == [start + timedelta(days=n) for n in range((end - start).days + 1)]
