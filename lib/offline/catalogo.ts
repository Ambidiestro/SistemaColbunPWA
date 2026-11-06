import { validarCatalogo } from '../../shared/catalogo.ts'
import type { Estacion } from '../../shared/catalogo.ts'
import { estaciones } from '../../shared/estaciones.ts'
import { respuestaCompleta } from './almacenamiento.ts'
import { recursosDeEstacion } from '../../shared/narraciones.ts'

const CACHE = 'angostura-catalogo-v1'
const CLAVE = '/__catalogo/actual'

export async function leerCatalogoLocal(): Promise<Estacion[]> {
  const cache = await caches.open(CACHE)
  const respuesta = await cache.match(CLAVE)
  if (!respuesta) return validarCatalogo(estaciones)
  return validarCatalogo(await respuesta.json())
}

export async function obtenerCatalogoPublicado(): Promise<Estacion[]> {
  const response = await fetch('/api/estaciones', { credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(15_000) })
  if (!response.ok) throw new Error('No se pudo consultar el catálogo publicado. Tu recorrido anterior se conserva.')
  return validarCatalogo(await response.json())
}

export async function activarCatalogo(datos: readonly Estacion[]) {
  const catalogo = validarCatalogo(datos)
  const recursos = await caches.open('angostura-assets-v1')
  for (const url of new Set(catalogo.flatMap(e => recursosDeEstacion(e).map(r => r.url)))) {
    if (!respuestaCompleta(await recursos.match(url))) throw new Error('Descarga incompleta: se conserva el catálogo anterior.')
  }
  // Una sola escritura activa el conjunto; nunca se borra el catálogo anterior antes.
  const cache = await caches.open(CACHE)
  await cache.put(CLAVE, Response.json(catalogo))
  return catalogo
}
