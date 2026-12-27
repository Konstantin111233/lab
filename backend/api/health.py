from datetime import UTC, datetime
from pathlib import Path
from time import monotonic

from fastapi import APIRouter, Request, Response
from sqlalchemy.exc import SQLAlchemyError

from backend.repository.database import check_database

router = APIRouter(tags=["Здоровье приложения"])


@router.get("/health", operation_id="liveness")
def liveness(request: Request) -> dict[str, str | float]:
    return {
        "status": "ok",
        "version": request.app.version,
        "uptime_seconds": round(monotonic() - request.app.state.started_at, 3),
        "timestamp": datetime.now(UTC).isoformat().replace("+00:00", "Z"),
    }


@router.get("/health/ready", operation_id="readiness")
def readiness(request: Request, response: Response) -> dict[str, str]:
    engine = request.app.state.engine
    database = engine.url.database
    try:
        if database and database != ":memory:" and not Path(database).is_file():
            raise FileNotFoundError
        check_database(engine)
    except (OSError, SQLAlchemyError):
        response.status_code = 503
        return {"status": "degraded", "database": "error"}
    return {"status": "ok", "database": "ok"}
