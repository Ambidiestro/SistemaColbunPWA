import assert from 'node:assert/strict'
import { afterEach, test, mock } from 'node:test'
import { comprobarEspacio } from '../../lib/offline/almacenamiento.ts'

const originales = new Map(['navigator', 'caches', 'location'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]))
function entorno(disponible: number) {
  for (const [key, value] of Object.entries({
    navigator: { storage: { estimate: async () => ({ quota: disponible, usage: 0 }) } },
    caches: { match: async () => undefined },
    location: { origin: 'https://web2.ambidiestro.dev' }
  })) Object.defineProperty(globalThis, key, { value, configurable: true })
}
afterEach(() => {
  mock.restoreAll()
  for (const [key, descriptor] of originales) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor)
    else Reflect.deleteProperty(globalThis, key)
  }
})

test('si los recursos ya están guardados no consulta HEAD ni necesita conexión', async () => {
  entorno(100_000_000)
  Object.defineProperty(globalThis, 'caches', { configurable: true, value: {
    match: async () => new Response(new Uint8Array([1, 2]), { headers: { 'content-type': 'application/octet-stream' } })
  } })
  const fetch = mock.method(globalThis, 'fetch', async () => {
    throw new Error('Sin conexión')
  })
  assert.equal((await comprobarEspacio([recurso])).necesario, 0)
  assert.equal(fetch.mock.callCount(), 0)
})
const recurso = { url: 'https://assets.ambidiestro.dev/ar/pez.glb', cache: 'angostura-assets-v1' }

test('estima una sola vez el modelo compartido y reserva margen', async () => {
  entorno(100_000_000)
  const fetch = mock.method(globalThis, 'fetch', async () => new Response(null, { headers: { 'content-length': '1000000' } }))
  const result = await comprobarEspacio([recurso, recurso, recurso, recurso])
  assert.equal(fetch.mock.callCount(), 1)
  assert.ok(result.necesario! > 1_000_000)
})
test('rechaza falta de espacio antes de descargar cuerpos', async () => {
  entorno(100)
  mock.method(globalThis, 'fetch', async (_url, options) => {
    assert.equal(options?.method, 'HEAD')
    return new Response(null, { headers: { 'content-length': '1000000' } })
  })
  await assert.rejects(comprobarEspacio([recurso]), /espacio suficiente/)
})
test('un target inexistente impide preparar el recorrido', async () => {
  entorno(100_000_000)
  mock.method(globalThis, 'fetch', async () => new Response(null, { status: 404 }))
  await assert.rejects(comprobarEspacio([recurso]), /HTTP 404/)
})
test('no inventa un tamaño si HEAD no está soportado', async () => {
  entorno(100_000_000)
  mock.method(globalThis, 'fetch', async () => new Response(null, { status: 405 }))
  assert.equal((await comprobarEspacio([recurso])).necesario, null)
})
