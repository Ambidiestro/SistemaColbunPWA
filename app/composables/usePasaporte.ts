import { leerPasaporte, pasaporteVacio } from '~~/lib/offline/db'
import { guardarProgresoLocal, reiniciarPasaporteLocal, responderDesafioLocal } from '~~/lib/offline/pasaporte'
import { intentarSincronizar } from '~~/lib/offline/sync'
import type { DatosTrivia } from '~~/shared/telemetria'
import { obtenerSecuencia, puedeEntrar, ErrorSecuencia } from '~~/shared/progreso'

export function usePasaporte({ autoCargar = true } = {}) {
  const progreso = useState('pasaporte', pasaporteVacio)
  const error = useState('pasaporte-error', () => '')
  const cargado = useState('pasaporte-cargado', () => false)
  const aviso = useState('progreso-aviso', () => '')
  const secuencia = computed(() => obtenerSecuencia(progreso.value.insignias))
  async function cargar() {
    cargado.value = false
    try {
      progreso.value = await leerPasaporte()
      error.value = ''
      cargado.value = true
      return true
    } catch {
      error.value = 'No se pudo leer el progreso guardado.'
      return false
    }
  }
  async function guardarProgreso(idEstacion: number, datosTrivia?: DatosTrivia) {
    try {
      progreso.value = await guardarProgresoLocal(idEstacion, datosTrivia)
      cargado.value = true
      error.value = ''
      void intentarSincronizar()
      return true
    } catch (causa) {
      error.value = causa instanceof ErrorSecuencia ? causa.message : 'No se pudo guardar el progreso. Comprueba el espacio disponible.'
      return false
    }
  }
  async function reiniciarPasaporte() {
    try {
      progreso.value = await reiniciarPasaporteLocal()
      cargado.value = true
      error.value = ''
      aviso.value = ''
    } catch {
      error.value = 'No se pudo reiniciar el pasaporte.'
    }
  }
  async function responderDesafio(id: number, opcion: string) {
    try {
      progreso.value = await responderDesafioLocal(id, opcion)
      cargado.value = true
      error.value = ''
      void intentarSincronizar()
      return progreso.value.respuestasTrivias[id]?.correcta === true
    } catch (causa) {
      error.value = causa instanceof Error ? causa.message : 'No se pudo guardar la respuesta.'
      return null
    }
  }
  if (autoCargar) {
    const eventos = new AbortController()
    onMounted(() => {
      void cargar()
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) void cargar()
      }, { signal: eventos.signal })
    })
    onBeforeUnmount(() => eventos.abort())
  }
  return {
    secuencia, cargado: readonly(cargado),
    puedeAcceder: (id: number) => cargado.value && puedeEntrar(id, progreso.value.insignias),
    uuid: computed(() => progreso.value.uuid),
    estacionesVisitadas: computed(() => progreso.value.estacionesVisitadas),
    respuestasTrivias: computed(() => progreso.value.respuestasTrivias),
    insignias: computed(() => progreso.value.insignias),
    error: readonly(error), guardarProgreso, responderDesafio, reiniciarPasaporte, cargar
  }
}
