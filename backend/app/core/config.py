"""Server-side configuration for AEGIX backend."""

from functools import lru_cache
from typing import List
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "AEGIX Threat Intelligence API"
    app_version: str = "1.0.0"
    aegix_env: str = Field(default="development", alias="AEGIX_ENV")
    aegix_enable_demo_seed: bool = Field(default=True, alias="AEGIX_ENABLE_DEMO_SEED")
    aegix_cors_origins: str = Field(
        default="http://localhost:3000,http://127.0.0.1:3000",
        alias="AEGIX_CORS_ORIGINS",
    )
    aegix_cors_origin_regex: str = Field(default="", alias="AEGIX_CORS_ORIGIN_REGEX")
    aegix_max_apk_size_mb: int = Field(default=25, alias="AEGIX_MAX_APK_SIZE_MB")
    aegix_rate_limit_per_min: int = Field(default=60, alias="AEGIX_RATE_LIMIT_PER_MIN")

    database_url: str = Field(default="sqlite:///./aegix.db", alias="DATABASE_URL")

    hindsight_base_url: str = Field(default="", alias="HINDSIGHT_BASE_URL")
    hindsight_api_url_legacy: str = Field(default="", alias="HINDSIGHT_API_URL")
    hindsight_api_key: str = Field(default="", alias="HINDSIGHT_API_KEY")
    hindsight_bank_id: str = Field(
        default="aegix-threat-intelligence", alias="HINDSIGHT_BANK_ID"
    )

    groq_api_key: str = Field(default="", alias="GROQ_API_KEY")
    groq_model: str = Field(default="llama-3.3-70b-versatile", alias="GROQ_MODEL")

    @property
    def effective_hindsight_url(self) -> str:
        url = (self.hindsight_base_url or self.hindsight_api_url_legacy).strip()
        return url.rstrip("/")

    @property
    def hindsight_configured(self) -> bool:
        return bool(self.effective_hindsight_url)

    @property
    def groq_configured(self) -> bool:
        return bool(self.groq_api_key.strip())

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.aegix_cors_origins.split(",") if o.strip()]


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
