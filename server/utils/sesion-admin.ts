import { createHash } from 'node:crypto'
import type { H3Event } from 'h3'
import { formatoHashValido } from '../security/password'
import { estadoAdmin } from '../security/estado-admin'

export function configuracionAdmin() {
  const password = process.env.ADMIN_SESSION_SECRET || ''
  const hash = process.env.ADMIN_PASSWORD_HASH || ''
  if (password.length < 32 || !formatoHashValido(hash)) {
    throw createError({ statusCode: 503, message: 'Administración no configurada' })
  }
  return {
    hash,
    credencial: createHash('sha256').update(hash).digest('hex'),
    session: {
      name: import.meta.dev ? 'angostura-admin-dev' : '__Host-angostura-admin',
      password, maxAge: 3600, sessionHeader: false as const,
      cookie: { httpOnly: true, secure: !import.meta.dev, sameSite: 'strict' as const, path: '/' }
    }
  }
}

export async function leerSesionAdmin(event: H3Event) {
  const config = configuracionAdmin()
  const cookie = getCookie(event, config.session.name)
  if (!cookie) return null
  try {
    const sesion = await unsealSession(event, config.session, cookie)
    if (!sesion.id || sesion.data?.role !== 'admin' || !estadoAdmin.vigente(sesion.id, config.credencial)) return null
    return { id: sesion.id }
  } catch { return null }
}

export async function exigirAdmin(event: H3Event) {
  // La ausencia de cookie siempre es 401, incluso antes de configurar secretos.
  const nombre = import.meta.dev ? 'angostura-admin-dev' : '__Host-angostura-admin'
  if (!getCookie(event, nombre)) throw createError({ statusCode: 401 })
  const sesion = await leerSesionAdmin(event)
  if (!sesion) throw createError({ statusCode: 401 })
  return sesion
}
