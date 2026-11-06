import { test } from 'node:test'
import assert from 'node:assert/strict'
import { activarGestos } from '../../lib/ar/gestos.ts'

test('gira con un dedo, pellizca con dos y limpia capturas/listeners al salir', () => {
  const canvas = new EventTarget() as HTMLCanvasElement
  Object.defineProperty(canvas, 'style', { value: { touchAction: '' } })
  const capturas = new Set<number>()
  canvas.hasPointerCapture = id => capturas.has(id)
  canvas.setPointerCapture = (id) => {
    capturas.add(id)
  }
  canvas.releasePointerCapture = (id) => {
    capturas.delete(id)
  }
  const giros: number[][] = []
  const movimientos: number[][] = []
  const zoom: number[] = []
  const abort = new AbortController()
  let activo = false
  let modo: 'girar' | 'mover' = 'girar'
  canvas.getBoundingClientRect = () => ({ width: 100, height: 200 } as DOMRect)
  activarGestos(canvas, {
    girar: (x, y) => giros.push([x, y]), acercar: n => zoom.push(n),
    mover: (x, y) => movimientos.push([x, y])
  }, abort.signal, () => activo, () => modo)
  const enviar = (tipo: string, id: number, x = 0, y = 0) => {
    canvas.dispatchEvent(Object.assign(new Event(tipo), { pointerId: id, clientX: x, clientY: y, pointerType: 'touch' }))
  }
  enviar('pointerdown', 1)
  assert.equal(capturas.size, 0)
  activo = true
  enviar('pointerdown', 1)
  enviar('pointermove', 1, 10, 0)
  assert.deepEqual(giros, [[10, 0]])
  enviar('pointerdown', 2, 20, 0)
  enviar('pointermove', 2, 30, 0)
  assert.deepEqual(zoom, [2])
  assert.deepEqual(movimientos, [[0.05, 0]])
  assert.equal(giros.length, 1)
  enviar('pointercancel', 2)
  assert.equal(capturas.has(2), false)
  modo = 'mover'
  enviar('pointermove', 1, 30, 10)
  assert.deepEqual(movimientos[1], [0.2, 0.05])
  assert.equal(giros.length, 1)
  abort.abort()
  assert.equal(capturas.size, 0)
  enviar('pointerdown', 1)
  enviar('pointermove', 1, 100, 100)
  assert.equal(giros.length, 1)
})
