FROM node:24-bookworm-slim AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

RUN apt-get update -y && apt-get install -y openssl git && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm@12.11.2

WORKDIR /app

# 1. Instalar dependencias permitiendo la ejecución de scripts de construcción nativos
FROM base AS dependencies
COPY package.json pnpm-lock.yaml ./
RUN rm -f pnpm-workspace.yaml

# Modificación clave: Se permite que pnpm ejecute los builds de paquetes como prisma y esbuild
ENV PNPM_ONLY_BUILT_DEPENDENCIES=*
RUN pnpm install --config.block-exotic-subdeps=false --config.ignore-scripts=false

# 2. Compilar aplicación Nuxt 4 y cliente Prisma
FROM base AS build
# Copiamos tanto las dependencias como el código fuente
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
RUN rm -f pnpm-workspace.yaml
ENV NODE_ENV=production

# npx prisma requiere acceso a los binarios descargados en node_modules en la etapa anterior
RUN npx prisma generate
RUN pnpm run build

# 3. Contenedor final de producción
FROM node:24-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0

RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

# Nuxt 4 empaqueta todo lo necesario (incluyendo el motor de Prisma si se usa en el servidor) en .output
COPY --from=build /app/.output ./.output

EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]