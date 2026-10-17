import assert from 'node:assert/strict'
import { afterEach, mock, test } from 'node:test'
import { capturarCamara, leerRecursoAr, validarGlb, validarUrlAr } from '../../lib/ar/recursos.ts'

const originales = new Map(['navigator', 'caches'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]))
const definir = (key: string, value: unknown) => Object.defineProperty(globalThis, key, { configurable: true, value })
afterEach(() => {
  mock.restoreAll()
  for (const [key, descriptor] of originales) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor)
    else Reflect.deleteProperty(globalThis, key)
  }
})

function glb(json: object) {
  const text = JSON.stringify(json)
  const bytes = new TextEncoder().encode(text.padEnd(Math.ceil(text.length / 4) * 4, ' '))
  const buffer = new ArrayBuffer(20 + bytes.length)
  const view = new DataView(buffer)
  const cabecera = [0x46546C67, 2, buffer.byteLength, bytes.length, 0x4E4F534A]
  cabecera.forEach((value, index) => view.setUint32(index * 4, value, true))
  new Uint8Array(buffer, 20).set(bytes)
  return buffer
}

test('solo admite recursos del dominio, ruta y extensión autorizados', () => {
  assert.equal(validarUrlAr('https://assets.ambidiestro.dev/ar/1/modelo.glb', 'glb'), 'https://assets.ambidiestro.dev/ar/1/modelo.glb')
  for (const url of ['https://otro.test/ar/modelo.glb', 'https://assets.ambidiestro.dev/modelo.glb', 'https://assets.ambidiestro.dev/ar/target.mind']) {
    assert.throws(() => validarUrlAr(url, 'glb'))
  }
})

test('rechaza GLB inválidos, recursos externos y decodificadores no incluidos', () => {
  assert.doesNotThrow(() => validarGlb(glb({ asset: { version: '2.0' }, images: [{ bufferView: 0 }] })))
  assert.throws(() => validarGlb(new ArrayBuffer(30)))
  assert.throws(() => validarGlb(glb({ images: [{ uri: 'https://otro.test/textura.png' }] })))
  assert.throws(() => validarGlb(glb({ buffers: [{ uri: 'datos.bin' }] })))
  assert.throws(() => validarGlb(glb({ extensionsUsed: ['KHR_draco_mesh_compression'] })))
})

test('lee un GLB guardado sin utilizar la red', async () => {
  const buffer = glb({ asset: { version: '2.0' } })
  definir('caches', { open: async () => ({ match: async () => new Response(buffer) }) })
  const fetch = mock.method(globalThis, 'fetch', async () => {
    throw new Error('Sin conexión')
  })
  assert.deepEqual(await leerRecursoAr('https://assets.ambidiestro.dev/ar/1/modelo.glb', new AbortController().signal), buffer)
  assert.equal(fetch.mock.callCount(), 0)
})

test('apaga una cámara cuyo permiso llega después de salir del visor', async () => {
  const abort = new AbortController()
  let resolver!: (stream: MediaStream) => void
  const stop = mock.fn()
  definir('navigator', { mediaDevices: { getUserMedia: () => new Promise<MediaStream>((resolve) => {
    resolver = resolve
  }) } })
  const resultado = capturarCamara(abort.signal)
  abort.abort()
  resolver({ getTracks: () => [{ stop }] } as unknown as MediaStream)
  await assert.rejects(resultado, { name: 'AbortError' })
  assert.equal(stop.mock.callCount(), 1)
})

test('apaga todos los tracks al salir y no solicita cámara si ya se canceló', async () => {
  const abort = new AbortController()
  const stop = mock.fn()
  const getUserMedia = mock.fn(async (constraints?: MediaStreamConstraints) => {
    assert.equal(constraints?.audio, false)
    return { getTracks: () => [{ stop }, { stop }] }
  })
  definir('navigator', { mediaDevices: { getUserMedia } })
  await capturarCamara(abort.signal)
  abort.abort()
  assert.equal(stop.mock.callCount(), 2)
  await assert.rejects(capturarCamara(abort.signal), { name: 'AbortError' })
  assert.equal(getUserMedia.mock.callCount(), 1)
})
