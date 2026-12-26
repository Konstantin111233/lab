import json
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from backend.api.router import router
from backend.config import DATABASE_URL
from backend.models.study import Base
from backend.repository.database import build_engine
from backend.services.errors import StudyError


def error(status: int, code: str, detail: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"detail": detail, "code": code})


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

    @application.exception_handler(StudyError)
    async def handle_study_error(_request: Request, exc: StudyError) -> JSONResponse:
        return error(exc.status, exc.code, exc.detail)

    @application.exception_handler(RequestValidationError)
    async def handle_validation(_request: Request, exc: RequestValidationError) -> JSONResponse:
        location = exc.errors()[0]["loc"]
        field = f" ({location[-1]})" if len(location) > 1 else ""
        return error(422, "validation_failed", f"Проверьте данные запроса{field}")

    @application.exception_handler(HTTPException)
    async def handle_http_error(_request: Request, exc: HTTPException) -> JSONResponse:
        details = {
            404: ("not_found", "Маршрут не найден"),
            405: ("method_not_allowed", "Метод недоступен"),
        }
        code, detail = details.get(exc.status_code, ("http_error", "Не удалось выполнить запрос"))
        response = error(exc.status_code, code, detail)
        response.headers.update(exc.headers or {})
        return response

    @application.exception_handler(Exception)
    async def handle_unexpected(_request: Request, _exc: Exception) -> JSONResponse:
        return error(500, "internal_error", "Не удалось выполнить запрос")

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
