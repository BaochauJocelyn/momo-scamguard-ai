from pathlib import Path

from dotenv import load_dotenv
from pydantic_settings import BaseSettings, SettingsConfigDict

ENV_PATH = Path(__file__).resolve().parents[2] / ".env"

# .env ghi đè mọi biến môi trường đã có (Windows, terminal của VS Code)
load_dotenv(ENV_PATH, override=True)


class Settings(BaseSettings):
    APP_NAME: str = "MoMo ScamGuard AI"
    APP_VERSION: str = "1.0.0"
    API_PREFIX: str = "/api/v1"

    # Qwen API configuration
    QWEN_API_URL: str = ""
    QWEN_API_KEY: str = ""
    QWEN_TIMEOUT_SECONDS: int = 180

    model_config = SettingsConfigDict(
        env_file=str(ENV_PATH),
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()