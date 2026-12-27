import uuid

from pydantic import BaseModel, ConfigDict

from app.models.enums import TransactionType
from app.schemas.common import required_text


class CategoryCreate(BaseModel):
    name: required_text(60)
    type: TransactionType
    parent_id: uuid.UUID | None = None


class CategoryUpdate(BaseModel):
    name: required_text(60)


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    parent_id: uuid.UUID | None
    type: TransactionType
    name: str
