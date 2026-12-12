import logging
import time

from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.config import get_settings

log = logging.getLogger(__name__)
settings = get_settings()

_connect_args = {}
if settings.database_url.drivername.startswith("sqlite"):
    # Only used for local development and tests.
    _connect_args = {"check_same_thread": False}

engine = create_engine(
    settings.database_url,
    pool_pre_ping=True,  # survive database restarts
    connect_args=_connect_args,
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_db() -> None:
    """Raises if the database is not reachable."""
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))


def wait_for_db() -> None:
    """Retry until the database answers, then return. Raise after too many tries."""
    retries = settings.db_connect_retries
    for attempt in range(1, retries + 1):
        try:
            check_db()
            log.info("Database is reachable at %s", settings.database_url_safe)
            return
        except Exception as exc:  # noqa: BLE001
            log.warning(
                "Database not reachable (attempt %d/%d): %s", attempt, retries, exc
            )
            time.sleep(settings.db_connect_delay)
    raise RuntimeError(f"Database not reachable after {retries} attempts")
