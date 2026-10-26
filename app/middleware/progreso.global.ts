export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server || to.name !== 'estacion-id') return
  const id = Number(to.params.id)
  if (!Number.isInteger(id) || id < 1 || id > 4) return // La página conserva su 404.

  const pasaporte = usePasaporte({ autoCargar: false })
  const aviso = useState('progreso-aviso', () => '')
  // Esperar IndexedDB antes de decidir: también funciona tras reiniciar sin red.
  if (!await pasaporte.cargar()) {
    aviso.value = 'No pudimos comprobar tu progreso. Reintenta cargar el pasaporte antes de continuar.'
    return navigateTo('/pasaporte', { replace: true })
  }
  if (!pasaporte.puedeAcceder(id)) {
    aviso.value = `Continúa en la estación ${pasaporte.secuencia.value.siguiente}. Las demás se habilitarán al completar los cuatro desafíos.`
    return navigateTo('/pasaporte', { replace: true })
  }
  aviso.value = ''
})
