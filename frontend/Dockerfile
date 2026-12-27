# syntax=docker/dockerfile:1
FROM scratch AS dependency-cache
COPY package-lock.json /package-lock.json

FROM node:24.16.0-alpine@sha256:21f403ab171f2dc89bad4dd69d7721bfd15f084ccb46cdd225f31f2bc59b5c9a AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=bind,from=dependency-cache,target=/packages \
    if [ -d /packages/_cacache ]; then \
        mkdir -p /root/.npm && cp -a /packages/_cacache /root/.npm/ && npm ci --offline --no-audit; \
    else \
        npm ci; \
    fi
COPY . .
RUN npm run build

FROM nginx:alpine@sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8 AS runtime
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=builder /app/dist /usr/share/nginx/html
USER nginx
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/
ENTRYPOINT ["nginx", "-g", "daemon off;"]
