from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import (
    accounts,
    analytics,
    auth,
    categories,
    health,
    receipts,
    transactions,
    transfers,
)
from app.core.config import get_settings
from app.core.errors import register_error_handlers


def create_app() -> FastAPI:
    settings = get_settings()
    show_docs = settings.environment != "production"
    app = FastAPI(
        title="RupeeWise API",
        version="0.4.0",
        docs_url="/docs" if show_docs else None,
        redoc_url=None,
        openapi_url="/openapi.json" if show_docs else None,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_methods=["GET", "POST", "PATCH", "DELETE"],
        allow_headers=["Authorization", "Content-Type"],
    )
    register_error_handlers(app)
    for module in (
        health,
        auth,
        accounts,
        categories,
        transactions,
        transfers,
        analytics,
        receipts,
    ):
        app.include_router(module.router)
    return app


app = create_app()
