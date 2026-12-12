"""All settings come from environment variables (ConfigMap / Secret friendly)."""
import os
from functools import lru_cache

from sqlalchemy.engine import URL, make_url


def _bool(name: str, default: str) -> bool:
    return os.getenv(name, default).strip().lower() in ("1", "true", "yes", "on")


class Settings:
    def __init__(self) -> None:
        self.app_version = os.getenv("APP_VERSION", "dev")
        self.log_level = os.getenv("LOG_LEVEL", "INFO").upper()
        self.run_migrations = _bool("RUN_MIGRATIONS", "true")
        self.db_connect_retries = int(os.getenv("DB_CONNECT_RETRIES", "30"))
        self.db_connect_delay = float(os.getenv("DB_CONNECT_DELAY_SECONDS", "2"))
        self.cors_origins = [
            o.strip() for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()
        ]

        # DATABASE_URL wins if set; otherwise build it from separate DB_* variables
        # (handy for Kubernetes: put DB_PASSWORD in a Secret, the rest in a ConfigMap).
        database_url = os.getenv("DATABASE_URL")
        if database_url:
            self.database_url = make_url(database_url)
        else:
            self.database_url = URL.create(
                drivername="postgresql+psycopg",
                username=os.getenv("DB_USER", "travel"),
                password=os.getenv("DB_PASSWORD", "travel"),
                host=os.getenv("DB_HOST", "localhost"),
                port=int(os.getenv("DB_PORT", "5432")),
                database=os.getenv("DB_NAME", "travel"),
            )

    @property
    def database_url_safe(self) -> str:
        """Database URL with the password hidden, safe for logs."""
        return self.database_url.render_as_string(hide_password=True)


@lru_cache
def get_settings() -> Settings:
    return Settings()
