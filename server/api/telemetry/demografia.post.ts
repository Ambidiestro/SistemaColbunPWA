import { validarDemografia, fechaEstadistica } from '~~/shared/demografia'
import { RangoEdad } from '../../generated/prisma/enums'
import { obtenerPrisma } from '../../utils/prisma'
import { exigirOrigen, leerJsonLimitado } from '../../utils/peticiones'

export default defineEventHandler(async (event) => {
  exigirOrigen(event)
  const body = await leerJsonLimitado(event)
  let datos
  try {
    datos = validarDemografia(body)
    if (!Object.values(RangoEdad).includes(datos.rangoEdad)) throw new Error()
  } catch { throw createError({ statusCode: 400, message: 'Datos demográficos inválidos' }) }
  // Sin cookies de sesión, UUID, IP, agente de usuario, hora ni enlace a telemetría.
  try {
    await obtenerPrisma().metricaDemografica.create({ data: { ...datos, fecha: fechaEstadistica() }, select: { id: true } })
  } catch { throw createError({ statusCode: 503, message: 'No se pudo confirmar el envío' }) }
  // El identificador interno de la fila no se devuelve al cliente.
  return sendNoContent(event, 204)
})
