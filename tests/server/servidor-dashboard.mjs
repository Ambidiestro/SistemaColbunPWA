// Solo revisión local: adaptador simulado en memoria, sin conexión ni datos reales.
import { randomBytes } from 'node:crypto'
import { crearHash } from '../../server/security/password.ts'
import { crearDbDePrueba } from './fixture-metricas.mjs'

process.env.NITRO_HOST = '127.0.0.1'
process.env.NITRO_PORT ||= '3107'
process.env.APP_ORIGIN = `http://127.0.0.1:${process.env.NITRO_PORT}`
process.env.DATABASE_URL = 'mysql://fixture.invalid:3306/sintetica'
process.env.ADMIN_PASSWORD_HASH = await crearHash('Solo-prueba-local-dashboard-2026')
process.env.ADMIN_SESSION_SECRET = randomBytes(48).toString('base64url')
globalThis.angosturaDb = crearDbDePrueba().db
await import('../../.output/server/index.mjs')
