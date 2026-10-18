import type { DatosEvento, EventoCliente } from '../../shared/telemetria.ts'

export interface EventoPendiente extends EventoCliente { procesado: false, fecha: string }
export interface Pasaporte {
  uuid: string | null
  estacionesVisitadas: number[]
  respuestasTrivias: Record<string, { opcionId: string, desafioId?: string, correcta?: boolean }>
  insignias: Record<string, { desafioId: string }>
}
export const pasaporteVacio = (): Pasaporte => ({ uuid: null, estacionesVisitadas: [], respuestasTrivias: {}, insignias: {} })
// Los pasaportes anteriores conservan visitas y respuestas; no se inventan insignias.
const actualizarFormato = (p?: Pasaporte): Pasaporte => ({ ...pasaporteVacio(), ...p, insignias: p?.insignias ?? {} })
let conexion: Promise<IDBDatabase> | undefined

export function abrirDb() {
  conexion ??= new Promise<IDBDatabase>((resolve, reject) => {
    if (!globalThis.indexedDB) return reject(new Error('Este navegador no permite guardar el progreso local.'))
    const request = indexedDB.open('angostura-visitante-v1', 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('pasaporte')
      request.result.createObjectStore('telemetria', { keyPath: 'eventId' })
    }
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('Cierra las otras pestañas para actualizar el almacenamiento.'))
    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => {
        db.close()
        conexion = undefined
      }
      resolve(db)
    }
  }).catch((error: unknown) => {
    conexion = undefined
    throw error
  })
  return conexion
}

export async function leerPasaporte(): Promise<Pasaporte> {
  const db = await abrirDb()
  return new Promise((resolve, reject) => {
    const request = db.transaction('pasaporte').objectStore('pasaporte').get('actual')
    request.onsuccess = () => resolve(actualizarFormato(request.result))
    request.onerror = () => reject(request.error)
  })
}

// Progreso y eventos se confirman en una sola transacción: todo o nada.
export async function modificarPasaporte(cambio: (actual: Pasaporte) => { pasaporte: Pasaporte, eventos: DatosEvento[] }) {
  const db = await abrirDb()
  return new Promise<Pasaporte>((resolve, reject) => {
    const tx = db.transaction(['pasaporte', 'telemetria'], 'readwrite')
    let resultado: Pasaporte
    tx.oncomplete = () => resolve(resultado)
    tx.onabort = () => reject(tx.error ?? new Error('No se pudo guardar el progreso.'))
    const request = tx.objectStore('pasaporte').get('actual')
    request.onsuccess = () => {
      try {
        const cambioAplicado = cambio(actualizarFormato(request.result))
        resultado = cambioAplicado.pasaporte
        tx.objectStore('pasaporte').put(resultado, 'actual')
        for (const datos of cambioAplicado.eventos) {
          tx.objectStore('telemetria').add({ eventId: crypto.randomUUID(), datos, procesado: false, fecha: new Date().toISOString() } satisfies EventoPendiente)
        }
      } catch (error) {
        tx.abort()
        reject(error)
      }
    }
  })
}

export async function pendientes(limit = 50): Promise<EventoPendiente[]> {
  const db = await abrirDb()
  return new Promise((resolve, reject) => {
    const request = db.transaction('telemetria').objectStore('telemetria').getAll(undefined, limit)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
export async function confirmarEventos(ids: string[]) {
  const db = await abrirDb()
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction('telemetria', 'readwrite')
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
    for (const id of ids) tx.objectStore('telemetria').delete(id)
  })
}
