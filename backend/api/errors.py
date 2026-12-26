from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from backend.services.errors import StudyError


def error(status: int, code: str, detail: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"detail": detail, "code": code})


def register_handlers(app: FastAPI) -> None:
    @app.exception_handler(StudyError)
    async def handle_study_error(_request: Request, exc: StudyError) -> JSONResponse:
        return error(exc.status, exc.code, exc.detail)

    @app.exception_handler(RequestValidationError)
    async def handle_validation(_request: Request, exc: RequestValidationError) -> JSONResponse:
        location = exc.errors()[0]["loc"]
        field = f" ({location[-1]})" if len(location) > 1 else ""
        return error(422, "validation_failed", f"Проверьте данные запроса{field}")

    @app.exception_handler(HTTPException)
    async def handle_http_error(_request: Request, exc: HTTPException) -> JSONResponse:
        details = {
            404: ("not_found", "Маршрут не найден"),
            405: ("method_not_allowed", "Метод недоступен"),
        }
        code, detail = details.get(exc.status_code, ("http_error", "Не удалось выполнить запрос"))
        response = error(exc.status_code, code, detail)
        response.headers.update(exc.headers or {})
        return response

    @app.exception_handler(Exception)
    async def handle_unexpected(_request: Request, _exc: Exception) -> JSONResponse:
        return error(500, "internal_error", "Не удалось выполнить запрос")
