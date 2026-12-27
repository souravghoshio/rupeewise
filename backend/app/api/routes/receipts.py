import uuid

from fastapi import APIRouter, status

from app.api.deps import BillReaderDep, CurrentUser, DbSession
from app.schemas.receipt import ReceiptConfirm, ReceiptResponse, ReceiptUpload
from app.schemas.transaction import TransactionResponse
from app.services.receipt_service import ReceiptService

router = APIRouter(prefix="/receipts", tags=["receipts"])


@router.post("/upload", response_model=ReceiptResponse, status_code=status.HTTP_201_CREATED)
def upload_receipt(data: ReceiptUpload, db: DbSession, user: CurrentUser, reader: BillReaderDep):
    """Reads the bill before answering. `status` says whether that worked."""
    return ReceiptService(db, user.id).upload(data, reader)


@router.get("/{receipt_id}", response_model=ReceiptResponse)
def get_receipt(receipt_id: uuid.UUID, db: DbSession, user: CurrentUser):
    return ReceiptService(db, user.id).get(receipt_id)


@router.post(
    "/{receipt_id}/confirm",
    response_model=TransactionResponse,
    status_code=status.HTTP_201_CREATED,
)
def confirm_receipt(receipt_id: uuid.UUID, data: ReceiptConfirm, db: DbSession, user: CurrentUser):
    return ReceiptService(db, user.id).confirm(receipt_id, data)
