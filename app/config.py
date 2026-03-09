from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import AnyHttpUrl
import secrets

class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "sqlite:///./v1.db"

    # Google OAuth
    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_CLIENT_SECRET: str = ""

    # Session / Security
    SESSION_COOKIE_NAME: str = 'unsend'
    SESSION_SECRET_KEY: str = secrets.token_hex(32)
    SESSION_MAX_AGE_DAYS: int = 30
    SESSION_COOKIE_SECURE: bool = False

    CORS_ORIGINS: list[str] = ["http://localhost:5173"]
    
    # AWS
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    AWS_REGION: str = "us-east-1"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

settings = Settings()
