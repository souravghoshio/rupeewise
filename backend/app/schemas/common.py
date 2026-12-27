from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import Annotated, Any, Generic, TypeVar

from pydantic import AfterValidator, BaseModel, BeforeValidator, Field, StringConstraints

T = TypeVar("T")

# PostgreSQL text cannot hold NUL characters.
_NO_NUL = r"^[^\x00]*$"


def required_text(max_length: int) -> Any:
    return Annotated[
        str,
        StringConstraints(
            strip_whitespace=True, min_length=1, max_length=max_length, pattern=_NO_NUL
        ),
    ]


def optional_text(max_length: int) -> Any:
    """Blank text is saved as NULL."""
    return Annotated[
        Annotated[
            str, StringConstraints(strip_whitespace=True, max_length=max_length, pattern=_NO_NUL)
        ]
        | None,
        AfterValidator(lambda value: value or None),
    ]


def _refuse_float(value: Any) -> Any:
    if isinstance(value, float):
        raise ValueError('Send money as text, such as "10.50"')
    return value


# Matches NUMERIC(14, 2). Responses carry money as text, so no client has to round it.
Money = Annotated[Decimal, BeforeValidator(_refuse_float), Field(max_digits=14, decimal_places=2)]
PositiveMoney = Annotated[Money, Field(gt=0)]


def latest_today() -> date:
    """The server does not know the user's time zone, so it uses the earliest one on Earth."""
    return datetime.now(timezone(timedelta(hours=14))).date()


def _not_in_future(value: date) -> date:
    if value > latest_today():
        raise ValueError("Date cannot be in the future")
    return value


PastOrPresentDate = Annotated[date, AfterValidator(_not_in_future)]


class PatchModel(BaseModel):
    """Only the fields that were sent are changed."""

    def changes(self) -> dict[str, Any]:
        return self.model_dump(exclude_unset=True)


class Page(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int


class PageParams(BaseModel):
    page: int = Field(default=1, ge=1, le=100_000)
    page_size: int = Field(default=20, ge=1, le=100)

    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size
