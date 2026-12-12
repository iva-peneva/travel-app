"""Create database tables.

Runs automatically at startup when RUN_MIGRATIONS=true (the default).
Can also be run on its own, e.g. as a Kubernetes Job or initContainer:

    python -m app.migrate
"""
import logging

from app import models  # noqa: F401  (registers the tables)
from app.db import Base, engine, wait_for_db

log = logging.getLogger(__name__)


def run_migrations() -> None:
    Base.metadata.create_all(engine)
    log.info("Database schema is up to date")


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    wait_for_db()
    run_migrations()
