import pytest


def error_fields(response) -> list[str]:
    assert response.status_code == 422, response.text
    return [f["field"] for f in response.json()["error"]["fields"]]


def test_new_account_starts_at_its_opening_balance(asha):
    account = asha.account(
        name=" HDFC ", type="SAVINGS", bank_name="HDFC Bank", opening_balance="1500.50"
    )
    assert account["name"] == "HDFC"
    assert account["balance"] == account["opening_balance"] == "1500.50"
    assert account["currency"] == "INR"
    assert account["is_active"] is True
    assert asha.get(f"/accounts/{account['id']}").json() == account


def test_balance_follows_every_kind_of_movement(asha):
    bank = asha.account(name="Bank", opening_balance="1000.00")
    cash = asha.account(name="Cash")
    asha.entry(bank, "500.25", "Salary", type="INCOME")
    asha.entry(bank, "200.10")
    asha.entry(bank, "0.05")
    asha.transfer(bank, cash, "300")

    assert asha.balance(bank) == "1000.10"
    assert asha.balance(cash) == "300.00"
    listed = {a["name"]: a["balance"] for a in asha.get("/accounts").json()}
    assert listed == {"Bank": "1000.10", "Cash": "300.00"}


def test_editing_and_deleting_entries_moves_the_balance(asha):
    bank = asha.account(name="Bank", opening_balance="100")
    cash = asha.account(name="Cash", opening_balance="100")
    entry = asha.entry(bank, "30")
    path = f"/transactions/{entry['id']}"

    asha.patch(path, amount="40")
    assert asha.balance(bank) == "60.00"

    asha.patch(path, account_id=cash["id"])
    assert (asha.balance(bank), asha.balance(cash)) == ("100.00", "60.00")

    salary = asha.category_id("Salary", "INCOME")
    asha.patch(path, type="INCOME", category_id=salary)
    assert asha.balance(cash) == "140.00"

    assert asha.delete(path).status_code == 204
    assert asha.balance(cash) == "100.00"


def test_balance_can_be_negative_and_exceed_one_amount(asha):
    overdrawn = asha.account(opening_balance="-50.25")
    asha.entry(overdrawn, "10")
    assert asha.balance(overdrawn) == "-60.25"

    rich = asha.account(opening_balance="999999999999.99")
    asha.entry(rich, "999999999999.99", "Salary", type="INCOME")
    assert asha.balance(rich) == "1999999999999.98"


def test_update_changes_only_what_was_sent(asha):
    account = asha.account(opening_balance="10")
    changed = asha.patch(f"/accounts/{account['id']}", name="Purse").json()
    assert changed == account | {"name": "Purse"}


def test_archived_account_keeps_history_but_takes_no_new_entries(asha):
    old = asha.account(name="Old", opening_balance="100")
    other = asha.account(name="Other")
    entry = asha.entry(old, "10")
    response = asha.patch(f"/accounts/{old['id']}", is_active=False)
    assert response.json()["is_active"] is False

    assert [a["name"] for a in asha.get("/accounts", is_active=True).json()] == ["Other"]
    assert [a["name"] for a in asha.get("/accounts", is_active=False).json()] == ["Old"]

    new_entry = asha.entry_data(old, "5")
    assert error_fields(asha.post("/transactions", **new_entry)) == ["account_id"]
    moved_in = asha.entry(other, "5")
    move = asha.patch(f"/transactions/{moved_in['id']}", account_id=old["id"])
    assert error_fields(move) == ["account_id"]
    for source, target, field in ((old, other, "from_account_id"), (other, old, "to_account_id")):
        transfer = asha.post(
            "/transfers",
            from_account_id=source["id"],
            to_account_id=target["id"],
            amount="1",
            occurred_on="2026-01-15",
        )
        assert error_fields(transfer) == [field]

    # Existing entries can still be corrected, even when the app sends the account again.
    fix = asha.patch(f"/transactions/{entry['id']}", amount="20", account_id=old["id"])
    assert fix.status_code == 200
    assert asha.balance(old) == "80.00"

    assert asha.patch(f"/accounts/{old['id']}", is_active=True).status_code == 200
    asha.entry(old, "5")


def test_only_unused_accounts_can_be_deleted(asha):
    spent, sender, receiver, unused = (asha.account(name=n) for n in ("a", "b", "c", "d"))
    asha.entry(spent, "1")
    asha.transfer(sender, receiver, "1")
    for account in (spent, sender, receiver):
        response = asha.delete(f"/accounts/{account['id']}")
        assert response.status_code == 409
        assert response.json()["error"]["code"] == "account_in_use"
    assert asha.delete(f"/accounts/{unused['id']}").status_code == 204
    assert asha.get(f"/accounts/{unused['id']}").status_code == 404


@pytest.mark.parametrize("type_", ["SAVINGS", "CURRENT"])
def test_bank_accounts_need_a_bank_name(asha, type_):
    assert error_fields(asha.post("/accounts", name="x", type=type_)) == ["bank_name"]
    assert error_fields(asha.post("/accounts", name="x", type=type_, bank_name=" ")) == [
        "bank_name"
    ]
    cash = asha.account()
    path = f"/accounts/{cash['id']}"
    assert error_fields(asha.patch(path, type=type_)) == ["bank_name"]
    assert asha.patch(path, type=type_, bank_name="SBI").status_code == 200
    assert error_fields(asha.patch(path, bank_name=None)) == ["bank_name"]


@pytest.mark.parametrize(
    ("change", "field"),
    [
        ({"name": "  "}, "name"),
        ({"type": "CREDIT_CARD"}, "type"),
        ({"opening_balance": "1.234"}, "opening_balance"),
        ({"opening_balance": "NaN"}, "opening_balance"),
        ({"opening_balance": 0.1}, "opening_balance"),
        ({"opening_balance": "1000000000000"}, "opening_balance"),
        ({"currency": "USD"}, "currency"),
    ],
)
def test_account_validation(asha, change, field):
    data = {"name": "Cash", "type": "CASH"} | change
    assert error_fields(asha.post("/accounts", **data)) == [field]


@pytest.mark.parametrize("field", ["name", "type", "opening_balance", "is_active"])
def test_required_account_fields_cannot_be_cleared(asha, field):
    account = asha.account()
    assert error_fields(asha.patch(f"/accounts/{account['id']}", **{field: None})) == [field]
