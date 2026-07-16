"""Application factory: middleware, routers, exception handlers, lifespan."""
from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import api_router
from app.api.v1.health import router as health_router
from app.core.config import settings
from app.core.logging import configure_logging, get_logger
from app.middleware.audit import AuditMiddleware
from app.middleware.error_handler import register_exception_handlers
from app.middleware.request_id import RequestIdMiddleware

logger = get_logger("academix.app")


@asynccontextmanager
async def lifespan(app: FastAPI):
    configure_logging()
    logger.info("Starting %s v%s (%s)", settings.APP_NAME, settings.VERSION, settings.ENVIRONMENT)
    yield
    logger.info("Shutting down %s", settings.APP_NAME)


def create_app() -> FastAPI:
    configure_logging()
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.VERSION,
        lifespan=lifespan,
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
    )

    # CORS
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["X-Request-ID"],
    )

    # Middleware. Last-added runs first (outermost): request-id must wrap audit.
    app.add_middleware(AuditMiddleware)
    app.add_middleware(RequestIdMiddleware)

    # Exception handlers (standard error envelope)
    register_exception_handlers(app)

    # Routers
    app.include_router(health_router)  # public GET /health at root
    app.include_router(api_router, prefix=settings.API_V1_PREFIX)

    return app


app = create_app()
