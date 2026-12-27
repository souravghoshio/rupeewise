import uuid
from datetime import datetime
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, Field

from app.schemas.common import required_text

LowercaseEmail = Annotated[EmailStr, AfterValidator(str.lower)]


class RegisterRequest(BaseModel):
    full_name: required_text(100)
    email: LowercaseEmail
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: LowercaseEmail
    password: str = Field(min_length=1, max_length=128)


class ProfileUpdate(BaseModel):
    full_name: required_text(100)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    full_name: str
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    expires_in: int = Field(description="Token lifetime in seconds")
    user: UserResponse
