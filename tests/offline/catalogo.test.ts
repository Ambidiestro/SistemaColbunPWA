import assert from 'node:assert/strict'
import { afterEach, beforeEach, mock, test } from 'node:test'
import { activarCatalogo, leerCatalogoLocal, obtenerCatalogoPublicado } from '../../lib/offline/catalogo.ts'
import { estaciones } from '../../shared/estaciones.ts'

const almacenes = new Map<string, Map<string, Response>>()
const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'caches')
const abrir = (nombre: string) => {
  if (!almacenes.has(nombre)) almacenes.set(nombre, new Map())
  const almacen = almacenes.get(nombre)!
  return {
    match: async (key: string) => almacen.get(key)?.clone(),
    put: async (key: string, r: Response) => {
      almacen.set(key, r.clone())
    }
  }
}
beforeEach(() => {
  almacenes.clear()
  Object.defineProperty(globalThis, 'caches', { configurable: true, value: { open: async (name: string) => abrir(name) } })
})
afterEach(() => {
  mock.restoreAll()
  if (descriptor) Object.defineProperty(globalThis, 'caches', descriptor)
  else Reflect.deleteProperty(globalThis, 'caches')
})
async function recursos(catalogo = estaciones) {
  for (const url of catalogo.flatMap(e => [e.urlGlb, e.urlMind])) {
    await abrir('angostura-assets-v1').put(url, new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'application/octet-stream' } }))
  }
}

test('solo activa un catálogo con todos sus archivos y conserva la versión anterior al fallar', async () => {
  assert.deepEqual(await leerCatalogoLocal(), estaciones)
  await recursos()
  await activarCatalogo(estaciones)
  const siguiente = estaciones.map(e => e.id === 1 ? { ...e, versionContenido: 2, urlGlb: 'https://assets.ambidiestro.dev/ar/pez-v2.glb' } : { ...e })
  await assert.rejects(activarCatalogo(siguiente), /incompleta/)
  assert.deepEqual(await leerCatalogoLocal(), estaciones)
  await recursos(siguiente)
  await activarCatalogo(siguiente)
  mock.method(globalThis, 'fetch', async () => {
    throw new Error('Modo avión')
  })
  assert.deepEqual(await leerCatalogoLocal(), siguiente)
  await assert.rejects(obtenerCatalogoPublicado())
  assert.deepEqual(await leerCatalogoLocal(), siguiente)
})

test('rechaza catálogo publicado incompleto, error HTTP y recursos parciales', async () => {
  const fetch = mock.method(globalThis, 'fetch', async () => Response.json(estaciones.slice(1)))
  await assert.rejects(obtenerCatalogoPublicado())
  fetch.mock.mockImplementation(async () => new Response(null, { status: 503 }))
  await assert.rejects(obtenerCatalogoPublicado())
  await recursos()
  await abrir('angostura-assets-v1').put(estaciones[0]!.urlGlb, new Response('parcial', { status: 206 }))
  await assert.rejects(activarCatalogo(estaciones))
  assert.equal(almacenes.get('angostura-catalogo-v1')?.size ?? 0, 0)
})
