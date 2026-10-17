export type DatosTrivia = { opcionId: string }
export type DatosEvento = { tipo: 'estacion_visitada', estacionId: number }
  | { tipo: 'trivia_respondida', estacionId: number, opcionId: string }
export interface EventoCliente { eventId: string, datos: DatosEvento }
export const esUuid = (value: unknown): value is string => typeof value === 'string'
  && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)

export function validarEstacion(id: number) {
  if (!Number.isInteger(id) || id < 1 || id > 4) throw new Error('Estación inválida.')
}
export function validarOpcion(value: unknown): asserts value is string {
  if (typeof value !== 'string' || !/^[A-D]$/.test(value)) {
    throw new Error('La trivia requiere una opción A, B, C o D, no texto libre.')
  }
}
export function validarLote(body: unknown): EventoCliente[] {
  if (!body || typeof body !== 'object' || Object.keys(body).join() !== 'eventos') throw new Error('Lote inválido.')
  const eventos = (body as { eventos: unknown }).eventos
  if (!Array.isArray(eventos) || !eventos.length || eventos.length > 50) throw new Error('Lote de 1 a 50 eventos requerido.')
  const ids = new Set<string>()
  return eventos.map((evento) => {
    if (!evento || !esUuid(evento.eventId) || ids.has(evento.eventId)
      || Object.keys(evento).sort().join() !== 'datos,eventId') throw new Error('Evento inválido.')
    ids.add(evento.eventId)
    const datos = evento.datos
    if (!datos || typeof datos !== 'object') throw new Error('Datos inválidos.')
    validarEstacion(datos.estacionId)
    if (datos.tipo === 'estacion_visitada' && Object.keys(datos).sort().join() === 'estacionId,tipo') {
      return { eventId: evento.eventId, datos: { tipo: datos.tipo, estacionId: datos.estacionId } }
    }
    if (datos.tipo === 'trivia_respondida' && Object.keys(datos).sort().join() === 'estacionId,opcionId,tipo') {
      validarOpcion(datos.opcionId)
      return { eventId: evento.eventId, datos: { tipo: datos.tipo, estacionId: datos.estacionId, opcionId: datos.opcionId } }
    }
    throw new Error('Solo se admiten visitas y opciones de trivia, sin datos personales.')
  })
}
