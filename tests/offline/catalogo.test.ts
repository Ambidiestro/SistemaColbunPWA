import assert from 'node:assert/strict'
import { afterEach, beforeEach, mock, test } from 'node:test'
import { activarCatalogo, leerCatalogoLocal, obtenerCatalogoPublicado, actualizarTargetsQr } from '../../lib/offline/catalogo.ts'
import { estaciones } from '../../shared/estaciones.ts'
import { recursosDeEstacion } from '../../shared/narraciones.ts'
import { esUrlRecurso, urlRecursoVersionado } from '../../shared/recursos.ts'

test('los modelos reemplazados requieren bytes de la revisión nueva y conservan sus audios', async () => {
  for (const id of [2, 3]) {
    const e = estaciones.find(e => e.id === id)!
    const url = urlRecursoVersionado(e.urlGlb)
    assert.notEqual(url, e.urlGlb)
    assert.ok(esUrlRecurso(new URL(url), 'glb'))
    assert.ok(!esUrlRecurso(new URL(`${e.urlGlb}?v=otra`), 'glb'))
    const archivos = recursosDeEstacion(e)
    assert.equal(archivos[0]!.url, url)
    assert.equal(archivos.filter(r => r.extension === 'mp3').length, 2)
    await recursos()
    almacenes.get('angostura-assets-v1')!.delete(url)
    await abrir('angostura-assets-v1').put(e.urlGlb, new Response('modelo antiguo'))
    await assert.rejects(activarCatalogo(estaciones), /incompleta/)
  }
})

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
  Object.defineProperty(globalThis, 'caches', { configurable: true, value: {
    open: async (name: string) => abrir(name),
    match: async (key: string, options?: { cacheName?: string }) => {
      if (options?.cacheName) return almacenes.get(options.cacheName)?.get(key)?.clone()
      for (const almacen of almacenes.values()) if (almacen.has(key)) return almacen.get(key)!.clone()
    }
  } })
})
afterEach(() => {
  mock.restoreAll()
  if (descriptor) Object.defineProperty(globalThis, 'caches', descriptor)
  else Reflect.deleteProperty(globalThis, 'caches')
})
async function recursos(catalogo = estaciones) {
  for (const url of catalogo.flatMap(e => recursosDeEstacion(e).map(r => r.url))) {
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
  assert.deepEqual(await obtenerCatalogoPublicado(), estaciones)
  assert.deepEqual(await leerCatalogoLocal(), siguiente)
})

test('un catálogo publicado incompleto o HTTP fallido usa el estático; recursos parciales impiden activarlo', async () => {
  const fetch = mock.method(globalThis, 'fetch', async () => Response.json(estaciones.slice(1)))
  assert.deepEqual(await obtenerCatalogoPublicado(), estaciones)
  fetch.mock.mockImplementation(async () => new Response(null, { status: 503 }))
  assert.deepEqual(await obtenerCatalogoPublicado(), estaciones)
  await recursos()
  await abrir('angostura-assets-v1').put(estaciones[0]!.urlGlb, new Response('parcial', { status: 206 }))
  await assert.rejects(activarCatalogo(estaciones))
  assert.equal(almacenes.get('angostura-catalogo-v1')?.size ?? 0, 0)
})

test('un timeout de API vuelve al catálogo estático aunque exista una publicación local distinta', async () => {
  const anterior = estaciones.map(e => ({ ...e, nombre: `Publicado ${e.id}` }))
  await abrir('angostura-catalogo-v1').put('/__catalogo/actual', Response.json(anterior))
  mock.method(AbortSignal, 'timeout', (ms: number) => {
    assert.equal(ms, 3000)
    return AbortSignal.abort(new DOMException('Timeout', 'TimeoutError'))
  })
  mock.method(globalThis, 'fetch', async (_url, options) => {
    options?.signal?.throwIfAborted()
    throw new Error('El timeout debe cancelar la petición')
  })
  assert.deepEqual(await obtenerCatalogoPublicado(), estaciones)
  assert.deepEqual(await leerCatalogoLocal(), anterior)
})

test('un catálogo local corrupto utiliza las cuatro estaciones estáticas', async () => {
  await abrir('angostura-catalogo-v1').put('/__catalogo/actual', new Response('json roto'))
  assert.deepEqual(await leerCatalogoLocal(), estaciones)
})

test('migra los targets retirados en caché y API, sin sobrescribir targets propios del CMS', async () => {
  const antiguos = estaciones.map(e => ({ ...e, versionContenido: 1, urlMind: `https://assets.ambidiestro.dev/ar/targets_estacion${e.id}.mind` }))
  await abrir('angostura-catalogo-v1').put('/__catalogo/actual', Response.json(antiguos))
  mock.method(globalThis, 'fetch', async () => Response.json(antiguos))
  assert.deepEqual(await leerCatalogoLocal(), estaciones)
  assert.deepEqual(await obtenerCatalogoPublicado(), estaciones)
  const propio = [{ ...estaciones[0]!, versionContenido: 8, urlMind: 'https://assets.ambidiestro.dev/ar/target-personalizado.mind' }]
  assert.deepEqual(actualizarTargetsQr(propio), propio)
})
