"""Every error leaves the API as {"error": {"code", "message", "fields"}}."""

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError, OperationalError
from starlette.exceptions import HTTPException

logger = logging.getLogger("rupeewise")


class AppError(Exception):
    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
        fields: list[dict[str, str]] | None = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.fields = fields


class ConflictError(AppError):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(409, code, message)


class UnauthorizedError(AppError):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(401, code, message)


class ForbiddenError(AppError):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(403, code, message)


class TooManyRequestsError(AppError):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(429, code, message)


class NotFoundError(AppError):
    """Also used for rows that belong to someone else, so their existence is not revealed."""

    def __init__(self, thing: str) -> None:
        super().__init__(404, "not_found", f"{thing} not found.")


class InvalidFieldError(AppError):
    """A rule that needs the database or several fields, reported like any validation error."""

    def __init__(self, field: str, message: str) -> None:
        super().__init__(
            422, "validation_error", message, fields=[{"field": field, "message": message}]
        )


def _response(
    status_code: int,
    code: str,
    message: str,
    fields: list[dict[str, str]] | None = None,
    headers: dict[str, str] | None = None,
) -> JSONResponse:
    body = {"error": {"code": code, "message": message, "fields": fields or []}}
    return JSONResponse(body, status_code=status_code, headers=headers)


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    def handle_app_error(_: Request, exc: AppError) -> JSONResponse:
        headers = {"WWW-Authenticate": "Bearer"} if exc.status_code == 401 else None
        return _response(exc.status_code, exc.code, exc.message, exc.fields, headers)

    @app.exception_handler(RequestValidationError)
    def handle_validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
        # Pydantic's own errors include the submitted value, which could be a password.
        fields = [
            {"field": ".".join(str(part) for part in error["loc"][1:]), "message": error["msg"]}
            for error in exc.errors()
        ]
        return _response(422, "validation_error", "Some fields are not valid.", fields)

    @app.exception_handler(HTTPException)
    def handle_http_error(_: Request, exc: HTTPException) -> JSONResponse:
        return _response(exc.status_code, "http_error", str(exc.detail), headers=exc.headers)

    @app.exception_handler(IntegrityError)
    def handle_integrity_error(_: Request, __: IntegrityError) -> JSONResponse:
        # The services check first, so this is another request changing the same data meanwhile.
        return _response(
            409, "conflict", "Something changed while this was being saved. Please try again."
        )

    @app.exception_handler(OperationalError)
    def handle_database_down(_: Request, exc: OperationalError) -> JSONResponse:
        # The SQL and its parameters stay out of the log.
        logger.error("Database unavailable: %s", type(exc.orig).__name__)
        return _response(503, "database_unavailable", "The database is not reachable right now.")

    @app.exception_handler(Exception)
    def handle_unexpected(_: Request, __: Exception) -> JSONResponse:
        # The server still logs the traceback; the client only learns that something failed.
        return _response(500, "internal_error", "Something went wrong. Please try again.")
