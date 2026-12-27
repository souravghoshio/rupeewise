from typing import Annotated

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import UnauthorizedError
from app.core.security import read_access_token
from app.db.session import get_db
from app.models import User
from app.repositories.user_repository import UserRepository
from app.services.bill_reader import BillReader
from app.services.gemini_bill_reader import GeminiBillReader

DbSession = Annotated[Session, Depends(get_db)]

_bearer = HTTPBearer(auto_error=False)


def get_current_user(
    db: DbSession,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
) -> User:
    user_id = read_access_token(credentials.credentials) if credentials else None
    user = UserRepository(db).get(user_id) if user_id else None
    if user is None or not user.is_active:
        raise UnauthorizedError("not_authenticated", "Please log in to continue.")
    return user


def get_bill_reader() -> BillReader | None:
    """The one place that picks the provider. None means the scanner is not set up."""
    settings = get_settings()
    api_key = settings.gemini_api_key.get_secret_value().strip()
    return GeminiBillReader(api_key, settings.gemini_models) if api_key else None


def get_client_ip(request: Request) -> str:
    """The address that connected. X-Forwarded-For is ignored because callers can fake it."""
    return request.client.host if request.client else "unknown"


BillReaderDep = Annotated[BillReader | None, Depends(get_bill_reader)]
ClientIp = Annotated[str, Depends(get_client_ip)]
CurrentUser = Annotated[User, Depends(get_current_user)]
