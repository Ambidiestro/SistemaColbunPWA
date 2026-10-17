import { PrismaClient } from '../generated/prisma/client'
import { PrismaMariaDb } from '@prisma/adapter-mariadb'

const globalDb = globalThis as typeof globalThis & { angosturaDb?: PrismaClient }
export function obtenerPrisma() {
  if (!process.env.DATABASE_URL) throw createError({ statusCode: 503, message: 'Telemetría no disponible' })
  globalDb.angosturaDb ??= new PrismaClient({ adapter: new PrismaMariaDb(process.env.DATABASE_URL) })
  return globalDb.angosturaDb
}
