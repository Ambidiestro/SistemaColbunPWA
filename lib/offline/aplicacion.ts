export async function verificarAplicacionOffline() {
  if (!globalThis.isSecureContext || !('serviceWorker' in navigator) || !('caches' in globalThis)) {
    throw new Error('El recorrido sin conexión necesita HTTPS y un navegador compatible.')
  }
  const sw = navigator.serviceWorker
  if (!sw.controller) {
    await new Promise<void>((resolve, reject) => {
      const abort = new AbortController()
      const timeout = setTimeout(() => {
        abort.abort()
        reject(new Error('La aplicación aún no está preparada. Recarga con conexión y usa la versión publicada, no el servidor de desarrollo.'))
      }, 10_000)
      sw.addEventListener('controllerchange', () => {
        if (!sw.controller) return
        clearTimeout(timeout)
        abort.abort()
        resolve()
      }, { signal: abort.signal })
    })
  }
  await new Promise<void>((resolve, reject) => {
    const channel = new MessageChannel()
    const cerrar = () => {
      channel.port1.close()
      channel.port2.close()
    }
    const timeout = setTimeout(() => {
      cerrar()
      reject(new Error('No se pudo verificar la aplicación guardada. Cierra las pestañas y vuelve a abrir con conexión para actualizarla.'))
    }, 5000)
    channel.port1.onmessage = (event) => {
      clearTimeout(timeout)
      cerrar()
      if (event.data?.ok === true) resolve()
      else reject(new Error('Faltan archivos de la aplicación. Recarga con conexión para recuperarlos.'))
    }
    sw.controller!.postMessage({ type: 'VERIFY_OFFLINE' }, [channel.port2])
  })
}
