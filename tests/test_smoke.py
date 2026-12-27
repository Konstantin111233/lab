from datetime import datetime
from pathlib import Path
from uuid import UUID, uuid4

from fastapi.testclient import TestClient

from backend.main import create_app


def test_health_check() -> None:
    with TestClient(create_app("sqlite:///:memory:")) as client:
        response = client.get("/api/health")

    assert response.status_code == 200
    payload = response.json()
    assert set(payload) == {"status", "version", "uptime_seconds", "timestamp"}
    assert payload["status"] == "ok" and payload["uptime_seconds"] >= 0
    assert datetime.fromisoformat(payload["timestamp"]).utcoffset() is not None
    UUID(response.headers["X-Request-ID"])


def test_readiness_when_database_disappears(tmp_path: Path) -> None:
    file = tmp_path / "health.db"
    app = create_app(f"sqlite:///{file.as_posix()}")
    identifier = str(uuid4())
    with TestClient(app) as client:
        response = client.get("/api/health/ready")
        assert response.status_code == 200 and response.json()["database"] == "ok"
        app.state.engine.dispose()  # Освобождаем открытые дескрипторы для Windows.
        moved = file.rename(tmp_path / "offline.db")
        try:
            response = client.get("/api/health/ready", headers={"X-Request-ID": identifier})
            assert response.status_code == 503
            assert response.json() == {"status": "degraded", "database": "error"}
            assert response.headers["X-Request-ID"] == identifier
            assert client.get("/api/health").status_code == 200
            assert not file.exists()
        finally:
            moved.rename(file)
        assert client.get("/api/health/ready").status_code == 200
