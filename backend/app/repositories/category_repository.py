import uuid
from collections.abc import Sequence

from sqlalchemy import exists, func, or_, select
from sqlalchemy.orm import Session

from app.models import Budget, Category, Transaction
from app.models.enums import TransactionType


class CategoryRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, user_id: uuid.UUID, category_id: uuid.UUID) -> Category | None:
        return self.db.scalar(
            select(Category).where(Category.id == category_id, Category.user_id == user_id)
        )

    def list(self, user_id: uuid.UUID, type_: TransactionType | None) -> Sequence[Category]:
        query = (
            select(Category)
            .where(Category.user_id == user_id)
            .order_by(func.lower(Category.name), Category.id)
        )
        if type_ is not None:
            query = query.where(Category.type == type_)
        return self.db.scalars(query).all()

    def has_subcategories(self, user_id: uuid.UUID, category_id: uuid.UUID) -> bool:
        return bool(
            self.db.scalar(
                select(
                    exists().where(Category.user_id == user_id, Category.parent_id == category_id)
                )
            )
        )

    def is_used(self, user_id: uuid.UUID, category_id: uuid.UUID) -> bool:
        transactions = exists().where(
            Transaction.user_id == user_id, Transaction.category_id == category_id
        )
        budgets = exists().where(Budget.user_id == user_id, Budget.category_id == category_id)
        return bool(self.db.scalar(select(or_(transactions, budgets))))

    def add(self, category: Category) -> None:
        self.db.add(category)
        self.db.flush()

    def add_all(self, categories: Sequence[Category]) -> None:
        self.db.add_all(categories)
        self.db.flush()

    def delete(self, category: Category) -> None:
        self.db.delete(category)
        self.db.flush()
