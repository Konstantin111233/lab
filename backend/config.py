from typing import Literal, Self

from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_env: Literal["development", "production"] = "development"
    secret_key: SecretStr | None = None
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"] = "INFO"
    database_url: str = "sqlite:///./studyflow.db"
    api_prefix: str = Field(default="/api", pattern=r"^/[a-zA-Z0-9_-]+(?:/[a-zA-Z0-9_-]+)*$")
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    @model_validator(mode="after")
    def require_production_secret(self) -> Self:
        value = self.secret_key.get_secret_value().strip() if self.secret_key else ""
        if self.app_env == "production" and value in {"", "change-me", "change-me-in-production"}:
            raise ValueError("SECRET_KEY обязателен в production и не может быть заглушкой")
        return self
