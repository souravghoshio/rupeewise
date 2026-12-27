from typing import Annotated

from fastapi import APIRouter, Query, status

from app.api.deps import CurrentUser, DbSession
from app.schemas.common import Page
from app.schemas.transfer import TransferCreate, TransferFilters, TransferResponse
from app.services.transfer_service import TransferService

router = APIRouter(prefix="/transfers", tags=["transfers"])


@router.get("", response_model=Page[TransferResponse])
def list_transfers(filters: Annotated[TransferFilters, Query()], db: DbSession, user: CurrentUser):
    items, total = TransferService(db, user.id).search(filters)
    return {"items": items, "total": total, "page": filters.page, "page_size": filters.page_size}


@router.post("", response_model=TransferResponse, status_code=status.HTTP_201_CREATED)
def create_transfer(data: TransferCreate, db: DbSession, user: CurrentUser):
    return TransferService(db, user.id).create(data)
