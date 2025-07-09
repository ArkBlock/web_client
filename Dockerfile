# syntax=docker/dockerfile:1

FROM oven/bun:1.2-alpine AS build

ENV CI=true

WORKDIR /app

COPY package.json bun.lock ./

RUN bun install --frozen-lockfile

COPY ./ ./

ARG PUBLIC_APP_BASE
ENV PUBLIC_APP_BASE=$PUBLIC_APP_BASE
ARG PUBLIC_APP_API_BASE
ENV PUBLIC_APP_API_BASE=$PUBLIC_APP_API_BASE

RUN bun run build


FROM oven/bun:1.2-distroless AS stage

WORKDIR /app

COPY --from=build /app/build/ ./

ENV PORT=8080

CMD ["index.js"]
