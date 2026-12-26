from fastapi import APIRouter

router = APIRouter()


@router.get("/health")
def health_check() -> dict[str, str]:
    """Проверяет, что API отвечает."""
    return {"status": "ok"}
