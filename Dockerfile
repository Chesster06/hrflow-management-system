FROM node:22-bookworm-slim AS build

WORKDIR /app

# better-sqlite3 can compile its native module when no matching prebuilt binary exists.
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY backend/package.json backend/package-lock.json ./backend/
COPY frontend/package.json frontend/package-lock.json ./frontend/
RUN npm --prefix backend ci \
  && npm --prefix frontend ci

COPY backend ./backend
COPY frontend ./frontend
RUN npm --prefix frontend run build \
  && npm --prefix backend run build \
  && npm --prefix backend prune --omit=dev

FROM node:22-bookworm-slim AS runtime

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=4000 \
    DATABASE_FILE=/data/hr-management.sqlite

WORKDIR /app
RUN mkdir -p /data /run/tls \
  && chown -R node:node /data /run/tls /app

COPY --from=build --chown=node:node /app/backend/node_modules ./backend/node_modules
COPY --from=build --chown=node:node /app/backend/dist ./backend/dist
COPY --chown=node:node backend/scripts/SeedDatabase.mjs ./backend/scripts/SeedDatabase.mjs
COPY --from=build --chown=node:node /app/frontend/dist ./frontend/dist

USER node
EXPOSE 4000
VOLUME ["/data"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:4000/api/health').then((response) => process.exit(response.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "backend/dist/Server.js"]
