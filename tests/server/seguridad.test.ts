import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { crearHash, comprobarPassword } from '../../server/security/password.ts'
import { crearEstadoAdmin } from '../../server/security/estado-admin.ts'
import { validarDemografia, fechaEstadistica, rangosEdad } from '../../shared/demografia.ts'

test('scrypt verifica, usa sal aleatoria y rechaza entradas inválidas', async () => {
  const clave = 'Clave de prueba solamente 2026'
  const hash = await crearHash(clave)
  assert.equal(await comprobarPassword(hash, clave), true)
  assert.equal(await comprobarPassword(hash, 'incorrecta'), false)
  assert.equal(await comprobarPassword('hash-no-valido', clave), false)
  assert.equal(await comprobarPassword(hash, 'x'.repeat(257)), false)
  assert.notEqual(hash, await crearHash(clave))
  await assert.rejects(crearHash('corta'))
})

test('sesiones expiran, se revocan y no sobreviven a rotación de contraseña', () => {
  const estado = crearEstadoAdmin()
  estado.registrar('sesion', 'hash1', 100)
  assert.equal(estado.vigente('sesion', 'hash1', 200), true)
  assert.equal(estado.vigente('sesion', 'hash2', 200), false)
  estado.registrar('sesion', 'hash1', 100)
  assert.equal(estado.vigente('sesion', 'hash1', 3600100), false)
  estado.registrar('otra', 'hash1', 100)
  estado.revocar('otra')
  assert.equal(estado.vigente('otra', 'hash1', 200), false)
  assert.equal(crearEstadoAdmin().vigente('otra', 'hash1', 200), false)
})

test('limita intentos y verificaciones de contraseña concurrentes', () => {
  const estado = crearEstadoAdmin()
  assert.equal(estado.comenzarIntento(1), true)
  assert.equal(estado.comenzarIntento(2), false)
  estado.terminarIntento()
  for (let i = 0; i < 9; i++) {
    assert.equal(estado.comenzarIntento(2), true)
    estado.terminarIntento()
  }
  assert.equal(estado.comenzarIntento(3), false)
  assert.equal(estado.comenzarIntento(900001), true)
})

test('demografía admite únicamente grupos conocidos y rechaza identificadores o fecha del cliente', () => {
  const valido = { rangoEdad: 'DE_18_A_29', sexo: 'MUJER', comuna: 'QUILACO' }
  assert.deepEqual(validarDemografia(valido), valido)
  assert.deepEqual(validarDemografia({ rangoEdad: 'NO_INFORMADO', sexo: null, comuna: null }), { rangoEdad: 'NO_INFORMADO', sexo: null, comuna: null })
  for (const extra of ['uuid', 'eventId', 'deviceId', 'fecha', 'nombre']) assert.throws(() => validarDemografia({ ...valido, [extra]: 'dato' }))
  assert.throws(() => validarDemografia({ ...valido, rangoEdad: 25 }))
  assert.throws(() => validarDemografia({ ...valido, comuna: 'Nombre y dirección' }))
  assert.throws(() => validarDemografia({ ...valido, sexo: '<script>' }))
})

test('rangos de la interfaz coinciden exactamente con el ENUM de Prisma', () => {
  const esquema = readFileSync(new URL('../../prisma/schema.prisma', import.meta.url), 'utf8')
  const valores = esquema.match(/enum RangoEdad \{([^}]+)\}/)![1]!.trim().split(/\s+/).sort()
  assert.deepEqual(rangosEdad.map(r => r.value).sort(), valores)
  assert.match(esquema, /fecha\s+DateTime\s+@db.Date\b/)
})

test('el día se asigna en Chile sin almacenar la hora recibida', () => {
  assert.equal(fechaEstadistica(new Date('2026-10-17T02:59:00Z')).toISOString(), '2026-10-16T00:00:00.000Z')
  assert.equal(fechaEstadistica(new Date('2026-10-17T03:00:00Z')).toISOString(), '2026-10-17T00:00:00.000Z')
  assert.equal(fechaEstadistica(new Date('2026-07-17T03:30:00Z')).toISOString(), '2026-07-16T00:00:00.000Z')
})
