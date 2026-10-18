import { leerPasaporte, pasaporteVacio } from '~~/lib/offline/db'
import { guardarProgresoLocal, reiniciarPasaporteLocal, responderDesafioLocal } from '~~/lib/offline/pasaporte'
import { intentarSincronizar } from '~~/lib/offline/sync'
import type { DatosTrivia } from '~~/shared/telemetria'

export function usePasaporte() {
  const progreso = useState('pasaporte', pasaporteVacio)
  const error = useState('pasaporte-error', () => '')
  async function cargar() {
    try {
      progreso.value = await leerPasaporte()
    } catch {
      error.value = 'No se pudo leer el progreso guardado.'
    }
  }
  async function guardarProgreso(idEstacion: number, datosTrivia?: DatosTrivia) {
    try {
      progreso.value = await guardarProgresoLocal(idEstacion, datosTrivia)
      error.value = ''
      void intentarSincronizar()
      return true
    } catch {
      error.value = 'No se pudo guardar el progreso. Comprueba el espacio disponible.'
      return false
    }
  }
  async function reiniciarPasaporte() {
    try {
      progreso.value = await reiniciarPasaporteLocal()
      error.value = ''
    } catch {
      error.value = 'No se pudo reiniciar el pasaporte.'
    }
  }
  async function responderDesafio(id: number, opcion: string) {
    try {
      progreso.value = await responderDesafioLocal(id, opcion)
      error.value = ''
      void intentarSincronizar()
      return progreso.value.respuestasTrivias[id]?.correcta === true
    } catch (causa) {
      error.value = causa instanceof Error ? causa.message : 'No se pudo guardar la respuesta.'
      return null
    }
  }
  onMounted(cargar)
  return {
    uuid: computed(() => progreso.value.uuid),
    estacionesVisitadas: computed(() => progreso.value.estacionesVisitadas),
    respuestasTrivias: computed(() => progreso.value.respuestasTrivias),
    insignias: computed(() => progreso.value.insignias),
    error: readonly(error), guardarProgreso, responderDesafio, reiniciarPasaporte, cargar
  }
}
