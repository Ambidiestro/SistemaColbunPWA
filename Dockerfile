FROM node:24-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm@12.11.2
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
# La preparación de Nuxt requiere las fuentes; se ejecuta después de COPY.
RUN pnpm install --frozen-lockfile --ignore-scripts
COPY . .
RUN pnpm rebuild @prisma/engines prisma
RUN pnpm exec nuxt prepare
# generate solo necesita el esquema, no una conexión real ni secretos de producción.
RUN DATABASE_URL=mysql://build:build@localhost:3306/angostura pnpm exec prisma generate
RUN pnpm build && test -s .output/public/manifest.webmanifest && test -s .output/public/icons/pwa-192.png && test -s .output/public/icons/pwa-512.png

FROM build AS migrations
CMD ["pnpm", "exec", "prisma", "migrate", "deploy"]

FROM node:24-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production NITRO_PORT=3000 NITRO_HOST=0.0.0.0
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY --from=build --chown=node:node /app/.output ./.output
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
