import assert from 'node:assert/strict'
import { afterEach, beforeEach, mock, test } from 'node:test'
import { usePaquetesOffline } from '../../lib/offline/paquetes.ts'
import { narracionesDeEstacion } from '../../shared/narraciones.ts'

const estaciones = [1, 2, 3, 4].map(id => ({
  id,
  urlGlb: `https://assets.ambidiestro.dev/ar/${id}/pez.glb`,
  urlMind: `https://assets.ambidiestro.dev/ar/${id}/target_v1.mind`
}))
const binario = () => new Response(new Uint8Array([1, 2, 3]), {
  headers: { 'content-type': 'application/octet-stream', 'content-length': '3' }
})
const narracion = {
  id: 'introduccion-v1', estacionId: 1, urlGlb: estaciones[0]!.urlGlb,
  titulo: 'Prueba', transcripcion: 'Texto de prueba.',
  urlAudio: 'https://assets.ambidiestro.dev/ar/audio/quibar-e1-intro-v1.mp3'
}
const almacen = new Map<string, Response>()
const originales = new Map(['window', 'isSecureContext', 'caches'].map(key => [
  key, Object.getOwnPropertyDescriptor(globalThis, key)
]))
const cache = {
  match: async (url: string) => almacen.get(url)?.clone(),
  put: async (url: string, response: Response) => {
    const body = await response.arrayBuffer()
    almacen.set(url, new Response(body, { status: response.status, headers: response.headers }))
  },
  delete: async (url: string) => almacen.delete(url)
}

beforeEach(() => {
  almacen.clear()
  for (const [key, value] of Object.entries({
    window: {}, isSecureContext: true,
    caches: { open: async (name: string) => {
      assert.equal(name, 'angostura-assets-v1')
      return cache
    } }
  })) {
    Object.defineProperty(globalThis, key, { configurable: true, value })
  }
})

afterEach(() => {
  mock.restoreAll()
  for (const [key, descriptor] of originales) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor)
    else Reflect.deleteProperty(globalThis, key)
  }
})

test('descarga las cuatro estaciones y reutiliza los ocho archivos sin red', async () => {
  const request = mock.method(globalThis, 'fetch', async () => binario())
  const paquetes = usePaquetesOffline()
  assert.equal(await paquetes.descargar(estaciones), true)
  assert.equal(paquetes.listo.value, true)
  assert.equal(paquetes.progreso.value, 100)
  assert.equal(almacen.size, 8)
  assert.equal(request.mock.callCount(), 8)

  request.mock.mockImplementation(async () => {
    throw new Error('Sin conexión')
  })
  assert.equal(await paquetes.verificar(estaciones), true)
  assert.equal(await paquetes.descargar(estaciones), true)
  assert.ok(paquetes.archivos.value.every(a => a.estado === 'existente'))
  assert.equal(request.mock.callCount(), 8)

  almacen.delete(estaciones[0]!.urlMind)
  assert.equal(await paquetes.verificar(estaciones), false)
  assert.equal(paquetes.listo.value, false)
})

test('el paquete de Quibar exige audio completo y luego funciona sin red', async () => {
  let parcial = true
  const request = mock.method(globalThis, 'fetch', async (url: string, opciones?: RequestInit) => {
    assert.equal(opciones?.credentials, 'omit')
    if (url.endsWith('.mp3')) return parcial
      ? new Response(new Uint8Array([1]), { status: 206 })
      : new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'audio/mpeg' } })
    return binario()
  })
  const paquetes = usePaquetesOffline([narracion])
  assert.equal(await paquetes.descargar([estaciones[0]!]), false)
  assert.equal(paquetes.listo.value, false)
  parcial = false
  assert.equal(await paquetes.descargar([estaciones[0]!]), true)
  assert.equal(almacen.size, 3)
  request.mock.mockImplementation(async () => {
    throw new Error('Sin red')
  })
  assert.equal(await paquetes.descargar([estaciones[0]!]), true)
  almacen.delete(narracion.urlAudio)
  assert.equal(await paquetes.verificar([estaciones[0]!]), false)
})

test('una guía no se aplica a otro GLB y rechaza URLs externas o etapas duplicadas', () => {
  assert.deepEqual(narracionesDeEstacion({ ...estaciones[0]!, urlGlb: 'https://assets.ambidiestro.dev/ar/otro.glb' }, [narracion]), [])
  assert.throws(() => narracionesDeEstacion(estaciones[0]!, [{ ...narracion, urlAudio: 'https://otro.example/voz.mp3' }]))
  assert.throws(() => narracionesDeEstacion(estaciones[0]!, [narracion, { ...narracion, id: 'duplicada' }]))
})

test('conserva una descarga parcial y reintenta solo lo pendiente', async () => {
  let llamadas = 0
  mock.method(globalThis, 'fetch', async () => {
    if (++llamadas === 2) throw new Error('Sin conexión')
    return binario()
  })
  const paquetes = usePaquetesOffline()
  assert.equal(await paquetes.descargar(estaciones.slice(0, 1)), false)
  assert.equal(almacen.size, 1)
  assert.equal(paquetes.listo.value, false)
  assert.equal(await paquetes.descargar(estaciones.slice(0, 1)), true)
  assert.equal(llamadas, 3)
  assert.deepEqual(paquetes.archivos.value.map(a => a.estado), ['existente', 'guardado'])
})

test('el catálogo con un pez compartido descarga cinco archivos únicos', async () => {
  const request = mock.method(globalThis, 'fetch', async () => binario())
  const compartidas = estaciones.map(e => ({ ...e, urlGlb: estaciones[0]!.urlGlb }))
  const paquetes = usePaquetesOffline()
  assert.equal(await paquetes.descargar(compartidas), true)
  assert.equal(request.mock.callCount(), 5)
  assert.equal(almacen.size, 5)
  almacen.delete(compartidas[2]!.urlMind)
  assert.equal(await paquetes.verificar([compartidas[2]!]), false)
  assert.equal(await paquetes.verificar([compartidas[0]!]), true)
})

test('rechaza respuestas parciales y páginas de error HTML', async () => {
  mock.method(globalThis, 'fetch', async (url: string) => url.endsWith('.glb')
    ? new Response('parcial', { status: 206 })
    : new Response('<html>Error</html>', { headers: { 'content-type': 'text/html' } }))
  const paquetes = usePaquetesOffline()
  assert.equal(await paquetes.descargar(estaciones.slice(0, 1)), false)
  assert.equal(almacen.size, 0)
  assert.ok(paquetes.archivos.value.every(a => a.estado === 'error'))
})

test('un fallo de cuota nunca marca archivos como disponibles', async () => {
  mock.method(globalThis, 'fetch', async () => binario())
  mock.method(cache, 'put', async () => {
    throw new DOMException('Sin espacio', 'QuotaExceededError')
  })
  const paquetes = usePaquetesOffline()
  assert.equal(await paquetes.descargar(estaciones.slice(0, 1)), false)
  assert.equal(paquetes.listo.value, false)
  assert.equal(paquetes.progreso.value, 0)
  assert.equal(paquetes.error.value, 'Sin espacio')
})

test('valida todo el catálogo antes de descargar y rechaza una lista vacía', async () => {
  const request = mock.method(globalThis, 'fetch', async () => binario())
  const paquetes = usePaquetesOffline()
  assert.equal(await paquetes.descargar([]), false)
  assert.equal(await paquetes.descargar([
    estaciones[0]!, { ...estaciones[1]!, urlMind: 'https://otro.example/ar/target.mind' }
  ]), false)
  assert.equal(request.mock.callCount(), 0)
  assert.equal(paquetes.listo.value, false)
})
