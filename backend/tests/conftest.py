import os
import tempfile

import pytest

# Use a throwaway SQLite database for tests - no PostgreSQL needed.
_tmpdir = tempfile.mkdtemp()
os.environ["DATABASE_URL"] = f"sqlite:///{os.path.join(_tmpdir, 'test.db')}"
os.environ["DB_CONNECT_RETRIES"] = "1"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:  # "with" runs the startup code (migrations etc.)
        yield c
