import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import { beforeEach, afterEach, mock, test } from 'node:test'
import { abrirDb, leerPasaporte, modificarPasaporte, pendientes, pasaporteVacio } from '../../lib/offline/db.ts'
import { guardarProgresoLocal, reiniciarPasaporteLocal, responderDesafioLocal } from '../../lib/offline/pasaporte.ts'
import { desafios } from '../../shared/desafios.ts'
import { intentarSincronizar } from '../../lib/offline/sync.ts'
import { validarLote } from '../../shared/telemetria.ts'
import { obtenerSecuencia, puedeEntrar } from '../../shared/progreso.ts'

let ahora = Date.now()
beforeEach(async () => {
  ahora += 1_000_000
  mock.method(Date, 'now', () => ahora)
  const db = await abrirDb()
  await new Promise<void>((resolve) => {
    const tx = db.transaction(['pasaporte', 'telemetria'], 'readwrite')
    tx.objectStore('pasaporte').clear()
    tx.objectStore('telemetria').clear()
    tx.oncomplete = () => resolve()
  })
})
afterEach(() => mock.restoreAll())

test('persiste UUID, visita y trivia; redetectar no duplica eventos', async () => {
  assert.equal((await leerPasaporte()).uuid, null)
  const inicial = await guardarProgresoLocal(1, { opcionId: 'B' })
  await guardarProgresoLocal(1, { opcionId: 'B' })
  const guardado = await leerPasaporte()
  assert.equal(guardado.uuid, inicial.uuid)
  assert.deepEqual(guardado.estacionesVisitadas, [1])
  assert.deepEqual(guardado.respuestasTrivias, { 1: { opcionId: 'B' } })
  assert.equal((await pendientes()).length, 2)
})
test('escrituras simultáneas en navegación libre conservan ambas estaciones', async () => {
  await modificarPasaporte(pasaporte => ({
    pasaporte: { ...pasaporte, insignias: Object.fromEntries([1, 2, 3, 4].map(id => [id, { desafioId: desafios[id]!.id }])) }, eventos: []
  }))
  await Promise.all([guardarProgresoLocal(1), guardarProgresoLocal(2)])
  assert.deepEqual((await leerPasaporte()).estacionesVisitadas.sort(), [1, 2])
  assert.equal((await pendientes()).length, 2)
})
test('fallo al encolar revierte también el progreso', async () => {
  mock.method(crypto, 'randomUUID', () => '11111111-1111-4111-8111-111111111111')
  await guardarProgresoLocal(1)
  await modificarPasaporte(pasaporte => ({ pasaporte: { ...pasaporte, insignias: { 1: { desafioId: desafios[1]!.id } } }, eventos: [] }))
  await assert.rejects(guardarProgresoLocal(2))
  assert.deepEqual((await leerPasaporte()).estacionesVisitadas, [1])
  assert.equal((await pendientes()).length, 1)
})
test('reiniciar cambia la identidad local en la próxima interacción y conserva la cola', async () => {
  const anterior = await guardarProgresoLocal(1)
  await reiniciarPasaporteLocal()
  assert.deepEqual(await leerPasaporte(), pasaporteVacio())
  const nuevo = await guardarProgresoLocal(1)
  assert.notEqual(nuevo.uuid, anterior.uuid)
  assert.equal((await pendientes()).length, 2)
})
test('reintenta sin perder IDs y nunca transmite el UUID del visitante', async () => {
  const pasaporte = await guardarProgresoLocal(1)
  const ids = (await pendientes()).map(e => e.eventId)
  const fetch = mock.method(globalThis, 'fetch', async () => {
    throw new Error('Sin red')
  })
  assert.ok((await intentarSincronizar()).error)
  assert.deepEqual((await pendientes()).map(e => e.eventId), ids)
  ahora += 600_000
  fetch.mock.mockImplementation(async (url, options) => {
    assert.equal(url, '/api/telemetry/sync')
    assert.equal(options?.credentials, 'omit')
    assert.ok(!String(options?.body).includes(pasaporte.uuid!))
    const body = JSON.parse(String(options?.body))
    assert.deepEqual(validarLote(body).map(e => e.eventId), ids)
    return Response.json({ accepted: ids })
  })
  assert.equal((await intentarSincronizar()).enviados, 1)
  assert.equal((await pendientes()).length, 0)
})
test('servidor 503 mantiene los eventos para el siguiente intento', async () => {
  await guardarProgresoLocal(1)
  mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }))
  assert.ok((await intentarSincronizar()).error)
  assert.equal((await pendientes()).length, 1)
})
test('confirmación inválida no elimina ningún evento', async () => {
  await guardarProgresoLocal(1)
  mock.method(globalThis, 'fetch', async () => Response.json({ accepted: [crypto.randomUUID()] }))
  assert.ok((await intentarSincronizar()).error)
  assert.equal((await pendientes()).length, 1)
})
test('envía lotes de hasta 50 y evita sincronizaciones simultáneas en la pestaña', async () => {
  await modificarPasaporte(actual => ({ pasaporte: actual, eventos: Array.from({ length: 120 }, () => ({ tipo: 'estacion_visitada', estacionId: 1 })) }))
  const tamanos: number[] = []
  mock.method(globalThis, 'fetch', async (_url, options) => {
    const lote = validarLote(JSON.parse(String(options?.body)))
    tamanos.push(lote.length)
    return Response.json({ accepted: lote.map(e => e.eventId) })
  })
  const primera = intentarSincronizar()
  assert.equal(primera, intentarSincronizar())
  assert.equal((await primera).enviados, 120)
  assert.deepEqual(tamanos, [50, 50, 20])
})
test('contrato del servidor excluye UUID, demografía, texto libre y estaciones inválidas', () => {
  const evento = { eventId: crypto.randomUUID(), datos: { tipo: 'estacion_visitada', estacionId: 1 } }
  assert.equal(validarLote({ eventos: [evento] }).length, 1)
  for (const datos of [
    { ...evento.datos, uuid: crypto.randomUUID() },
    { ...evento.datos, comuna: 'Colbún' },
    { ...evento.datos, estacionId: 5 },
    { tipo: 'trivia_respondida', estacionId: 1, opcionId: 'Nombre personal' }
  ]) assert.throws(() => validarLote({ eventos: [{ ...evento, datos }] }))
  assert.throws(() => validarLote({ eventos: [evento, evento] }))
})

test('trivia exige visita, valida la opción, permite reintento y otorga una sola insignia', async () => {
  await assert.rejects(responderDesafioLocal(1, 'B'), /Escanea/)
  await guardarProgresoLocal(1)
  assert.throws(() => responderDesafioLocal(1, 'D'), /disponible/)
  const incorrecta = await responderDesafioLocal(1, 'A')
  assert.deepEqual(incorrecta.insignias, {})
  assert.equal(incorrecta.respuestasTrivias[1]?.correcta, false)
  await responderDesafioLocal(1, 'A')
  const correcta = await responderDesafioLocal(1, 'B')
  assert.equal(correcta.insignias[1]?.desafioId, desafios[1]!.id)
  await responderDesafioLocal(1, 'A')
  assert.equal((await leerPasaporte()).respuestasTrivias[1]?.opcionId, 'B')
  assert.equal((await pendientes()).length, 3)
  await reiniciarPasaporteLocal()
  assert.deepEqual((await leerPasaporte()).insignias, {})
  assert.equal((await pendientes()).length, 3)
})

test('una cola fallida revierte también la insignia; el pasaporte antiguo conserva visitas', async () => {
  const db = await abrirDb()
  await new Promise<void>((resolve) => {
    const tx = db.transaction('pasaporte', 'readwrite')
    tx.objectStore('pasaporte').put({ uuid: crypto.randomUUID(), estacionesVisitadas: [1], respuestasTrivias: { 1: { opcionId: 'B' } } }, 'actual')
    tx.oncomplete = () => resolve()
  })
  assert.deepEqual((await leerPasaporte()).insignias, {})
  assert.deepEqual((await leerPasaporte()).estacionesVisitadas, [1])
  mock.method(crypto, 'randomUUID', () => '11111111-1111-4111-8111-111111111111')
  await responderDesafioLocal(1, 'A')
  await assert.rejects(responderDesafioLocal(1, 'B'))
  assert.deepEqual((await leerPasaporte()).insignias, {})
  assert.equal((await leerPasaporte()).respuestasTrivias[1]?.correcta, false)
})

test('la secuencia exige aciertos persistidos y no genera eventos por saltos bloqueados', async () => {
  await assert.rejects(guardarProgresoLocal(3), /Continúa en la estación 1/)
  assert.equal((await pendientes()).length, 0)
  await guardarProgresoLocal(1)
  await responderDesafioLocal(1, 'A')
  await assert.rejects(guardarProgresoLocal(2), /Continúa en la estación 1/)
  for (const id of [1, 2, 3, 4]) {
    if (id !== 1) await guardarProgresoLocal(id)
    await responderDesafioLocal(id, desafios[id]!.correcta)
    // Releer de IndexedDB, como al reiniciar la aplicación.
    assert.equal(obtenerSecuencia((await leerPasaporte()).insignias).siguiente, id < 4 ? id + 1 : null)
  }
  for (const id of [4, 1, 3, 2]) await guardarProgresoLocal(id)
  const antes = (await pendientes()).length
  await reiniciarPasaporteLocal()
  assert.equal(puedeEntrar(2, (await leerPasaporte()).insignias), false)
  await assert.rejects(guardarProgresoLocal(4), /Continúa en la estación 1/)
  assert.equal((await pendientes()).length, antes)
})
