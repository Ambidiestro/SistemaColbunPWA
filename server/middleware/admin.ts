import { exigirAdmin } from '../utils/sesion-admin'
import { exigirOrigen } from '../utils/peticiones'

export default defineEventHandler(async (event) => {
  let ruta: string
  try {
    ruta = decodeURIComponent(getRequestURL(event).pathname).replace(/\/{2,}/g, '/')
  } catch { throw createError({ statusCode: 400 }) }
  if (ruta !== '/api/admin' && !ruta.startsWith('/api/admin/')) return
  setHeader(event, 'cache-control', 'no-store')
  await exigirAdmin(event)
  if (!['GET', 'HEAD'].includes(event.method)) exigirOrigen(event)
})
