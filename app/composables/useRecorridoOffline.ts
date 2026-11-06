import { usePaquetesOffline } from '~~/lib/offline/paquetes'
import type { EstacionDescargable } from '~~/lib/offline/paquetes'
import { archivosMotorAr, prepararMotorAr, verificarMotorAr } from '~~/lib/ar/motor'
import { comprobarEspacio } from '~~/lib/offline/almacenamiento'
import { verificarAplicacionOffline } from '~~/lib/offline/aplicacion'
import { recursosDeEstacion } from '~~/shared/narraciones'

export function useRecorridoOffline(fuente: MaybeRefOrGetter<readonly EstacionDescargable[]>) {
  const paquetes = usePaquetesOffline()
  const ocupado = ref(false)
  const listo = ref(false)
  const error = ref('')
  const fase = ref('Comprobando almacenamiento…')
  const espacio = ref<Awaited<ReturnType<typeof comprobarEspacio>>>()
  const persistente = ref<boolean | null>(null)

  async function comprobar(catalogo: readonly EstacionDescargable[]) {
    await verificarAplicacionOffline()
    const archivos = await paquetes.verificar(catalogo)
    const motor = await verificarMotorAr()
    if (!archivos || !motor) {
      throw new Error(paquetes.error.value || 'Faltan archivos del recorrido o del motor AR. Prepáralos con conexión antes de comenzar.')
    }
    listo.value = true
    fase.value = 'Recorrido disponible sin conexión'
  }

  async function ejecutar(descargar: boolean) {
    if (ocupado.value) return false
    const catalogo = [...toValue(fuente)]
    ocupado.value = true
    listo.value = false
    error.value = ''
    try {
      if (descargar) {
        fase.value = 'Comprobando aplicación y espacio disponible…'
        await verificarAplicacionOffline()
        const recursos = [
          ...catalogo.flatMap(e => recursosDeEstacion(e).map(({ url }) => ({ url, cache: 'angostura-assets-v1' }))),
          ...archivosMotorAr.map(url => ({ url, cache: 'angostura-ar-runtime-v1' }))
        ]
        espacio.value = await comprobarEspacio(recursos)
        persistente.value = await navigator.storage?.persist?.().catch(() => false) ?? false
        fase.value = 'Descargando motor AR…'
        await prepararMotorAr()
        fase.value = 'Descargando estaciones…'
        if (!await paquetes.descargar(catalogo)) throw new Error(paquetes.error.value || 'La descarga quedó incompleta. Puedes reintentar.')
      }
      fase.value = 'Verificando todos los archivos guardados…'
      await comprobar(catalogo)
      return true
    } catch (causa) {
      error.value = causa instanceof Error ? causa.message : 'No se pudo preparar el recorrido.'
      fase.value = 'Recorrido pendiente'
      return false
    } finally {
      ocupado.value = false
    }
  }

  return {
    archivos: paquetes.archivos, progreso: paquetes.progreso,
    ocupado, listo, error, fase, espacio, persistente,
    verificar: () => ejecutar(false), preparar: () => ejecutar(true)
  }
}
