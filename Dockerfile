# syntax=docker/dockerfile:1

# ---- build: install, test-free production build ----
FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV HUSKY=0 CI=true

COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund

COPY . .

# VITE_ variables are built into the JavaScript bundle. They are public: never pass a secret.
ARG VITE_API_URL
ARG VITE_APP_NAME="Meda Garage"
ARG VITE_APP_ENV=production
ENV VITE_API_URL=${VITE_API_URL} VITE_APP_NAME=${VITE_APP_NAME} VITE_APP_ENV=${VITE_APP_ENV}

RUN test -n "$VITE_API_URL" || (echo "Build arg VITE_API_URL is required" && exit 1)
RUN npm run build

# Allow the API origin in the Content-Security-Policy connect-src.
RUN API_ORIGIN="$(node -e 'process.stdout.write(new URL(process.env.VITE_API_URL).origin)')" \
 && mkdir -p /out \
 && sed "s#__API_ORIGIN__#${API_ORIGIN}#g" nginx/security-headers.conf > /out/security-headers.conf

# ---- runtime: static files on unprivileged nginx (port 8080, non-root) ----
FROM nginxinc/nginx-unprivileged:1.31-alpine AS runtime

COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /out/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html

USER nginx
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
