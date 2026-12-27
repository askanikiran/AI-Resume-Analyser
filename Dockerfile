# Both services compile with the same Linux/Node version used in the runner.
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./frontend/
RUN npm --prefix frontend ci --include=dev --no-audit --no-fund
COPY frontend/ ./frontend/
ENV VITE_API_URL=/api
RUN npm --prefix frontend run build

COPY backend/package.json backend/package-lock.json ./backend/
RUN npm --prefix backend ci --include=dev --no-audit --no-fund
COPY backend/ ./backend/
RUN npm --prefix backend run build \
    && npm --prefix backend prune --omit=dev --no-audit --no-fund

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates python3 python3-venv fonts-dejavu-core fontconfig \
    && rm -rf /var/lib/apt/lists/*
COPY backend/requirements.txt /tmp/requirements.txt
RUN python3 -m venv /opt/resumeai-python \
    && /opt/resumeai-python/bin/python -m pip install --no-cache-dir -r /tmp/requirements.txt
COPY --from=build /app/backend/dist ./backend/dist
COPY --from=build /app/backend/node_modules ./backend/node_modules
COPY --from=build /app/backend/package.json ./backend/package.json
COPY backend/scripts/ ./backend/scripts/
COPY --from=build /app/frontend/dist ./frontend/dist
ENV NODE_ENV=production \
    PORT=10000 \
    PYTHON_BIN=/opt/resumeai-python/bin/python \
    PORTFOLIO_MODE=true
USER node
EXPOSE 10000
WORKDIR /app/backend
CMD ["node", "dist/server.js"]
