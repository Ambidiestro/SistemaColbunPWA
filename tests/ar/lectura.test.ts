import { test } from 'node:test'
import assert from 'node:assert/strict'
import { duracionLectura, posicionLectura, progresoLectura, fotogramaQuibar } from '../../lib/ar/lectura.ts'

test('Quibar gesticula solo durante reproducción y respeta pausa/movimiento reducido', () => {
  const frames = new Set(Array.from({ length: 60 }, (_, i) => fotogramaQuibar(i / 12, true)))
  assert.deepEqual([...frames].sort(), [0, 1, 2, 3])
  for (const tiempo of [0.2, 1.6, 4.7, Infinity, NaN]) {
    assert.equal(fotogramaQuibar(tiempo, false), 0)
    assert.equal(fotogramaQuibar(tiempo, true, true), 0)
  }
  assert.equal(fotogramaQuibar(0.2, true), fotogramaQuibar(0.2, true))
})

test('el relato usa el tiempo absoluto del audio: pausa, búsqueda y repetición', () => {
  const pausa = progresoLectura(12, 40)
  assert.equal(pausa, 0.3)
  assert.equal(progresoLectura(12, 40), pausa)
  assert.equal(progresoLectura(30, 40), 0.75)
  assert.equal(progresoLectura(4, 40), 0.1)
  assert.equal(progresoLectura(0, 40), 0)
  assert.equal(progresoLectura(41, 40), 1)
  for (const duracion of [0, NaN, Infinity, -2]) assert.equal(progresoLectura(12, duracion), 0)
})

test('el texto completo cruza la ventana aun con texto largo o pantalla pequeña', () => {
  for (const [ventana, texto] of [[240, 800], [350, 150], [40, 200]]) {
    const inicio = posicionLectura(0, ventana!, texto!)
    const mitad = posicionLectura(0.5, ventana!, texto!)
    const final = posicionLectura(1, ventana!, texto!)
    assert.ok(inicio >= 0)
    assert.ok(mitad < inicio)
    assert.equal(final + texto!, 0)
  }
  assert.ok(duracionLectura('palabra '.repeat(150)) > 60)
  assert.equal(duracionLectura('Hola'), 12)
})
