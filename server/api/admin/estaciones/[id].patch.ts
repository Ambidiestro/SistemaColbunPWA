import { validarEdicion, validarIdEstacion } from '../../../../shared/catalogo'
import { editarEstacion, ErrorEdicion } from '../../../services/estaciones'
import { leerJsonLimitado } from '../../../utils/peticiones'
import { obtenerPrisma } from '../../../utils/prisma'

export default defineEventHandler(async (event) => {
  const datos = await leerJsonLimitado(event, 8192)
  let id, edicion
  try {
    id = validarIdEstacion(getRouterParam(event, 'id'))
    edicion = validarEdicion(datos)
  } catch (error) {
    throw createError({ statusCode: 400, message: error instanceof Error ? error.message : 'Edición inválida.' })
  }
  try {
    return await editarEstacion(obtenerPrisma(), id, edicion)
  } catch (error) {
    if (error instanceof ErrorEdicion) throw createError({ statusCode: error.statusCode, message: error.message })
    throw createError({ statusCode: 503, message: 'No se pudo guardar. Recarga la estación para comprobar su versión antes de reintentar.' })
  }
})
