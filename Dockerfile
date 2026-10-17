FROM node:24-bookworm-slim AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

RUN apt-get update -y && apt-get install -y openssl git && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm@12.11.2

WORKDIR /app

# 1. Instalar dependencias permitiendo scripts y dependencias exóticas de forma global
FROM base AS dependencies
COPY package.json pnpm-lock.yaml .npmrc* ./
RUN rm -f pnpm-workspace.yaml

# Indicamos a pnpm que permita compilar todas las dependencias y subdependencias necesarias sin restricciones
RUN pnpm install --config.block-exotic-subdeps=false --unsafe-perm=true --config.ignore-scripts=false

# 2. Compilar aplicación Nuxt 4 y cliente Prisma
FROM base AS build
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
RUN rm -f pnpm-workspace.yaml
ENV NODE_ENV=production

RUN npx prisma generate
RUN pnpm run build

# 3. Contenedor final de producción
FROM node:24-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0

RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

COPY --from=build /app/.output ./.output

EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]