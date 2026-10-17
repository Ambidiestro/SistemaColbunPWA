import { consultarMetricas, validarPagina } from '../../services/metricas'
import { obtenerPrisma } from '../../utils/prisma'

// La sesión se exige antes de ejecutar este handler, en server/middleware/admin.ts.
export default defineEventHandler(async (event) => {
  let pagina
  try {
    pagina = validarPagina(getQuery(event))
  } catch {
    throw createError({ statusCode: 400, message: 'Paginación inválida. Tamaño máximo: 50.' })
  }
  try {
    return await consultarMetricas(obtenerPrisma(), pagina)
  } catch {
    throw createError({ statusCode: 503, message: 'Las métricas no están disponibles. Vuelve a intentar.' })
  }
})
