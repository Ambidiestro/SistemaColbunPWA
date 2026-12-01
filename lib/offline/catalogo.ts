import { validarCatalogo } from '../../shared/catalogo.ts'
import type { Estacion } from '../../shared/catalogo.ts'
import { estaciones } from '../../shared/estaciones.ts'
import { buscarRecursoGuardado } from './almacenamiento.ts'
import { recursosDeEstacion } from '../../shared/narraciones.ts'
import { CACHE_RECURSOS } from '../../shared/recursos.ts'

const CACHE = 'angostura-catalogo-v1'
const CLAVE = '/__catalogo/actual'

// Migrar únicamente los cuatro targets retirados; respetar recursos propios del CMS.
export function actualizarTargetsQr(datos: readonly Estacion[]): Estacion[] {
  return datos.map(e => e.urlMind === `https://assets.ambidiestro.dev/ar/targets_estacion${e.id}.mind`
    ? { ...e, urlMind: estaciones.find(inicial => inicial.id === e.id)!.urlMind, versionContenido: Math.max(2, e.versionContenido) }
    : { ...e }).map((e) => {
    const inicial = estaciones.find(i => i.id === e.id)
    return inicial && inicial.urlGlb === e.urlGlb ? { ...e, versionContenido: Math.max(e.versionContenido, inicial.versionContenido) } : e
  })
}

export async function leerCatalogoLocal(): Promise<Estacion[]> {
  try {
    const cache = await caches.open(CACHE)
    const respuesta = await cache.match(CLAVE)
    if (respuesta) return actualizarTargetsQr(validarCatalogo(await respuesta.json()))
  } catch { /* Un catálogo local ilegible no bloquea el catálogo incluido en la PWA. */ }
  return validarCatalogo(estaciones)
}

export async function obtenerCatalogoPublicado(): Promise<Estacion[]> {
  if (globalThis.navigator?.onLine === false) return validarCatalogo(estaciones)
  try {
    const response = await fetch('/api/estaciones', {
      credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(3000)
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return actualizarTargetsQr(validarCatalogo(await response.json()))
  } catch {
    // No se mezcla con URLs antiguas de MySQL ni del catálogo persistido.
    return validarCatalogo(estaciones)
  }
}

export async function activarCatalogo(datos: readonly Estacion[]) {
  const catalogo = actualizarTargetsQr(validarCatalogo(datos))
  for (const url of new Set(catalogo.flatMap(e => recursosDeEstacion(e).map(r => r.url)))) {
    if (!await buscarRecursoGuardado(url, CACHE_RECURSOS)) throw new Error('Descarga incompleta: se conserva el catálogo anterior.')
  }
  // Una sola escritura activa el conjunto; nunca se borra el catálogo anterior antes.
  const cache = await caches.open(CACHE)
  await cache.put(CLAVE, Response.json(catalogo))
  return catalogo
}
