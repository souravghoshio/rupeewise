"""One user can never see, use or change another user's data. Their rows look like missing ones."""

import uuid

import pytest


@pytest.fixture
def ravis(ravi) -> dict:
    account = ravi.account(name="Ravi secret", opening_balance="100")
    other = ravi.account(name="Ravi other")
    entry = ravi.entry(account, "10", merchant="Ravi shop")
    ravi.transfer(account, other, "5")
    return {"account": account, "entry": entry, "category": ravi.category_id("Games")}


def test_lists_hold_only_your_own_rows(asha, ravis):
    assert asha.get("/accounts").json() == []
    assert asha.get("/transactions").json()["total"] == 0
    assert asha.get("/transactions", search="Ravi").json()["total"] == 0
    assert asha.get("/transactions", account_id=ravis["account"]["id"]).json()["total"] == 0
    assert asha.get("/transactions", category_id=ravis["entry"]["category_id"]).json()["total"] == 0
    assert asha.get("/transfers").json()["total"] == 0
    assert asha.get("/transfers", account_id=ravis["account"]["id"]).json()["total"] == 0
    assert ravis["category"] not in {c["id"] for c in asha.get("/categories").json()}


def test_another_users_row_looks_missing(asha, ravi, ravis):
    paths = {
        f"/accounts/{ravis['account']['id']}": ("GET", "PATCH", "DELETE"),
        f"/transactions/{ravis['entry']['id']}": ("GET", "PATCH", "DELETE"),
        f"/categories/{ravis['category']}": ("PATCH", "DELETE"),
    }
    for path, methods in paths.items():
        missing_path = path.rsplit("/", 1)[0] + f"/{uuid.uuid4()}"
        for method in methods:
            kwargs = {"json": {"name": "Hacked"}} if method == "PATCH" else {}
            theirs = asha.request(method, path, **kwargs)
            missing = asha.request(method, missing_path, **kwargs)
            assert theirs.status_code == 404, (method, path)
            assert theirs.json() == missing.json()
    # One test is one database transaction, so created_at ties and the order is arbitrary.
    assert {a["name"] for a in ravi.get("/accounts").json()} == {"Ravi secret", "Ravi other"}
    assert ravi.get(f"/transactions/{ravis['entry']['id']}").status_code == 200


def test_new_rows_cannot_point_at_another_users_rows(asha, ravi, ravis):
    mine = asha.account()
    entry = asha.entry(mine, "1")
    data = asha.entry_data(mine, "1")
    theirs = ravis["account"]["id"]
    dated = {"amount": "1", "occurred_on": "2026-01-15"}
    attempts = [
        asha.post("/transactions", **(data | {"account_id": theirs})),
        asha.post("/transactions", **(data | {"category_id": ravis["category"]})),
        asha.patch(f"/transactions/{entry['id']}", account_id=theirs),
        asha.patch(f"/transactions/{entry['id']}", category_id=ravis["category"]),
        asha.post("/transfers", from_account_id=theirs, to_account_id=mine["id"], **dated),
        asha.post("/transfers", from_account_id=mine["id"], to_account_id=theirs, **dated),
        asha.post(
            "/categories", name="x", type="EXPENSE", parent_id=ravi.category_id("Entertainment")
        ),
    ]
    assert [r.status_code for r in attempts] == [404] * len(attempts)
    assert ravi.balance(ravis["account"]) == "85.00"


@pytest.mark.parametrize("path", ["/accounts", "/transactions", "/categories", "/transfers"])
def test_login_is_required(client, path):
    assert client.get(path).status_code == 401
    assert client.post(path, json={}).status_code == 401
    if path != "/transfers":
        row = f"{path}/{uuid.uuid4()}"
        assert client.patch(row, json={}).status_code == 401
        assert client.delete(row).status_code == 401
