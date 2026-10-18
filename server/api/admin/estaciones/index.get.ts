import { leerEstaciones } from '../../../services/estaciones'
import { obtenerPrisma } from '../../../utils/prisma'

export default defineEventHandler(async () => {
  try {
    return await leerEstaciones(obtenerPrisma())
  } catch {
    throw createError({ statusCode: 503, message: 'No se pudo leer el catálogo. Revisa MySQL y la carga inicial.' })
  }
})
