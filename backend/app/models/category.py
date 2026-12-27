import uuid

from sqlalchemy import (
    CheckConstraint,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    String,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, IdAndTimestamps
from app.models.enums import TransactionType, enum_column


class Category(IdAndTimestamps, Base):
    """Every user owns a copy of the default categories, so all rows have an owner."""

    __tablename__ = "categories"
    __table_args__ = (
        # Target for composite foreign keys: same user and same income/expense type.
        UniqueConstraint("id", "user_id", "type"),
        ForeignKeyConstraint(
            ["parent_id", "user_id", "type"],
            ["categories.id", "categories.user_id", "categories.type"],
        ),
        CheckConstraint("parent_id <> id", name="not_own_parent"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    parent_id: Mapped[uuid.UUID | None]
    type: Mapped[TransactionType] = mapped_column(enum_column(TransactionType, "category_type"))
    name: Mapped[str] = mapped_column(String(60))


Index(
    "uq_categories_top_level_name",
    Category.user_id,
    Category.type,
    func.lower(Category.name),
    unique=True,
    postgresql_where=text("parent_id IS NULL"),
)
Index(
    "uq_categories_subcategory_name",
    Category.parent_id,
    func.lower(Category.name),
    unique=True,
    postgresql_where=text("parent_id IS NOT NULL"),
)
