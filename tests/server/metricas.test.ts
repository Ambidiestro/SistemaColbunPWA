import { test } from 'node:test'
import assert from 'node:assert/strict'
import { consultarMetricas, validarPagina } from '../../server/services/metricas.ts'
import { sembrarEstaciones } from '../../server/services/seed-estaciones.ts'
import type { PrismaClient } from '../../server/generated/prisma/client'
import { crearDbDePrueba } from './fixture-metricas.mjs'

test('paginación rechaza arrays, inyección, tamaños excesivos y valores no enteros', () => {
  assert.deepEqual(validarPagina({}), { pagina: 1, tamanoPagina: 20 })
  assert.deepEqual(validarPagina({ pagina: '2', tamanoPagina: '50' }), { pagina: 2, tamanoPagina: 50 })
  for (const pagina of ['0', '-1', '1.5', '1e2', '1 OR 1=1', ['1', '2'], '1000001']) assert.throws(() => validarPagina({ pagina }))
  assert.throws(() => validarPagina({ tamanoPagina: '51' }))
  assert.throws(() => validarPagina({ uuid: 'extra' }))
})

test('resumen cuenta todo el conjunto, pagina filas y distingue visitas de trivias', async () => {
  const { db, catalogo, consultas } = crearDbDePrueba(23)
  catalogo.push({ id: 1, nombre: 'Nombre editado' })
  const resultado = await consultarMetricas(db as unknown as PrismaClient, { pagina: 2, tamanoPagina: 20 })
  assert.equal(resultado.totalRespuestas, 23)
  assert.equal(resultado.filas.length, 3)
  assert.deepEqual(resultado.filas.map(f => f.id), [3, 2, 1])
  assert.equal(resultado.filas[0]?.fecha, '2026-10-17')
  assert.equal(resultado.totalVisitasEstaciones, 6)
  assert.deepEqual(resultado.estacionesMasVisitadas, [{ id: 1, nombre: 'Nombre editado', total: 3 }])
  assert.equal(resultado.porRangoEdad.reduce((a, g) => a + g.total, 0), 23)
  assert.equal(resultado.porSexo.find(g => g.valor === null)?.total, 8)
  assert.equal(resultado.topComunas[0]?.total, 11)
  assert.ok(resultado.topComunas.every(g => g.valor !== null))
  assert.equal(consultas.find(([tipo]) => tipo === 'transaction')?.[1].isolationLevel, 'RepeatableRead')
})

test('base vacía y empates no inventan una estación ganadora', async () => {
  const fixture = crearDbDePrueba(0)
  fixture.eventos.length = 0
  const vacio = await consultarMetricas(fixture.db as unknown as PrismaClient, { pagina: 99, tamanoPagina: 20 })
  assert.deepEqual(vacio.filas, [])
  assert.deepEqual(vacio.estacionesMasVisitadas, [])
  assert.equal(vacio.pagina, 1)
  fixture.eventos.push({ tipo: 'estacion_visitada', estacionId: 2 }, { tipo: 'estacion_visitada', estacionId: 4 })
  const empate = await consultarMetricas(fixture.db as unknown as PrismaClient, { pagina: 99, tamanoPagina: 20 })
  assert.deepEqual(empate.estacionesMasVisitadas.map(e => e.id), [2, 4])
})

test('seed llena una tabla vacía una vez y preserva nombres/URLs editados', async () => {
  const { db, catalogo } = crearDbDePrueba()
  assert.equal((await sembrarEstaciones(db as unknown as PrismaClient)).count, 4)
  assert.deepEqual(catalogo.map(e => e.id), [1, 2, 3, 4])
  assert.equal(catalogo[3].urlMind, 'https://assets.ambidiestro.dev/ar/targets_estacion4_qr.mind')
  catalogo[0].nombre = 'Contenido personalizado'
  catalogo[0].urlGlb = 'https://assets.ambidiestro.dev/ar/nuevo-v2.glb'
  assert.equal((await sembrarEstaciones(db as unknown as PrismaClient)).count, 0)
  assert.equal(catalogo[0].nombre, 'Contenido personalizado')
  assert.equal(catalogo[0].urlGlb, 'https://assets.ambidiestro.dev/ar/nuevo-v2.glb')
})

test('seed tampoco completa ni modifica un catálogo parcial existente', async () => {
  const { db, catalogo } = crearDbDePrueba()
  catalogo.push({ id: 2, nombre: 'Ya configurada' })
  assert.equal((await sembrarEstaciones(db as unknown as PrismaClient)).count, 0)
  assert.equal(catalogo.length, 1)
})
