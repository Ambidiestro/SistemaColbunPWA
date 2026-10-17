FROM node:24-bookworm-slim AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

RUN apt-get update -y && apt-get install -y openssl git && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm@12.11.2

WORKDIR /app

# 1. Instalar dependencias desactivando las restricciones estrictas de scripts nativos
FROM base AS dependencies
COPY package.json pnpm-lock.yaml ./
RUN rm -f pnpm-workspace.yaml

# Modificación definitiva para pnpm v11/v12:
# Cambiamos strict-dep-builds a false para que los scripts desconocidos muestren un warning en vez de abortar el despliegue.
RUN pnpm install \
    --config.block-exotic-subdeps=false \
    --config.ignore-scripts=false \
    --config.strict-dep-builds=false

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
