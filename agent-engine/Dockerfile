# ---------- Stage 1: Builder ----------
FROM ghcr.io/astral-sh/uv:python3.14-bookworm-slim AS builder

ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy

WORKDIR /app

# 1. Copy only lockfiles first so Docker caches the dependency layer
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-install-project --no-dev

# 2. Copy source code and install the project package into .venv
COPY README.md ./
COPY src/ ./src/
RUN uv sync --frozen --no-dev


# ---------- Stage 2: Minimal Runtime ----------
FROM python:3.14-slim-bookworm AS runtime

# Create non-root user for container security
RUN groupadd --gid 1000 appuser && \
    useradd --uid 1000 --gid appuser --shell /bin/bash --create-home appuser

WORKDIR /app

# Copy only the pre-built virtualenv and source code from builder
COPY --from=builder --chown=appuser:appuser /app/.venv /app/.venv
COPY --from=builder --chown=appuser:appuser /app/src /app/src

ENV PATH="/app/.venv/bin:$PATH" \
    PYTHONPATH="/app/src" \
    PYTHONUNBUFFERED=1 \
    PORT=8080

USER appuser
EXPOSE 8080

# Use shell form so $PORT injected by Cloud Run expands dynamically
CMD ["sh", "-c", "uvicorn agent_engine.main:app --host 0.0.0.0 --port ${PORT:-8080} --timeout-graceful-shutdown 15"]
