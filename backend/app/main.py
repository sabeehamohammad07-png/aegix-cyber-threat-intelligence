"""FastAPI application entrypoint for AEGIX Threat Intelligence platform."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import app as _pkg_init  # noqa: F401 - ensures DISABLE_SQLALCHEMY_CEXT=1 is set early
from app.api.routes import router
from app.core.config import get_settings
from app.database.db import init_db
from app.database.seed import seed_demo_data_if_empty

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("aegix")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings = get_settings()
    init_db()
    if settings.aegix_enable_demo_seed:
        seed_demo_data_if_empty()
    logger.info("AEGIX API started (env=%s, hindsight_configured=%s)", settings.aegix_env, settings.hindsight_configured)
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    application = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "AEGIX — AI-Driven Cyber Threat Intelligence & Persistent Memory System. "
            "Combines safe static Android APK analysis (Androguard), SSRF-guarded Website/URL inspection, "
            "cross-sample intelligence correlation, and Hindsight persistent memory (retain, recall, reflect)."
        ),
        docs_url="/api/docs",
        redoc_url="/api/redoc",
        openapi_url="/api/openapi.json",
        lifespan=lifespan,
    )

    cors_kwargs = {
        "allow_origins": settings.cors_origins_list,
        "allow_credentials": False,
        "allow_methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"],
    }
    if settings.aegix_cors_origin_regex.strip():
        cors_kwargs["allow_origin_regex"] = settings.aegix_cors_origin_regex.strip()

    application.add_middleware(CORSMiddleware, **cors_kwargs)
    application.include_router(router)
    return application


app = create_app()
