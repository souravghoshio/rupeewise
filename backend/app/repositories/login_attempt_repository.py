from datetime import datetime

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.models import LoginAttempt


class LoginAttemptRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def lock_email(self, email: str) -> None:
        """Make other logins for this email wait until the current transaction ends."""
        self.db.execute(select(func.pg_advisory_xact_lock(func.hashtextextended(email, 0))))

    def delete_before(self, moment: datetime) -> None:
        self.db.execute(delete(LoginAttempt).where(LoginAttempt.created_at < moment))

    def count(self, email: str, client_ip: str) -> tuple[int, int]:
        """Return the attempts for this email from this address, and from every address."""
        from_here = func.count().filter(LoginAttempt.client_ip == client_ip)
        row = self.db.execute(
            select(from_here, func.count()).where(LoginAttempt.email == email)
        ).one()
        return row[0], row[1]

    def add(self, email: str, client_ip: str) -> None:
        self.db.add(LoginAttempt(email=email, client_ip=client_ip))
        self.db.flush()

    def clear(self, email: str, client_ip: str) -> None:
        self.db.execute(
            delete(LoginAttempt).where(
                LoginAttempt.email == email, LoginAttempt.client_ip == client_ip
            )
        )
