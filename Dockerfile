# syntax=docker/dockerfile:1

FROM oven/bun:1.2-alpine AS build

ENV CI=true

WORKDIR /app

COPY package.json bun.lock ./

RUN bun install --frozen-lockfile

COPY ./ ./

RUN bun run build


FROM oven/bun:1.2-distroless AS stage

WORKDIR /app

COPY --from=build /app/build/ ./

ENV PORT=8080

CMD ["index.js"]
