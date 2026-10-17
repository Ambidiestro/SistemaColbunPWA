import { sembrarEstaciones } from '../services/seed-estaciones'

export default defineNitroPlugin(() => {
  if (import.meta.prerender || !process.env.DATABASE_URL || process.env.SEED_ESTACIONES === 'false') return
  // La disponibilidad de MySQL no bloquea el arranque de la PWA pública.
  void import('../utils/prisma').then(({ obtenerPrisma }) => sembrarEstaciones(obtenerPrisma())).then(({ count }) => {
    if (count) console.info(`[Estaciones] Cargadas ${count} estaciones iniciales.`)
  }).catch(() => {
    console.warn('[Estaciones] No se pudo completar la carga inicial. Revisa MySQL y las migraciones; reintenta reiniciando el servicio.')
  })
})
