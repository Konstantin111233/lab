import json
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path
from time import monotonic
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import ValidationError

from backend.api.errors import register_handlers
from backend.api.health import router as health_router
from backend.api.observability import configure_observability
from backend.api.router import router
from backend.config import Settings
from backend.models.study import Base
from backend.repository.database import build_engine


def create_app(database_url: str | None = None) -> FastAPI:
    try:
        settings = Settings()
    except ValidationError as exc:
        details = "; ".join(
            item["msg"] if not item["loc"] else str(item["loc"][0]).upper()
            for item in exc.errors(include_input=False, include_context=False)
        )
        raise RuntimeError(f"Ошибка конфигурации StudyFlow: {details}") from None

    @asynccontextmanager
    async def lifespan(application: FastAPI) -> AsyncIterator[None]:
        engine = build_engine(database_url if database_url is not None else settings.database_url)
        try:
            Base.metadata.create_all(engine)
            application.state.engine = engine
            application.state.started_at = monotonic()
            yield
        finally:
            engine.dispose()

    application = FastAPI(title="StudyFlow", version="1.0.0", lifespan=lifespan)
    application.include_router(router, prefix=settings.api_prefix)
    application.include_router(health_router, prefix=settings.api_prefix)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=[
            origin.strip() for origin in settings.cors_origins.split(",") if origin.strip()
        ],
        allow_methods=["GET", "POST", "PATCH", "DELETE"],
        allow_headers=["Content-Type", "X-Request-ID"],
        expose_headers=["X-Total-Count", "X-Request-ID"],
    )

    register_handlers(application)
    configure_observability(application, settings)

    def openapi() -> dict[str, Any]:
        if application.openapi_schema is None:
            contract = Path(__file__).resolve().parents[1] / "docs" / "openapi.json"
            if not contract.is_file():
                raise RuntimeError("Не найден контракт docs/openapi.json")
            schema = json.loads(contract.read_text(encoding="utf-8"))
            schema["paths"] = {
                f"{settings.api_prefix}{path.removeprefix('/api')}": operation
                for path, operation in schema["paths"].items()
            }
            application.openapi_schema = schema
        return application.openapi_schema

    application.openapi = openapi
    return application


app = create_app()
