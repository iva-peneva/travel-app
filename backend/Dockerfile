FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PORT=8000

WORKDIR /app

# Run as a fixed non-root user (UID 10001) - works with runAsNonRoot in Kubernetes.
RUN useradd --uid 10001 --no-create-home --shell /usr/sbin/nologin appuser

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY log_config.json .
COPY app ./app

USER 10001
EXPOSE 8000

# exec -> uvicorn becomes PID 1 and receives SIGTERM for a graceful shutdown.
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT} --log-config log_config.json --proxy-headers --forwarded-allow-ips='*'"]
