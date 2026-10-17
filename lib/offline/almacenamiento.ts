export interface RecursoOffline { url: string, cache: string }

export function respuestaCompleta(response: Response | undefined) {
  return !!response && response.status === 200 && response.body !== null
    && response.headers.get('content-length') !== '0'
    && !/text\/html|application\/(?:json|xml)/i.test(response.headers.get('content-type') ?? '')
}

export async function comprobarEspacio(recursos: readonly RecursoOffline[]) {
  const estimacion = await navigator.storage?.estimate?.().catch(() => undefined)
  const disponible = estimacion?.quota !== undefined && estimacion.usage !== undefined
    ? Math.max(0, estimacion.quota - estimacion.usage)
    : null
  let bytes = 0
  let completo = true
  let faltantes = 0
  // El pez compartido cuenta una sola vez en la estimación y en Cache Storage.
  const unicos = new Map(recursos.map(r => [r.url, r]))
  for (const recurso of unicos.values()) {
    const cache = await caches.open(recurso.cache)
    if (respuestaCompleta(await cache.match(recurso.url))) continue
    faltantes++
    const response = await fetch(recurso.url, {
      method: 'HEAD', mode: 'cors', credentials: 'omit', redirect: 'error',
      signal: AbortSignal.timeout(20_000)
    })
    // Un servidor que no admite HEAD puede servir GET. No inventar un tamaño.
    if (![200, 405, 501].includes(response.status)) {
      throw new Error(`No está disponible ${new URL(recurso.url, location.origin).pathname} (HTTP ${response.status}).`)
    }
    const length = Number(response.headers.get('content-length'))
    if (response.status === 200 && length > 0 && Number.isFinite(length)) bytes += length
    else completo = false
  }
  // Es una estimación: el navegador puede comprimir, compartir o reservar espacio.
  const necesario = faltantes ? Math.ceil(bytes * 1.25) + 10 * 1024 * 1024 : 0
  if (disponible !== null && disponible < necesario) {
    throw new Error('No hay espacio suficiente. Libera almacenamiento del dispositivo y vuelve a intentarlo.')
  }
  return { disponible, necesario: completo ? necesario : null }
}
