import type { PrismaClient } from '../generated/prisma/client'
import { estaciones } from '../../shared/estaciones.ts'

export async function sembrarEstaciones(db: Pick<PrismaClient, 'estacion'>) {
  if (await db.estacion.count() !== 0) return { count: 0 }
  // Una inserción atómica; no reemplaza filas ni contenido editado previamente.
  return db.estacion.createMany({ data: estaciones.map(e => ({ ...e })), skipDuplicates: true })
}
