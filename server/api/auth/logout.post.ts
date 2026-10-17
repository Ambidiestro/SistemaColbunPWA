import { estadoAdmin } from '../../security/estado-admin'
import { configuracionAdmin, leerSesionAdmin } from '../../utils/sesion-admin'
import { exigirOrigen } from '../../utils/peticiones'

export default defineEventHandler(async (event) => {
  exigirOrigen(event)
  const sesion = await leerSesionAdmin(event)
  if (sesion) estadoAdmin.revocar(sesion.id)
  await clearSession(event, configuracionAdmin().session)
  return sendNoContent(event)
})
