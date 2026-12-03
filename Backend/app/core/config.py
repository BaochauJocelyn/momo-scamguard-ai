from pathlib import Path

from dotenv import load_dotenv
from pydantic_settings import BaseSettings, SettingsConfigDict

ENV_PATH = Path(__file__).resolve().parents[2] / ".env"
# Do not overwrite Render/Vercel-provided environment variables with local .env values.
load_dotenv(ENV_PATH, override=False)


class Settings(BaseSettings):
    APP_NAME: str = "MoMo ScamGuard AI"
    APP_VERSION: str = "1.1.0"
    API_PREFIX: str = "/api/v1"

    GROQ_API_KEY: str = ""
    GROQ_API_BASE_URL: str = "https://api.groq.com/openai/v1"
    GROQ_VISION_MODEL: str = "qwen/qwen3.8-27b"
    GROQ_TIMEOUT_SECONDS: int = 150
    GROQ_MAX_COMPLETION_TOKENS: int = 4096

    CORS_ORIGINS: str = (
        "http://localhost:3000,http://127.0.0.1:3000,"
        "https://momo-scamguard-a6s06pg7i-top1-vn.vercel.app"
    )

    model_config = SettingsConfigDict(
        env_file=str(ENV_PATH),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip().rstrip("/") for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


settings = Settings()
