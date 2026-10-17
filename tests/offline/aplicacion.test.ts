import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { verificarAplicacionOffline } from '../../lib/offline/aplicacion.ts'

const originales = new Map(['navigator', 'caches', 'isSecureContext'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]))
function entorno(ok: boolean) {
  const controller = { postMessage: (_message: unknown, ports: MessagePort[]) => ports[0]!.postMessage({ ok }) }
  for (const [key, value] of Object.entries({ navigator: { serviceWorker: { controller } }, caches: {}, isSecureContext: true })) {
    Object.defineProperty(globalThis, key, { value, configurable: true })
  }
}
afterEach(() => {
  for (const [key, descriptor] of originales) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor)
    else Reflect.deleteProperty(globalThis, key)
  }
})
test('acepta la aplicación solo cuando el SW confirma su precache completo', async () => {
  entorno(true)
  await assert.doesNotReject(verificarAplicacionOffline())
})
test('tener un SW activo no basta si falta parte de la aplicación', async () => {
  entorno(false)
  await assert.rejects(verificarAplicacionOffline(), /Faltan archivos/)
})
test('rechaza un origen sin contexto seguro', async () => {
  entorno(true)
  Object.defineProperty(globalThis, 'isSecureContext', { configurable: true, value: false })
  await assert.rejects(verificarAplicacionOffline(), /HTTPS/)
})
