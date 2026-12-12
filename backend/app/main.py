import logging
import socket
from contextlib import asynccontextmanager

from fastapi import APIRouter, Depends, FastAPI, HTTPException, Query, Response, status
from fastapi.middleware.cors import CORSMiddleware
from prometheus_client import Counter
from prometheus_fastapi_instrumentator import Instrumentator
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import cities
from app.config import get_settings
from app.db import check_db, engine, get_db, wait_for_db
from app.migrate import run_migrations
from app.models import Visit
from app.schemas import AppInfo, City, VisitIn, VisitOut

settings = get_settings()
logging.getLogger().setLevel(settings.log_level)
log = logging.getLogger("travel")

# Business metrics, visible at /metrics next to the HTTP metrics.
VISITS_CREATED = Counter("travel_visits_created_total", "Visits created")
VISITS_DELETED = Counter("travel_visits_deleted_total", "Visits deleted")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    log.info("Starting Travel Tracker API version %s", settings.app_version)
    wait_for_db()  # exits with an error if the DB never comes up -> pod restarts
    if settings.run_migrations:
        run_migrations()
    cities.warm_up()
    log.info("Ready to serve requests")
    yield
    log.info("Shutting down")
    engine.dispose()


app = FastAPI(
    title="Travel Tracker API",
    version=settings.app_version,
    lifespan=lifespan,
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
    redoc_url=None,
)

if settings.cors_origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["*"],
        allow_headers=["*"],
    )

Instrumentator(excluded_handlers=["/metrics", "/healthz", "/readyz"]).instrument(
    app
).expose(app, endpoint="/metrics", include_in_schema=False)


# ---------- Health checks (for Kubernetes probes) ----------

@app.get("/healthz", include_in_schema=False)
def healthz():
    """Liveness: the process is up and answering."""
    return {"status": "ok"}


@app.get("/readyz", include_in_schema=False)
def readyz(response: Response):
    """Readiness: we can reach the database, so we can serve real traffic."""
    try:
        check_db()
    except Exception as exc:  # noqa: BLE001
        log.warning("Readiness check failed: %s", exc)
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        return {"status": "unavailable", "database": "unreachable"}
    return {"status": "ok", "database": "ok"}


# ---------- API ----------

api = APIRouter(prefix="/api")


@api.get("/info", response_model=AppInfo)
def info():
    """Version and pod name - useful to watch rolling updates and load balancing."""
    return AppInfo(version=settings.app_version, hostname=socket.gethostname())


@api.get("/visits", response_model=list[VisitOut])
def list_visits(db: Session = Depends(get_db)):
    return db.scalars(select(Visit).order_by(Visit.start_date.desc(), Visit.id.desc())).all()


@api.get("/visits/{visit_id}", response_model=VisitOut)
def get_visit(visit_id: int, db: Session = Depends(get_db)):
    visit = db.get(Visit, visit_id)
    if visit is None:
        raise HTTPException(status_code=404, detail="Visit not found")
    return visit


@api.post("/visits", response_model=VisitOut, status_code=status.HTTP_201_CREATED)
def create_visit(data: VisitIn, db: Session = Depends(get_db)):
    visit = Visit(**data.model_dump())
    db.add(visit)
    db.commit()
    db.refresh(visit)
    VISITS_CREATED.inc()
    log.info("Created visit %s (%s, %s)", visit.id, visit.country_code, visit.city)
    return visit


@api.put("/visits/{visit_id}", response_model=VisitOut)
def update_visit(visit_id: int, data: VisitIn, db: Session = Depends(get_db)):
    visit = db.get(Visit, visit_id)
    if visit is None:
        raise HTTPException(status_code=404, detail="Visit not found")
    for field, value in data.model_dump().items():
        setattr(visit, field, value)
    db.commit()
    db.refresh(visit)
    log.info("Updated visit %s", visit.id)
    return visit


@api.delete("/visits/{visit_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_visit(visit_id: int, db: Session = Depends(get_db)):
    visit = db.get(Visit, visit_id)
    if visit is None:
        raise HTTPException(status_code=404, detail="Visit not found")
    db.delete(visit)
    db.commit()
    VISITS_DELETED.inc()
    log.info("Deleted visit %s", visit_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@api.get("/cities", response_model=list[City])
def search_cities(
    country: str = Query(pattern=r"^[A-Za-z]{2}$", description="ISO alpha-2 code"),
    q: str = Query(default="", max_length=100),
    limit: int = Query(default=10, ge=1, le=50),
):
    return cities.search(country, q, limit)


app.include_router(api)
