"""Application settings loaded from environment / .env (pydantic-settings)."""
from __future__ import annotations

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # App
    APP_NAME: str = "Academix API"
    VERSION: str = "0.1.0"
    ENVIRONMENT: str = "development"
    LOG_LEVEL: str = "INFO"
    API_V1_PREFIX: str = "/api/v1"

    # Database
    DATABASE_URL: str = "sqlite+aiosqlite:///./academix.db"

    # JWT / Auth
    JWT_SECRET: str = "change-me-in-production-please-use-a-long-random-secret"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # CORS (comma-separated string in env)
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000"

    # Email OTP (future second factor) — NOT yet implemented. When True, the
    # login flow's OTP integration point (see AuthService) will require a
    # verified one-time code. Ships disabled so email/password login is unchanged.
    OTP_ENABLED: bool = False
    OTP_CODE_LENGTH: int = 6
    OTP_EXPIRY_SECONDS: int = 300

    # Seed super admin + demo users (dev)
    SEED_INSTITUTION_NAME: str = "Academix Demo School"
    SEED_SUPERADMIN_EMAIL: str = "chairman@academix.dev"
    SEED_SUPERADMIN_PASSWORD: str = "Academix@123"
    SEED_DEMO_PASSWORD: str = "Academix@123"

    @property
    def cors_origins_list(self) -> list[str]:
        if not self.CORS_ORIGINS:
            return []
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def is_sqlite(self) -> bool:
        return self.DATABASE_URL.startswith("sqlite")


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
