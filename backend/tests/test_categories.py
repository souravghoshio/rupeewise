def test_defaults_are_listed_by_type_in_alphabetical_order(asha):
    income = asha.get("/categories", type="INCOME").json()
    assert [c["name"] for c in income] == [
        "Business", "Freelance", "Gift", "Interest", "Other income", "Salary",
    ]  # fmt: skip
    assert len(asha.get("/categories").json()) == 48


def test_custom_category_and_subcategory_can_be_used(asha):
    pets = asha.post("/categories", name=" Pets ", type="EXPENSE")
    assert pets.status_code == 201
    assert pets.json()["name"] == "Pets"
    food = asha.post(
        "/categories", name="Pet food", type="EXPENSE", parent_id=pets.json()["id"]
    ).json()
    assert food["parent_id"] == pets.json()["id"]

    entry = asha.entry(asha.account(), "10", "Pet food")
    assert (entry["category_name"], entry["parent_category_name"]) == ("Pet food", "Pets")


def test_only_two_levels_and_one_type_per_family(asha):
    groceries = asha.category_id("Groceries")
    third = asha.post("/categories", name="Fruit", type="EXPENSE", parent_id=groceries)
    assert third.status_code == 422
    assert third.json()["error"]["fields"][0]["field"] == "parent_id"

    shopping = asha.category_id("Shopping")
    mixed = asha.post("/categories", name="Refunds", type="INCOME", parent_id=shopping)
    assert mixed.status_code == 422
    assert mixed.json()["error"]["fields"][0]["field"] == "type"


def test_names_are_unique_within_their_level(asha):
    top = asha.post("/categories", name="shopping", type="EXPENSE")
    assert top.status_code == 409
    assert top.json()["error"]["code"] == "category_exists"

    food, health = asha.category_id("Food & Dining"), asha.category_id("Health")
    same = asha.post("/categories", name="GROCERIES", type="EXPENSE", parent_id=food)
    assert same.status_code == 409
    elsewhere = asha.post("/categories", name="Groceries", type="EXPENSE", parent_id=health)
    assert elsewhere.status_code == 201

    rename = asha.patch(f"/categories/{asha.category_id('Snacks')}", name="Restaurants")
    assert rename.status_code == 409


def test_rename_shows_on_existing_transactions(asha):
    entry = asha.entry(asha.account(), "10", "Snacks")
    renamed = asha.patch(f"/categories/{entry['category_id']}", name="Chai & snacks")
    assert renamed.status_code == 200
    details = asha.get(f"/transactions/{entry['id']}").json()
    assert details["category_name"] == "Chai & snacks"


def test_only_unused_categories_can_be_deleted(asha):
    asha.entry(asha.account(), "10", "Movies")
    for name, code in (("Movies", "category_in_use"), ("Health", "category_has_subcategories")):
        response = asha.delete(f"/categories/{asha.category_id(name)}")
        assert response.status_code == 409
        assert response.json()["error"]["code"] == code

    games = asha.category_id("Games")
    assert asha.delete(f"/categories/{games}").status_code == 204
    assert asha.patch(f"/categories/{games}", name="x").status_code == 404
