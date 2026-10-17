import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { randomBytes } from 'node:crypto'
import { setTimeout as esperar } from 'node:timers/promises'
import { crearHash } from '../../server/security/password.ts'

// Instancia aislada del build, secretos efímeros y ninguna base de datos real.
const reserva = createServer()
await new Promise(resolve => reserva.listen(0, '127.0.0.1', resolve))
const puerto = reserva.address().port
await new Promise(resolve => reserva.close(resolve))
const origen = `http://127.0.0.1:${puerto}`
const clave = randomBytes(24).toString('base64url')
const proceso = spawn(process.execPath, ['.output/server/index.mjs'], {
  env: {
    ...process.env, NODE_ENV: 'production', NITRO_PORT: String(puerto), NITRO_HOST: '127.0.0.1',
    APP_ORIGIN: origen, DATABASE_URL: '', ADMIN_PASSWORD_HASH: await crearHash(clave),
    ADMIN_SESSION_SECRET: randomBytes(48).toString('base64url')
  }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true
})
let logs = ''
proceso.stdout.on('data', (chunk) => {
  logs += chunk
})
proceso.stderr.on('data', (chunk) => {
  logs += chunk
})
const post = (ruta, datos, headers = {}) => fetch(origen + ruta, {
  method: 'POST', headers: { 'origin': origen, 'content-type': 'application/json', ...headers }, body: JSON.stringify(datos)
})
try {
  let listo = false
  for (let intento = 0; intento < 100; intento++) {
    try {
      listo = (await fetch(origen)).ok
    } catch { /* Inicio de Nitro. */ }
    if (listo) break
    await esperar(100)
  }
  assert.ok(listo, 'Nitro debe iniciar')
  for (const ruta of ['/api/admin', '/api/admin/metricas', '/api/admin/session', '/api/admin/session?x=1', '/api/%61dmin/session', '/api//admin/session']) {
    const r = await fetch(origen + ruta)
    assert.ok([401, 404].includes(r.status), `${ruta} no debe permitir acceso público`)
  }
  assert.equal((await fetch(origen + '/api/admin/session', { headers: { cookie: '__Host-angostura-admin=falsa' } })).status, 401)
  assert.equal((await post('/api/auth/login', { password: clave }, { origin: 'https://otro.example' })).status, 403)
  assert.equal((await post('/api/auth/login', { password: 'incorrecta' })).status, 401)
  assert.equal((await post('/api/auth/login', { password: clave, role: 'admin' })).status, 400)
  assert.equal((await post('/api/auth/login', { password: 'x'.repeat(3000) })).status, 413)
  const login = await post('/api/auth/login', { password: clave })
  assert.equal(login.status, 200)
  const setCookie = login.headers.getSetCookie().filter(c => c.startsWith('__Host-angostura-admin=')).at(-1)
  for (const atributo of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/']) assert.ok(setCookie.includes(atributo), atributo)
  assert.ok(!setCookie.includes('Domain='))
  const cookie = setCookie.split(';')[0]
  const autenticado = await fetch(origen + '/api/admin/session', { headers: { cookie } })
  assert.equal(autenticado.status, 200)
  assert.equal(autenticado.headers.get('cache-control'), 'no-store')
  assert.equal((await fetch(origen + '/api/admin/metricas?tamanoPagina=51', { headers: { cookie } })).status, 400)
  assert.equal((await fetch(origen + '/api/admin/metricas', { headers: { cookie } })).status, 503)
  assert.equal((await fetch(origen + '/api/admin/session', { headers: { 'x-__host-angostura-admin-session': cookie.split('=').slice(1).join('=') } })).status, 401)
  assert.equal((await post('/api/auth/logout', {}, { cookie, origin: 'https://otro.example' })).status, 403)
  assert.equal((await post('/api/auth/logout', {}, { cookie })).status, 204)
  assert.equal((await fetch(origen + '/api/admin/session', { headers: { cookie } })).status, 401, 'logout debe revocar también la cookie copiada')
  const datos = { rangoEdad: 'DE_18_A_29', sexo: 'MUJER', comuna: 'QUILACO' }
  assert.equal((await post('/api/telemetry/demografia', { ...datos, uuid: 'no-admitido' })).status, 400)
  assert.equal((await post('/api/telemetry/demografia', { ...datos, rangoEdad: 25 })).status, 400)
  assert.equal((await post('/api/telemetry/demografia', datos)).status, 503)
  for (let i = 0; i < 8; i++) assert.equal((await post('/api/auth/login', { password: 'incorrecta' })).status, 401)
  assert.equal((await post('/api/auth/login', { password: clave })).status, 429)
  assert.doesNotMatch(logs, /uncaughtException|unhandledRejection/)
  console.log('HTTP OK: cookie segura, 401, CSRF, revocación, límites y contrato demográfico; MySQL real no probado.')
} finally {
  proceso.kill()
}
