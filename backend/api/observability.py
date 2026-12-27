import json
import logging
from datetime import UTC, datetime
from time import perf_counter
from typing import Any
from uuid import UUID, uuid4

from fastapi import FastAPI, Request, Response
from starlette.middleware.base import RequestResponseEndpoint

from backend.api.errors import error
from backend.config import Settings

logger = logging.getLogger("studyflow.http")


class RequestFormatter(logging.Formatter):
    def __init__(self, production: bool) -> None:
        super().__init__()
        self.production = production

    def formatException(self, exc_info: Any) -> str:
        # Все кадры без исходных строк, локальных переменных и текста исключения.
        frames = []
        trace = exc_info[2]
        while trace is not None:
            code = trace.tb_frame.f_code
            frames.append(f"{code.co_filename}:{trace.tb_lineno} in {code.co_name}")
            trace = trace.tb_next
        return "\n".join([*frames, exc_info[0].__name__])

    def format(self, record: logging.LogRecord) -> str:
        event = {
            "timestamp": datetime.fromtimestamp(record.created, UTC).isoformat(),
            "level": record.levelname,
            "message": record.getMessage(),
            **getattr(record, "request_data", {}),
        }
        if record.exc_info:
            event["traceback"] = self.formatException(record.exc_info)
        if self.production:
            return json.dumps(event, ensure_ascii=False)
        return " ".join(f"{key}={value}" for key, value in event.items())


def request_id(header: str | None) -> str:
    if header:
        try:
            return str(UUID(header))
        except ValueError:
            pass
    return str(uuid4())


def configure_observability(app: FastAPI, settings: Settings) -> None:
    handler = logging.StreamHandler()
    handler.setFormatter(RequestFormatter(settings.app_env == "production"))
    logger.handlers[:] = [handler]
    logger.setLevel(settings.log_level)
    logger.propagate = False
    # Uvicorn access-log содержит сырой URL и строку запроса.
    logging.getLogger("uvicorn.access").disabled = True

    @app.middleware("http")
    async def observe(request: Request, call_next: RequestResponseEndpoint) -> Response:
        identifier = request_id(request.headers.get("X-Request-ID"))
        start = perf_counter()
        failure = None
        try:
            response = await call_next(request)
        except Exception as exc:  # noqa: BLE001 - внешняя граница HTTP и безопасное логирование.
            failure = (type(exc), exc, exc.__traceback__)
            response = error(500, "internal_error", "Не удалось выполнить запрос")
        response.headers["X-Request-ID"] = identifier
        route = request.scope.get("route")
        path = getattr(route, "path", None)
        prefix = f"{settings.api_prefix}/"
        if path and request.url.path.startswith(prefix) and not path.startswith(prefix):
            path = settings.api_prefix + path
        logger.log(
            logging.ERROR if failure else logging.INFO,
            "HTTP request",
            exc_info=failure,
            extra={
                "request_data": {
                    "method": request.method,
                    "path": path or "<unmatched>",
                    "status": response.status_code,
                    "duration_ms": round((perf_counter() - start) * 1000, 3),
                    "request_id": identifier,
                }
            },
        )
        return response
