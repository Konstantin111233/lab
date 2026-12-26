import json
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI

from backend.api.errors import register_handlers
from backend.api.router import router
from backend.config import DATABASE_URL
from backend.models.study import Base
from backend.repository.database import build_engine


def create_app(database_url: str = DATABASE_URL) -> FastAPI:
    @asynccontextmanager
    async def lifespan(application: FastAPI) -> AsyncIterator[None]:
        engine = build_engine(database_url)
        try:
            Base.metadata.create_all(engine)
            application.state.engine = engine
            yield
        finally:
            engine.dispose()

    application = FastAPI(title="StudyFlow", lifespan=lifespan)
    application.include_router(router, prefix="/api")

    register_handlers(application)

    def openapi() -> dict[str, Any]:
        if application.openapi_schema is None:
            contract = Path(__file__).resolve().parents[1] / "docs" / "openapi.json"
            if not contract.is_file():
                raise RuntimeError("Не найден контракт docs/openapi.json")
            application.openapi_schema = json.loads(contract.read_text(encoding="utf-8"))
        return application.openapi_schema

    application.openapi = openapi
    return application


app = create_app()
