import type { Estacion } from '~~/shared/catalogo'
import { estaciones as iniciales } from '~~/shared/estaciones'
import { leerCatalogoLocal, activarCatalogo } from '~~/lib/offline/catalogo'

export function useCatalogo() {
  const estaciones = useState<Estacion[]>('catalogo-activo', () => iniciales.map(e => ({ ...e })))
  const error = useState('catalogo-error', () => '')
  async function cargar() {
    try {
      estaciones.value = await leerCatalogoLocal()
      error.value = ''
    } catch { error.value = 'No se pudo leer el catálogo guardado. Comprueba las descargas antes de comenzar.' }
  }
  async function activar(catalogo: Estacion[]) {
    estaciones.value = await activarCatalogo(catalogo)
    error.value = ''
  }
  return { estaciones: readonly(estaciones), error: readonly(error), cargar, activar }
}
