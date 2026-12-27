import uuid

from fastapi import APIRouter, status

from app.api.deps import CurrentUser, DbSession
from app.schemas.account import AccountCreate, AccountResponse, AccountUpdate
from app.services.account_service import AccountService

router = APIRouter(prefix="/accounts", tags=["accounts"])


@router.get("", response_model=list[AccountResponse])
def list_accounts(db: DbSession, user: CurrentUser, is_active: bool | None = None):
    return AccountService(db, user.id).list(is_active)


@router.post("", response_model=AccountResponse, status_code=status.HTTP_201_CREATED)
def create_account(data: AccountCreate, db: DbSession, user: CurrentUser):
    return AccountService(db, user.id).create(data)


@router.get("/{account_id}", response_model=AccountResponse)
def get_account(account_id: uuid.UUID, db: DbSession, user: CurrentUser):
    return AccountService(db, user.id).get(account_id)


@router.patch("/{account_id}", response_model=AccountResponse)
def update_account(account_id: uuid.UUID, data: AccountUpdate, db: DbSession, user: CurrentUser):
    return AccountService(db, user.id).update(account_id, data)


@router.delete("/{account_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_account(account_id: uuid.UUID, db: DbSession, user: CurrentUser) -> None:
    AccountService(db, user.id).delete(account_id)
