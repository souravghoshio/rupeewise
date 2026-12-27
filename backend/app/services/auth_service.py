import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import (
    ConflictError,
    ForbiddenError,
    TooManyRequestsError,
    UnauthorizedError,
)
from app.core.security import hash_password, verify_password
from app.models import User
from app.repositories.category_repository import CategoryRepository
from app.repositories.login_attempt_repository import LoginAttemptRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import LoginRequest, ProfileUpdate, RegisterRequest
from app.services.default_categories import build_default_categories

LOGIN_WINDOW = timedelta(minutes=15)
MAX_ATTEMPTS_PER_ADDRESS = 5
# Higher, so a stranger guessing from one place cannot lock the owner out.
MAX_ATTEMPTS_PER_EMAIL = 30


class AuthService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.users = UserRepository(db)
        self.attempts = LoginAttemptRepository(db)
        self.categories = CategoryRepository(db)

    def register(self, data: RegisterRequest) -> User:
        """Create the user and their default categories in one database transaction."""
        if not get_settings().allow_registration:
            raise ForbiddenError("registration_closed", "New sign-ups are closed.")
        if self.users.get_by_email(data.email):
            raise self._email_taken()

        user = User(
            id=uuid.uuid4(),
            email=data.email,
            full_name=data.full_name,
            password_hash=hash_password(data.password),
        )
        try:
            self.users.add(user)
        except IntegrityError as exc:  # Two sign-ups with the same email at the same moment.
            self.db.rollback()
            raise self._email_taken() from exc

        parents, children = build_default_categories(user.id)
        self.categories.add_all(parents)
        self.categories.add_all(children)
        self.db.commit()
        return user

    def login(self, data: LoginRequest, client_ip: str) -> User:
        self._record_attempt(data.email, client_ip)
        user = self.users.get_by_email(data.email)
        password_ok = verify_password(data.password, user.password_hash if user else None)
        if user is None or not password_ok or not user.is_active:
            raise UnauthorizedError("invalid_credentials", "Email or password is incorrect.")
        self.attempts.clear(data.email, client_ip)
        self.db.commit()
        return user

    def _record_attempt(self, email: str, client_ip: str) -> None:
        """Count the attempt before checking the password, so parallel guesses are counted too."""
        self.attempts.lock_email(email)
        self.attempts.delete_before(datetime.now(UTC) - LOGIN_WINDOW)
        from_address, from_anywhere = self.attempts.count(email, client_ip)
        if from_address >= MAX_ATTEMPTS_PER_ADDRESS or from_anywhere >= MAX_ATTEMPTS_PER_EMAIL:
            raise TooManyRequestsError(
                "too_many_attempts", "Too many login attempts. Please try again in 15 minutes."
            )
        self.attempts.add(email, client_ip)
        self.db.commit()

    def update_profile(self, user: User, data: ProfileUpdate) -> User:
        user.full_name = data.full_name
        self.db.commit()
        return user

    @staticmethod
    def _email_taken() -> ConflictError:
        return ConflictError("email_taken", "An account with this email already exists.")
