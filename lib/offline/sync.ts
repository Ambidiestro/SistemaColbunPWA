import { confirmarEventos, pendientes } from './db.ts'

let enCurso: Promise<{ enviados: number, error?: string }> | undefined
let proximoIntento = 0
let fallos = 0

export function intentarSincronizar() {
  if (enCurso) return enCurso
  if (globalThis.navigator?.onLine === false || Date.now() < proximoIntento) return Promise.resolve({ enviados: 0 })
  enCurso = (async () => {
    let enviados = 0
    try {
      // Se limita el trabajo por ejecución; el plugin vuelve a intentarlo.
      for (let lote = 0; lote < 10; lote++) {
        const eventos = await pendientes()
        if (!eventos.length) break
        const response = await fetch('/api/telemetry/sync', {
          method: 'POST', credentials: 'omit', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ eventos: eventos.map(({ eventId, datos }) => ({ eventId, datos })) }),
          signal: AbortSignal.timeout(15_000), cache: 'no-store', redirect: 'error'
        })
        if (!response.ok) throw new Error(`Sincronización pendiente (HTTP ${response.status}).`)
        const body = await response.json() as { accepted?: unknown }
        const ids = new Set(eventos.map(e => e.eventId))
        if (!Array.isArray(body.accepted) || body.accepted.some(id => typeof id !== 'string' || !ids.has(id))) {
          throw new Error('Confirmación del servidor inválida.')
        }
        const accepted = [...new Set(body.accepted as string[])]
        if (!accepted.length) throw new Error('El servidor no confirmó eventos.')
        // Solo borrar tras confirmación explícita. Nunca borrar todo el almacén.
        await confirmarEventos(accepted)
        enviados += accepted.length
      }
      fallos = 0
      proximoIntento = 0
      return { enviados }
    } catch (error) {
      proximoIntento = Date.now() + Math.min(300_000, 5000 * 2 ** Math.min(fallos++, 6))
      return { enviados, error: error instanceof Error ? error.message : 'No se pudo sincronizar.' }
    }
  })().finally(() => { enCurso = undefined })
  return enCurso
}
