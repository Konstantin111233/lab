from fastapi import FastAPI

from backend.api.router import router

app = FastAPI(title="StudyFlow")
app.include_router(router, prefix="/api")
