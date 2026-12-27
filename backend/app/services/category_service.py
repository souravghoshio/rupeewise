import uuid
from collections.abc import Sequence

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import ConflictError, InvalidFieldError, NotFoundError
from app.models import Category
from app.models.enums import TransactionType
from app.repositories.category_repository import CategoryRepository
from app.schemas.category import CategoryCreate, CategoryUpdate

_NAME_INDEXES = {"uq_categories_top_level_name", "uq_categories_subcategory_name"}


class CategoryService:
    def __init__(self, db: Session, user_id: uuid.UUID) -> None:
        self.db = db
        self.user_id = user_id
        self.categories = CategoryRepository(db)

    def list(self, type_: TransactionType | None) -> Sequence[Category]:
        return self.categories.list(self.user_id, type_)

    def get(self, category_id: uuid.UUID) -> Category:
        category = self.categories.get(self.user_id, category_id)
        if category is None:
            raise NotFoundError("Category")
        return category

    def create(self, data: CategoryCreate) -> Category:
        if data.parent_id:
            parent = self.get(data.parent_id)
            if parent.parent_id:
                raise InvalidFieldError("parent_id", "A subcategory cannot have subcategories")
            if parent.type != data.type:
                raise InvalidFieldError("type", "Must match the parent category's type")
        category = Category(user_id=self.user_id, **data.model_dump())
        self._save(category)
        return category

    def update(self, category_id: uuid.UUID, data: CategoryUpdate) -> Category:
        category = self.get(category_id)
        category.name = data.name
        self._save(category)
        return category

    def delete(self, category_id: uuid.UUID) -> None:
        category = self.get(category_id)
        if self.categories.has_subcategories(self.user_id, category_id):
            raise ConflictError("category_has_subcategories", "Delete its subcategories first.")
        if self.categories.is_used(self.user_id, category_id):
            raise ConflictError(
                "category_in_use", "This category is used by transactions, so it cannot be deleted."
            )
        self.categories.delete(category)
        self.db.commit()

    def _save(self, category: Category) -> None:
        try:
            self.categories.add(category)
        except IntegrityError as exc:
            self.db.rollback()
            if exc.orig.diag.constraint_name in _NAME_INDEXES:
                raise ConflictError(
                    "category_exists", "You already have a category with this name here."
                ) from exc
            raise
        self.db.commit()
