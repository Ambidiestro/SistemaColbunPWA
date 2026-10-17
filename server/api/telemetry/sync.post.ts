import { validarLote } from '~~/shared/telemetria'
import { obtenerPrisma } from '../../utils/prisma'

export default defineEventHandler(async (event) => {
  const origen = getHeader(event, 'origin')
  const permitido = process.env.APP_ORIGIN || 'https://web1.ambidiestro.dev'
  if (origen && origen !== permitido) throw createError({ statusCode: 403, message: 'Origen no permitido' })
  if (!getHeader(event, 'content-type')?.startsWith('application/json')) throw createError({ statusCode: 415 })
  const chunks: Buffer[] = []
  let size = 0
  // Salir del iterador no debe destruir el socket antes de enviar el 413.
  for await (const chunk of event.node.req.iterator({ destroyOnReturn: false })) {
    const buffer = Buffer.from(chunk)
    size += buffer.length
    if (size > 16_384) {
      setHeader(event, 'connection', 'close')
      event.node.req.resume()
      throw createError({ statusCode: 413 })
    }
    chunks.push(buffer)
  }
  const body = Buffer.concat(chunks).toString('utf8')
  let eventos
  try {
    eventos = validarLote(JSON.parse(body))
  } catch {
    throw createError({ statusCode: 400, message: 'Lote inválido' })
  }
  try {
    await obtenerPrisma().colaTelemetria.createMany({ data: eventos, skipDuplicates: true })
    return { accepted: eventos.map(e => e.eventId) }
  } catch {
    setHeader(event, 'retry-after', 30)
    throw createError({ statusCode: 503, message: 'Telemetría temporalmente no disponible' })
  }
})
