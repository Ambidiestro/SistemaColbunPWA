import type { PrismaClient } from '../generated/prisma/client'
import type { validarEdicion } from '../../shared/catalogo.ts'
import { validarCatalogo } from '../../shared/catalogo.ts'

export class ErrorEdicion extends Error {
  statusCode: number
  constructor(statusCode: number, message: string) {
    super(message)
    this.statusCode = statusCode
  }
}

export async function leerEstaciones(db: Pick<PrismaClient, 'estacion'>) {
  return validarCatalogo(await db.estacion.findMany({
    select: { id: true, nombre: true, versionContenido: true, urlGlb: true, urlMind: true }, orderBy: { id: 'asc' }
  }))
}

export async function editarEstacion(db: Pick<PrismaClient, 'estacion'>, id: number, edicion: ReturnType<typeof validarEdicion>) {
  const actual = await db.estacion.findUnique({ where: { id } })
  if (!actual) throw new ErrorEdicion(404, 'Estación no encontrada.')
  if (actual.versionContenido !== edicion.versionActual) throw new ErrorEdicion(409, 'La estación cambió. Recarga sus datos antes de editar.')
  // Comparar y escribir en la misma operación evita sobrescribir otra publicación.
  const { count } = await db.estacion.updateMany({
    where: { id, versionContenido: edicion.versionActual }, data: edicion.cambios
  })
  if (!count) throw new ErrorEdicion(409, 'Otra publicación se adelantó. Recarga los datos.')
  return { ...actual, ...edicion.cambios }
}
