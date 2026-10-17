import { leerPasaporte, pasaporteVacio } from '~~/lib/offline/db'
import { guardarProgresoLocal, reiniciarPasaporteLocal } from '~~/lib/offline/pasaporte'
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
  onMounted(cargar)
  return {
    uuid: computed(() => progreso.value.uuid),
    estacionesVisitadas: computed(() => progreso.value.estacionesVisitadas),
    respuestasTrivias: computed(() => progreso.value.respuestasTrivias),
    error: readonly(error), guardarProgreso, reiniciarPasaporte, cargar
  }
}
