// Ejecutar contra servidor-dashboard.mjs: instancia local con catálogo sintético.
import assert from 'node:assert/strict'

const origen = 'http://127.0.0.1:3107'
const ruta = `${origen}/api/admin/estaciones/1`
const headers = { 'origin': origen, 'content-type': 'application/json' }
const cambio = { nombre: 'Estación 1 · prueba CMS', versionActual: 1, versionContenido: 2 }
assert.equal((await fetch(ruta, { method: 'PATCH', headers, body: JSON.stringify(cambio) })).status, 401)
const login = await fetch(`${origen}/api/auth/login`, { method: 'POST', headers, body: JSON.stringify({ password: 'Solo-prueba-local-dashboard-2026' }) })
assert.equal(login.status, 200)
const cookie = login.headers.getSetCookie().filter(c => c.startsWith('__Host-angostura-admin=')).at(-1).split(';')[0]
const patch = (body, origenPeticion = origen) => fetch(ruta, { method: 'PATCH', headers: { ...headers, cookie, origin: origenPeticion }, body: JSON.stringify(body) })
assert.equal((await patch(cambio, 'https://otro.example')).status, 403)
assert.equal((await patch({ ...cambio, uuid: 'no-admitido' })).status, 400)
assert.equal((await patch({ ...cambio, urlGlb: 'https://otro.example/ar/a.glb' })).status, 400)
const publicado = await patch(cambio)
assert.equal(publicado.status, 200)
assert.equal((await publicado.json()).versionContenido, 2)
assert.equal((await patch(cambio)).status, 409)
const catalogo = await fetch(`${origen}/api/estaciones`)
assert.equal(catalogo.headers.get('cache-control'), 'no-store')
assert.equal((await catalogo.json())[0].nombre, cambio.nombre)
const privado = await fetch(`${origen}/api/admin/estaciones`, { headers: { cookie } })
assert.equal(privado.status, 200)
assert.equal((await privado.json()).length, 4)
await fetch(`${origen}/api/auth/logout`, { method: 'POST', headers: { ...headers, cookie }, body: '{}' })
assert.equal((await patch({ ...cambio, versionActual: 2, versionContenido: 3 })).status, 401)
console.log('CMS HTTP OK: 401, CSRF 403, validación 400, publicación, conflicto 409 y catálogo público; cliente MySQL simulado.')
