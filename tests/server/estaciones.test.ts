import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { PrismaClient } from '../../server/generated/prisma/client'
import { validarCatalogo, validarEdicion, validarIdEstacion } from '../../shared/catalogo.ts'
import { estaciones } from '../../shared/estaciones.ts'
import { editarEstacion, leerEstaciones } from '../../server/services/estaciones.ts'
import { crearDbDePrueba } from './fixture-metricas.mjs'

test('CMS rechaza campos adicionales, versiones obsoletas y recursos fuera de R2/ar', () => {
  const valido = { versionActual: 1, versionContenido: 2, nombre: ' Nuevo nombre ' }
  assert.equal(validarEdicion(valido).cambios.nombre, 'Nuevo nombre')
  for (const cambio of [
    { versionContenido: 1 }, { versionContenido: 0 }, { versionContenido: 2.1 }, { versionContenido: 2 ** 32 },
    { versionActual: '1' }, { nombre: '' }, { nombre: '<script>' }, { nombre: 'x'.repeat(121) },
    { id: 5 }, { uuid: 'no' }, { urlGlb: 'http://assets.ambidiestro.dev/ar/a.glb' },
    { urlGlb: 'https://otro.example/ar/a.glb' }, { urlGlb: 'https://assets.ambidiestro.dev/otro/a.glb' },
    { urlGlb: 'https://assets.ambidiestro.dev/ar/a.glb?token=secreto' }, { urlMind: estaciones[0]!.urlGlb }
  ]) assert.throws(() => validarEdicion({ ...valido, ...cambio }))
  for (const id of ['0', '5', '01', '1.0', ['1']]) assert.throws(() => validarIdEstacion(id))
  assert.throws(() => validarCatalogo(estaciones.slice(1)))
  assert.throws(() => validarCatalogo([estaciones[0], estaciones[0], estaciones[2], estaciones[3]]))
})

test('una publicación parcial conserva URLs y evita sobrescribir una edición concurrente', async () => {
  const fixture = crearDbDePrueba()
  fixture.catalogo.push(...estaciones.map(e => ({ ...e, versionContenido: 1 })))
  const db = fixture.db as unknown as PrismaClient
  const editar = (nombre: string) => editarEstacion(db, 1, validarEdicion({ versionActual: 1, versionContenido: 2, nombre }))
  const resultados = await Promise.allSettled([editar('Nombre A'), editar('Nombre B')])
  assert.equal(resultados.filter(r => r.status === 'fulfilled').length, 1)
  const rechazo = resultados.find(r => r.status === 'rejected') as PromiseRejectedResult
  assert.equal(rechazo.reason.statusCode, 409)
  const catalogo = await leerEstaciones(db)
  assert.equal(catalogo[0]!.urlGlb, estaciones[0]!.urlGlb)
  assert.equal(catalogo[0]!.versionContenido, 2)
  assert.equal(catalogo[1]!.versionContenido, 1)
  fixture.catalogo.length = 0
  await assert.rejects(editar('Ausente'), { statusCode: 404 })
})
