import type { H3Event } from 'h3'

export function exigirOrigen(event: H3Event) {
  const permitido = process.env.APP_ORIGIN || 'https://web2.ambidiestro.dev'
  if (getHeader(event, 'origin') !== permitido || getHeader(event, 'sec-fetch-site') === 'cross-site') {
    throw createError({ statusCode: 403, message: 'Origen no permitido' })
  }
}

export async function leerJsonLimitado(event: H3Event, limite = 2048): Promise<unknown> {
  if (getHeader(event, 'content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
    throw createError({ statusCode: 415 })
  }
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of event.node.req.iterator({ destroyOnReturn: false })) {
    const buffer = Buffer.from(chunk)
    size += buffer.length
    if (size > limite) {
      setHeader(event, 'connection', 'close')
      event.node.req.resume()
      throw createError({ statusCode: 413 })
    }
    chunks.push(buffer)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw createError({ statusCode: 400, message: 'JSON inválido' })
  }
}
