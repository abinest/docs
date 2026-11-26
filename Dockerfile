# syntax=docker/dockerfile:1

# Not Alpine: Rollup's native parser overflows musl's small default thread stack and fails with
# "Code is nested too deeply" on ordinary VitePress sources.
FROM node:22-slim AS build
RUN apt-get update \
    && apt-get install -y --no-install-recommends git ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && npm install -g pnpm@10.32.1
WORKDIR /src
COPY . .
ARG DOCS_SITE_ROOT=/
# The token is only needed when a release branch is not in the clone; as a secret it never
# lands in an image layer.
RUN --mount=type=secret,id=DOCS_GIT_TOKEN,env=DOCS_GIT_TOKEN \
    DOCS_SITE_ROOT="$DOCS_SITE_ROOT" scripts/build-versions.sh /site

FROM nginx:1.27-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /site /usr/share/nginx/html
