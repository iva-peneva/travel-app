# ---- Stage 1: build the static website ----
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
# Uses package-lock.json if present (commit it for reproducible builds).
RUN if [ -f package-lock.json ]; then npm ci; else npm install --no-audit --no-fund; fi
COPY . .
RUN npm run build

# ---- Stage 2: serve it with nginx (runs as non-root, UID 101, port 8080) ----
FROM nginxinc/nginx-unprivileged:1.27-alpine
# The official nginx entrypoint fills ${BACKEND_URL} into this template at startup.
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
ENV BACKEND_URL=http://backend:8000
EXPOSE 8080
