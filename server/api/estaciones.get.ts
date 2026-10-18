import { leerEstaciones } from '../services/estaciones'
import { obtenerPrisma } from '../utils/prisma'

export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'no-store')
  try {
    return await leerEstaciones(obtenerPrisma())
  } catch {
    throw createError({ statusCode: 503, message: 'El catálogo no está disponible. Conserva tu recorrido descargado e inténtalo más tarde.' })
  }
})
