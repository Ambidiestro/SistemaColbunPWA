import { computed, readonly, ref } from 'vue'
import { recursosDeEstacion, narracionesQuibar } from '../../shared/narraciones.ts'
import { CACHE_RECURSOS, validarUrlRecurso } from '../../shared/recursos.ts'
import { buscarRecursoGuardado, respuestaCompleta } from './almacenamiento.ts'
import { guardarEstadoDescargas } from './descargas.ts'

const CACHE_NAME = CACHE_RECURSOS

export interface EstacionDescargable {
  id: number
  // URLs inmutables: cambiar el hash o la versión en la URL al publicar contenido.
  urlGlb: string
  urlMind: string
}

type Estado = 'pendiente' | 'faltante' | 'descargando' | 'existente' | 'guardado' | 'error'
interface Archivo {
  estacionId: number
  url: string
  estado: Estado
  error?: string
}

function listarArchivos(estaciones: readonly EstacionDescargable[], narraciones: typeof narracionesQuibar): Archivo[] {
  if (!estaciones.length) throw new Error('No hay estaciones para preparar.')
  if (new Set(estaciones.map(e => e.id)).size !== estaciones.length) {
    throw new Error('Hay estaciones repetidas.')
  }
  return estaciones.flatMap((estacion) => {
    if (!Number.isInteger(estacion.id) || estacion.id < 1 || estacion.id > 4) {
      throw new Error('La estación debe tener un ID entre 1 y 4.')
    }
    return recursosDeEstacion(estacion, narraciones).map((recurso): Archivo => {
      const { extension } = recurso
      validarUrlRecurso(recurso.url, extension)
      return { estacionId: estacion.id, url: recurso.url, estado: 'pendiente' }
    })
  })
}

const esRespuestaValida = respuestaCompleta

const mensajeError = (error: unknown) => error instanceof Error ? error.message : String(error)
const disponible = (archivo: Archivo) => ['existente', 'guardado'].includes(archivo.estado)

export function usePaquetesOffline(narraciones = narracionesQuibar) {
  const archivos = ref<Archivo[]>([])
  const ocupado = ref(false)
  const error = ref<string | null>(null)
  const completados = computed(() => archivos.value.filter(disponible).length)
  const listo = computed(() => !ocupado.value && !error.value && archivos.value.length > 0
    && completados.value === archivos.value.length)
  // Progreso por archivos completados, no por bytes transferidos.
  const progreso = computed(() => archivos.value.length
    ? Math.round(completados.value / archivos.value.length * 100)
    : 0)

  async function ejecutar(estaciones: readonly EstacionDescargable[], descargar: boolean) {
    if (ocupado.value) return false
    ocupado.value = true
    error.value = null
    archivos.value = []
    try {
      if (typeof window === 'undefined' || !globalThis.isSecureContext || !('caches' in globalThis)) {
        throw new Error('El almacenamiento offline requiere un navegador con HTTPS o localhost.')
      }
      archivos.value = listarArchivos(estaciones, narraciones)
      const cache = await caches.open(CACHE_NAME)

      // Secuencial para limitar consumo de memoria y conservar descargas parciales.
      for (const archivo of archivos.value) {
        try {
          const existente = await buscarRecursoGuardado(archivo.url, CACHE_NAME)
          if (esRespuestaValida(existente)) {
            archivo.estado = 'existente'
            continue
          }
          archivo.estado = 'faltante'
          if (!descargar) continue
          if (existente) await cache.delete(archivo.url)
          archivo.estado = 'descargando'
          const response = await fetch(archivo.url, {
            mode: 'cors',
            credentials: 'omit',
            redirect: 'error',
            signal: AbortSignal.timeout(120_000)
          })
          if (!esRespuestaValida(response)) {
            throw new Error(`Recurso inválido o incompleto (HTTP ${response.status}).`)
          }
          // Espera a que se almacene el cuerpo completo; no guarda respuestas 206.
          await cache.put(archivo.url, response)
          if (!esRespuestaValida(await cache.match(archivo.url))) {
            throw new Error('No se pudo verificar el archivo guardado.')
          }
          archivo.estado = 'guardado'
        } catch (causa) {
          archivo.estado = 'error'
          archivo.error = mensajeError(causa)
          error.value = archivo.error
        }
      }
      // Se recalcula también cuando falta un archivo: un registro antiguo no acredita la caché.
      await guardarEstadoDescargas(estaciones.map((estacion) => {
        const recursos = archivos.value.filter(archivo => archivo.estacionId === estacion.id)
        return {
          estacionId: estacion.id,
          urls: recursos.map(archivo => archivo.url),
          estado: recursos.length > 0 && recursos.every(disponible) ? 'descargada' : 'pendiente',
          verificadaEn: Date.now()
        }
      }))
      return archivos.value.every(disponible)
    } catch (causa) {
      error.value = mensajeError(causa)
      return false
    } finally {
      ocupado.value = false
    }
  }

  return {
    archivos: readonly(archivos),
    ocupado: readonly(ocupado),
    error: readonly(error),
    listo,
    progreso,
    verificar: (estaciones: readonly EstacionDescargable[]) => ejecutar(estaciones, false),
    descargar: (estaciones: readonly EstacionDescargable[]) => ejecutar(estaciones, true)
  }
}
