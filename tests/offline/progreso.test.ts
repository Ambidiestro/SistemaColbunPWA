import assert from 'node:assert/strict'
import { test } from 'node:test'
import { obtenerSecuencia, puedeEntrar, tieneInsignia } from '../../shared/progreso.ts'

const ganada = { desafioId: 'pregunta-resuelta-v1' }

test('salir sin aviso exige la insignia del desafío actual, no una visita ni otra estación', () => {
  assert.equal(tieneInsignia(1, ganada.desafioId, {}), false)
  assert.equal(tieneInsignia(1, ganada.desafioId, { 2: ganada }), false)
  assert.equal(tieneInsignia(1, 'pregunta-v2', { 1: ganada }), false)
  assert.equal(tieneInsignia(1, undefined, { 1: ganada }), false)
  assert.equal(tieneInsignia(1, ganada.desafioId, { 1: ganada }), true)
})

test('solo la siguiente pendiente está disponible; cuatro insignias habilitan todas', () => {
  const insignias: Record<string, { desafioId: string }> = {}
  for (const siguiente of [1, 2, 3, 4]) {
    assert.equal(obtenerSecuencia(insignias).siguiente, siguiente)
    assert.deepEqual([1, 2, 3, 4].filter(id => puedeEntrar(id, insignias)), [siguiente])
    insignias[siguiente] = ganada
  }
  assert.equal(obtenerSecuencia(insignias).libre, true)
  assert.deepEqual([4, 2, 1, 3].filter(id => puedeEntrar(id, insignias)), [4, 2, 1, 3])
  for (const id of [0, 5, 1.5, NaN]) assert.equal(puedeEntrar(id, insignias), false)
})

test('insignias antiguas se conservan; huecos, valores vacíos e IDs extra no permiten saltar', () => {
  const anteriores = { 1: ganada, 3: ganada, 4: ganada, 5: ganada }
  assert.equal(obtenerSecuencia(anteriores).siguiente, 2)
  assert.equal(puedeEntrar(4, anteriores), false)
  assert.equal(obtenerSecuencia({ 1: { desafioId: '' }, 2: ganada }).siguiente, 1)
  assert.deepEqual(obtenerSecuencia().completadas, [])
})
