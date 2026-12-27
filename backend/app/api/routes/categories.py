import uuid

from fastapi import APIRouter, status

from app.api.deps import CurrentUser, DbSession
from app.models.enums import TransactionType
from app.schemas.category import CategoryCreate, CategoryResponse, CategoryUpdate
from app.services.category_service import CategoryService

router = APIRouter(prefix="/categories", tags=["categories"])


@router.get("", response_model=list[CategoryResponse])
def list_categories(db: DbSession, user: CurrentUser, type: TransactionType | None = None):
    return CategoryService(db, user.id).list(type)


@router.post("", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED)
def create_category(data: CategoryCreate, db: DbSession, user: CurrentUser):
    return CategoryService(db, user.id).create(data)


@router.patch("/{category_id}", response_model=CategoryResponse)
def update_category(category_id: uuid.UUID, data: CategoryUpdate, db: DbSession, user: CurrentUser):
    return CategoryService(db, user.id).update(category_id, data)


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(category_id: uuid.UUID, db: DbSession, user: CurrentUser) -> None:
    CategoryService(db, user.id).delete(category_id)
