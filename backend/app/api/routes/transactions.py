import uuid
from typing import Annotated

from fastapi import APIRouter, Query, status

from app.api.deps import CurrentUser, DbSession
from app.schemas.common import Page
from app.schemas.transaction import (
    TransactionCreate,
    TransactionFilters,
    TransactionResponse,
    TransactionUpdate,
)
from app.services.transaction_service import TransactionService

router = APIRouter(prefix="/transactions", tags=["transactions"])


@router.get("", response_model=Page[TransactionResponse])
def list_transactions(
    filters: Annotated[TransactionFilters, Query()], db: DbSession, user: CurrentUser
):
    items, total = TransactionService(db, user.id).search(filters)
    return {"items": items, "total": total, "page": filters.page, "page_size": filters.page_size}


@router.post("", response_model=TransactionResponse, status_code=status.HTTP_201_CREATED)
def create_transaction(data: TransactionCreate, db: DbSession, user: CurrentUser):
    return TransactionService(db, user.id).create(data)


@router.get("/{transaction_id}", response_model=TransactionResponse)
def get_transaction(transaction_id: uuid.UUID, db: DbSession, user: CurrentUser):
    return TransactionService(db, user.id).get(transaction_id)


@router.patch("/{transaction_id}", response_model=TransactionResponse)
def update_transaction(
    transaction_id: uuid.UUID, data: TransactionUpdate, db: DbSession, user: CurrentUser
):
    return TransactionService(db, user.id).update(transaction_id, data)


@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_transaction(transaction_id: uuid.UUID, db: DbSession, user: CurrentUser) -> None:
    TransactionService(db, user.id).delete(transaction_id)
