import pytest


def test_transfer_moves_money_without_being_income_or_expense(asha):
    bank = asha.account(name="Bank", opening_balance="500")
    cash = asha.account(name="Cash")
    transfer = asha.transfer(bank, cash, "150.75", description="ATM")
    assert transfer["from_account_name"] == "Bank"
    assert transfer["to_account_name"] == "Cash"
    assert transfer["amount"] == "150.75"
    assert (asha.balance(bank), asha.balance(cash)) == ("349.25", "150.75")
    assert asha.get("/transactions").json()["total"] == 0


def test_list_is_newest_first_and_filters_by_either_side(asha):
    a, b, c = (asha.account(name=n) for n in "abc")
    asha.transfer(a, b, "1", occurred_on="2026-01-01")
    asha.transfer(b, c, "2", occurred_on="2026-01-03")
    asha.transfer(c, a, "3", occurred_on="2026-01-02")

    def listed(**filters):
        return [t["amount"] for t in asha.get("/transfers", **filters).json()["items"]]

    assert listed() == ["2.00", "3.00", "1.00"]
    assert listed(account_id=a["id"]) == ["3.00", "1.00"]
    assert listed(page_size=2, page=2) == ["1.00"]


@pytest.mark.parametrize("amount", ["0", "-1", "0.001"])
def test_amount_must_be_positive_money(asha, amount):
    a, b = asha.account(name="a"), asha.account(name="b")
    response = asha.post(
        "/transfers",
        from_account_id=a["id"],
        to_account_id=b["id"],
        amount=amount,
        occurred_on="2026-01-01",
    )
    assert response.status_code == 422


def test_accounts_must_differ(asha):
    a = asha.account()
    response = asha.post(
        "/transfers",
        from_account_id=a["id"],
        to_account_id=a["id"],
        amount="1",
        occurred_on="2026-01-01",
    )
    assert response.status_code == 422
    assert response.json()["error"]["fields"][0]["field"] == "to_account_id"
