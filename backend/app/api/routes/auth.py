from fastapi import APIRouter, status

from app.api.deps import ClientIp, CurrentUser, DbSession
from app.core.security import create_access_token
from app.models import User
from app.schemas.auth import (
    AuthResponse,
    LoginRequest,
    ProfileUpdate,
    RegisterRequest,
    UserResponse,
)
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])


def _auth_response(user: User) -> AuthResponse:
    token, expires_in = create_access_token(user.id)
    return AuthResponse(
        access_token=token, expires_in=expires_in, user=UserResponse.model_validate(user)
    )


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(data: RegisterRequest, db: DbSession) -> AuthResponse:
    return _auth_response(AuthService(db).register(data))


@router.post("/login")
def login(data: LoginRequest, db: DbSession, client_ip: ClientIp) -> AuthResponse:
    return _auth_response(AuthService(db).login(data, client_ip))


@router.get("/me")
def me(user: CurrentUser) -> UserResponse:
    return UserResponse.model_validate(user)


@router.patch("/me")
def update_me(data: ProfileUpdate, db: DbSession, user: CurrentUser) -> UserResponse:
    return UserResponse.model_validate(AuthService(db).update_profile(user, data))
