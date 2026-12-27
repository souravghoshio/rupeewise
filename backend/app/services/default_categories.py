import uuid

from app.models import Category
from app.models.enums import TransactionType

INCOME_CATEGORIES = ["Salary", "Freelance", "Business", "Interest", "Gift", "Other income"]

EXPENSE_CATEGORIES = {
    "Food & Dining": ["Groceries", "Restaurants", "Snacks", "Food delivery"],
    "Transportation": ["Bus", "Auto", "Cab", "Fuel", "Train"],
    "Shopping": ["Clothes", "Electronics", "Accessories"],
    "Housing & Bills": ["Rent", "Electricity", "Internet", "Mobile"],
    "Health": ["Medicines", "Doctor", "Fitness"],
    "Personal Care": ["Skincare", "Haircare", "Grooming"],
    "Entertainment": ["Movies", "Subscriptions", "Games"],
    "Family": ["Household contribution", "Gifts", "Family purchases"],
    "Education": ["Books", "Courses", "Learning"],
    "Other": ["Miscellaneous"],
}


def build_default_categories(user_id: uuid.UUID) -> tuple[list[Category], list[Category]]:
    """Return (top-level categories, subcategories). Parents must be saved first."""

    def category(name: str, type_: TransactionType, parent_id: uuid.UUID | None = None) -> Category:
        return Category(
            id=uuid.uuid4(), user_id=user_id, parent_id=parent_id, type=type_, name=name
        )

    parents = [category(name, TransactionType.INCOME) for name in INCOME_CATEGORIES]
    children: list[Category] = []
    for name, subcategories in EXPENSE_CATEGORIES.items():
        parent = category(name, TransactionType.EXPENSE)
        parents.append(parent)
        children.extend(category(sub, TransactionType.EXPENSE, parent.id) for sub in subcategories)
    return parents, children
