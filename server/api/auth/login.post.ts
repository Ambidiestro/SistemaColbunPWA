import { comprobarPassword } from '../../security/password'
import { estadoAdmin } from '../../security/estado-admin'
import { configuracionAdmin, leerSesionAdmin } from '../../utils/sesion-admin'
import { exigirOrigen, leerJsonLimitado } from '../../utils/peticiones'

export default defineEventHandler(async (event) => {
  exigirOrigen(event)
  const config = configuracionAdmin()
  const body = await leerJsonLimitado(event)
  if (!body || typeof body !== 'object' || Object.keys(body).join() !== 'password'
    || typeof (body as { password?: unknown }).password !== 'string') throw createError({ statusCode: 400 })
  if (!estadoAdmin.comenzarIntento()) {
    setHeader(event, 'retry-after', 900)
    throw createError({ statusCode: 429, message: 'Espera antes de volver a intentar' })
  }
  try {
    if (!await comprobarPassword(config.hash, (body as { password: string }).password)) throw createError({ statusCode: 401 })
    const anterior = await leerSesionAdmin(event)
    if (anterior) estadoAdmin.revocar(anterior.id)
    await clearSession(event, config.session)
    const sesion = await useSession<{ role: string }>(event, config.session)
    await sesion.update({ role: 'admin' })
    estadoAdmin.registrar(sesion.id!, config.credencial)
    return { ok: true }
  } finally { estadoAdmin.terminarIntento() }
})
