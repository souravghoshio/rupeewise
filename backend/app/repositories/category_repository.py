from sqlalchemy.orm import Session

from app.models import Category


class CategoryRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def add_all(self, categories: list[Category]) -> None:
        self.db.add_all(categories)
        self.db.flush()
