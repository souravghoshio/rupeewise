import uuid

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import ConflictError, UnauthorizedError
from app.core.security import hash_password, verify_password
from app.models import User
from app.repositories.category_repository import CategoryRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import LoginRequest, ProfileUpdate, RegisterRequest
from app.services.default_categories import build_default_categories


class AuthService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.users = UserRepository(db)
        self.categories = CategoryRepository(db)

    def register(self, data: RegisterRequest) -> User:
        """Create the user and their default categories in one database transaction."""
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

    def login(self, data: LoginRequest) -> User:
        user = self.users.get_by_email(data.email)
        password_ok = verify_password(data.password, user.password_hash if user else None)
        if user is None or not password_ok or not user.is_active:
            raise UnauthorizedError("invalid_credentials", "Email or password is incorrect.")
        return user

    def update_profile(self, user: User, data: ProfileUpdate) -> User:
        user.full_name = data.full_name
        self.db.commit()
        return user

    @staticmethod
    def _email_taken() -> ConflictError:
        return ConflictError("email_taken", "An account with this email already exists.")
