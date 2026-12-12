# Travel Tracker

A small web app to record the countries and cities you've visited, and when.

- **Map view:** a world map where visited countries are coloured by continent and cities show as pins. Click a country to add a visit.
- **Calendar view:** month and year views showing each trip as a bar. Click a day, or drag across several days, to add a visit.
- **Stats:** countries, cities and continents visited, and the percentage of the world.

The app is built to be deployed on Kubernetes. The deployment is in progress: see [Kubernetes deployment](#kubernetes-deployment-in-progress) and the manifests in [`k8s/`](k8s/).
---

## Architecture

```
            Browser
               │  http://<host>/
               ▼
   ┌───────────────────────┐
   │  frontend  (nginx)    │  port 8080   serves the website
   │  React + map/calendar │              and forwards /api/* to the backend
   └──────────┬────────────┘
              │  /api/*
              ▼
   ┌───────────────────────┐
   │  backend  (FastAPI)   │  port 8000   REST API, health checks, metrics
   └──────────┬────────────┘
              │  SQL
              ▼
   ┌───────────────────────┐
   │  db  (PostgreSQL 16)  │  port 5432   stores the visits
   └───────────────────────┘
```

| Part | Technology | Folder |
|---|---|---|
| Frontend | React 18, Vite, react-simple-maps, FullCalendar, served by nginx | `frontend/` |
| Backend | Python 3.12, FastAPI, SQLAlchemy | `backend/` |
| Database | PostgreSQL 16 | (official image) |

Country shapes (Natural Earth via `world-atlas`) and the city list (GeoNames cities with 15,000+ inhabitants, via `geonamescache`) are bundled with the app. It needs no internet access or API keys at runtime.

---

## Run it on your computer

You need **Docker Desktop**: https://www.docker.com/products/docker-desktop/

```bash
git clone https://github.com/iva-peneva/travel-app.git
cd travel-app
docker compose up --build
```

Then open:
- App: http://localhost:8080
- API docs (interactive): http://localhost:8000/api/docs

Stop it with `Ctrl+C`. Your data is kept in a Docker volume. To delete everything, including the data, run `docker compose down -v`.

## Kubernetes deployment (in progress)

Running on a self-built 3-node kubeadm cluster (1 control plane, 2 workers) on Multipass VMs.

### Done
- [x] Backend and frontend images built and published to GHCR
- [x] Dynamic storage with local-path-provisioner (default StorageClass)
- [x] PostgreSQL as a StatefulSet with a PersistentVolumeClaim, password from a Secret
- [x] ClusterIP Service for the database
- [x] Backend ConfigMap
- [x] Database migration as a one-off Job (`enableServiceLinks: false` to avoid a `DB_PORT` clash with the `db` Service's injected env vars)

### Next
- [ ] Backend Deployment and Service
- [ ] Frontend Deployment and Service
- [ ] ingress-nginx and an Ingress
- [ ] Test: data survives pod restarts, scale the backend to 3 replicas

### Roadmap
- [ ] Hardening: probes, resource limits, non-root securityContext
- [ ] Helm chart (or Kustomize) with per-environment values
- [ ] CI with GitHub Actions: tests, multi-arch image builds, Trivy scan, push to GHCR
- [ ] GitOps with Argo CD, app and config in separate repos
- [ ] Monitoring with Prometheus and Grafana
- [ ] Cloud: AKS and managed PostgreSQL on Azure, provisioned with Terraform

### Creating the database Secret
The Secret isn't committed. Create it before applying the manifests:

```bash
kubectl create secret generic postgres-secret -n travel --from-file=DB_PASSWORD=<path-to-password-file>
```
---

## Configuration (environment variables)

### Backend

| Variable | Default | Purpose |
|---|---|---|
| `DB_HOST` | `localhost` | PostgreSQL host (in Kubernetes: the DB Service name) |
| `DB_PORT` | `5432` | PostgreSQL port |
| `DB_NAME` | `travel` | Database name |
| `DB_USER` | `travel` | Database user |
| `DB_PASSWORD` | `travel` | Database password, **put this in a Secret** |
| `DATABASE_URL` | – | Full SQLAlchemy URL; overrides all `DB_*` variables if set |
| `APP_VERSION` | `dev` | Shown in the page footer and at `/api/info` (handy for watching rolling updates) |
| `LOG_LEVEL` | `INFO` | `DEBUG`, `INFO`, `WARNING`, `ERROR` |
| `RUN_MIGRATIONS` | `true` | Create database tables at startup. Set it to `false` if you run `python -m app.migrate` as a Job/initContainer instead |
| `DB_CONNECT_RETRIES` | `30` | How many times to try reaching the DB at startup before exiting |
| `DB_CONNECT_DELAY_SECONDS` | `2` | Wait between those tries |
| `CORS_ORIGINS` | – | Comma-separated origins, only needed if the frontend is served from a different domain |
| `PORT` | `8000` | Port the API listens on |

### Frontend

| Variable | Default | Purpose |
|---|---|---|
| `BACKEND_URL` | `http://backend:8000` | Where nginx forwards `/api/*`. In Kubernetes this is the backend Service, e.g. `http://travel-backend:8000` |

---

## Facts you'll need for the Kubernetes deployment

| | Frontend | Backend |
|---|---|---|
| Image built from | `frontend/Dockerfile` | `backend/Dockerfile` |
| Container port | `8080` | `8000` |
| Runs as user | UID `101` (non-root) | UID `10001` (non-root) |
| Liveness probe | `GET /healthz` | `GET /healthz` |
| Readiness probe | `GET /healthz` | `GET /readyz` (returns 503 while the DB is unreachable) |
| Metrics (Prometheus) | – | `GET /metrics` |
| Stateless? | Yes | Yes, so you can run several replicas |
| Logs | nginx access log on stdout | JSON lines on stdout |
| Graceful shutdown | Yes (nginx) | Yes (uvicorn handles SIGTERM) |

Things to know:
- **Only PostgreSQL holds state.** Give it a PersistentVolume, or use a managed database such as Amazon RDS.
- **Routing:** the frontend's nginx forwards `/api/*` to the backend, so an Ingress only needs to send `/` to the frontend Service. If you prefer, the Ingress can send `/api` straight to the backend instead. Both work.
- **Startup order:** if the backend starts before the database, it keeps retrying (`DB_CONNECT_RETRIES`) and then exits with an error. Kubernetes restarts it, so you don't need to manage the startup order yourself.
- **Database tables:** by default the backend creates them at startup. With several replicas this is still safe (`CREATE TABLE IF NOT EXISTS`), but running `python -m app.migrate` as a Job or initContainer with `RUN_MIGRATIONS=false` is cleaner.
- **`readOnlyRootFilesystem: true`:** the frontend needs writable `emptyDir` volumes at `/tmp` and `/etc/nginx/conf.d`, because nginx writes its config from the template at startup. The backend needs one at `/tmp`.
- **Business metrics:** besides the HTTP metrics (request counts and latency per endpoint), the backend exports `travel_visits_created_total` and `travel_visits_deleted_total`, which are good for a Grafana dashboard.
- **Load-balancing demo:** the footer shows which backend pod answered (`served by <pod name>`). Reload the page with several replicas running to see it change.

---

## API

| Method | Path | What it does |
|---|---|---|
| GET | `/api/visits` | List all visits (newest first) |
| POST | `/api/visits` | Create a visit |
| GET | `/api/visits/{id}` | Get one visit |
| PUT | `/api/visits/{id}` | Update a visit |
| DELETE | `/api/visits/{id}` | Delete a visit |
| GET | `/api/cities?country=FR&q=par` | Search cities in a country |
| GET | `/api/info` | App version and pod name |
| GET | `/healthz` · `/readyz` · `/metrics` | Health checks and metrics |

Example visit:

```json
{
  "country_code": "PT",
  "city": "Lisbon",
  "latitude": 38.72,
  "longitude": -9.13,
  "start_date": "2025-05-03",
  "end_date": "2025-05-08",
  "notes": "Pastéis de nata"
}
```

`city`, the coordinates, `end_date` (defaults to `start_date`) and `notes` are optional.

---

## Automated tests (for your CI pipeline)

The backend tests use a temporary SQLite database, so they don't need PostgreSQL:

```bash
cd backend
pip install -r requirements-dev.txt
pytest
```

The frontend has no unit tests. In CI, `npm ci && npm run build` checks that it compiles. Commit `frontend/package-lock.json` after the first `npm install`, so builds are reproducible.

---

## Project structure

```
TravelApp/
├── docker-compose.yml        # run everything locally
├── .env.example              # optional overrides for docker compose
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt      # pinned Python dependencies
│   ├── requirements-dev.txt  # + test tools
│   ├── log_config.json       # JSON logging
│   ├── app/
│   │   ├── main.py           # API routes, health checks, metrics, startup
│   │   ├── config.py         # environment variables
│   │   ├── db.py             # database connection + retry
│   │   ├── models.py         # the "visits" table
│   │   ├── schemas.py        # request/response validation
│   │   ├── cities.py         # city search
│   │   ├── migrate.py        # creates tables (also runnable on its own)
│   │   └── logging_config.py
│   └── tests/
└── frontend/
    ├── Dockerfile            # build with Node, serve with nginx
    ├── nginx/default.conf.template
    ├── package.json
    └── src/
        ├── App.jsx           # layout, tabs, data loading
        ├── api.js            # calls to the backend
        ├── countries.js      # country names, continents, colours
        └── components/       # MapView, CalendarView, VisitModal, ...
```

---

## Known limitations / ideas for later

- **Single user, no login.** Anyone who can open the site can edit it. Put it behind auth at the Ingress (e.g. basic auth or oauth2-proxy) if it's public.
- **Schema changes:** tables are created with SQLAlchemy `create_all`, which doesn't alter existing tables. If the data model changes later, add Alembic migrations.
- **Tiny countries** (e.g. Monaco, Vatican) are too small to show on the map. You can still add them from the country list, and they appear as pins if you choose a city.
