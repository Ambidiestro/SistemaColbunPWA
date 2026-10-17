import { intentarSincronizar } from '~~/lib/offline/sync'

export default defineNuxtPlugin(() => {
  const eventos = new AbortController()
  const sincronizar = () => {
    if (!document.hidden) void intentarSincronizar()
  }
  window.addEventListener('online', sincronizar, { signal: eventos.signal })
  document.addEventListener('visibilitychange', sincronizar, { signal: eventos.signal })
  const timer = setInterval(sincronizar, 30_000)
  sincronizar()
  import.meta.hot?.dispose(() => {
    clearInterval(timer)
    eventos.abort()
  })
})
