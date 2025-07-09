# syntax=docker/dockerfile:1

FROM oven/bun:1.2-alpine AS build

ENV CI=true

WORKDIR /app

COPY package.json bun.lock ./

RUN bun install --frozen-lockfile

COPY ./ ./

RUN --mount=type=secret,id=PUBLIC_APP_BASE,env=PUBLIC_APP_BASE \
    --mount=type=secret,id=PUBLIC_APP_API_BASE,env=PUBLIC_APP_API_BASE \
    bun run build


FROM oven/bun:1.2-distroless AS stage

WORKDIR /app

COPY --from=build /app/build/ ./

ENV PORT=8080

CMD ["index.js"]
