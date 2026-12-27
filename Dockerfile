# syntax=docker/dockerfile:1
FROM scratch AS dependency-cache
COPY requirements.txt /requirements.txt

FROM python:3.12-slim@sha256:df5f432ededef71dda688441d1e57f631b2427541ac6cce5cf65da41745d3f76 AS builder
WORKDIR /build
COPY requirements.txt ./
RUN --mount=type=bind,from=dependency-cache,target=/packages \
    if [ -f /packages/requirements.txt ]; then \
        pip install --no-cache-dir --prefix=/install -r requirements.txt; \
    else \
        pip install --no-index --find-links=/packages --prefix=/install -r requirements.txt; \
    fi

FROM python:3.12-slim@sha256:df5f432ededef71dda688441d1e57f631b2427541ac6cce5cf65da41745d3f76 AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 APP_ENV=production DATABASE_URL=sqlite:////data/studyflow.db
WORKDIR /app
COPY --from=builder /install /usr/local
RUN groupadd --system --gid 10001 studyflow \
    && useradd --system --uid 10001 --gid studyflow --no-create-home studyflow \
    && install -d -o studyflow -g studyflow /data
COPY backend ./backend
COPY docs/openapi.json ./docs/openapi.json
USER 10001:10001
EXPOSE 8000
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=3 \
  CMD python -c "import os, urllib.request; urllib.request.urlopen('http://127.0.0.1:8000' + os.getenv('API_PREFIX', '/api') + '/health', timeout=2).close()"
CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000", "--no-access-log"]
