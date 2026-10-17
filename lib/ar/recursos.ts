export function validarUrlAr(value: string, extension: 'glb' | 'mind') {
  const url = new URL(value)
  if (url.origin !== 'https://assets.ambidiestro.dev' || !url.pathname.startsWith('/ar/')
    || !url.pathname.toLowerCase().endsWith(`.${extension}`)
    || url.username || url.password || url.hash) {
    throw new Error(`El archivo .${extension} debe estar en assets.ambidiestro.dev/ar/.`)
  }
  return url.href
}

export async function leerRecursoAr(url: string, signal: AbortSignal) {
  signal.throwIfAborted()
  const cache = await caches.open('angostura-assets-v1')
  const response = await cache.match(url) ?? await fetch(url, {
    mode: 'cors', credentials: 'omit', redirect: 'error', signal
  })
  if (response.status !== 200) throw new Error(`No se pudo cargar el recurso (HTTP ${response.status}).`)
  const buffer = await response.arrayBuffer()
  signal.throwIfAborted()
  return buffer
}

// Impide que el GLB dependa de imágenes, buffers o decodificadores externos.
export function validarGlb(buffer: ArrayBuffer) {
  if (buffer.byteLength < 20) throw new Error('El modelo GLB está vacío o incompleto.')
  const view = new DataView(buffer)
  const jsonLength = view.getUint32(12, true)
  if (view.getUint32(0, true) !== 0x46546C67 || view.getUint32(4, true) !== 2
    || view.getUint32(8, true) !== buffer.byteLength
    || view.getUint32(16, true) !== 0x4E4F534A || jsonLength > buffer.byteLength - 20) {
    throw new Error('Se requiere un modelo GLB 2.0 válido.')
  }
  const json = JSON.parse(new TextDecoder().decode(buffer.slice(20, 20 + jsonLength))) as {
    buffers?: { uri?: string }[]
    images?: { uri?: string }[]
    extensionsUsed?: string[]
  }
  if ([...(json.buffers ?? []), ...(json.images ?? [])].some(item => item.uri && !item.uri.startsWith('data:'))) {
    throw new Error('El GLB debe incluir sus texturas y buffers dentro del archivo.')
  }
  const decoders = ['KHR_draco_mesh_compression', 'KHR_texture_basisu', 'EXT_meshopt_compression']
  if (json.extensionsUsed?.some(extension => decoders.includes(extension))) {
    throw new Error('Este modelo necesita un decodificador aún no incluido en el paquete offline.')
  }
}

export function apagarCamara(stream: MediaStream) {
  stream.getTracks().forEach(track => track.stop())
}

export async function capturarCamara(signal: AbortSignal): Promise<MediaStream> {
  signal.throwIfAborted()
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }
  })
  // getUserMedia no se puede abortar: apagar también las autorizaciones tardías.
  if (signal.aborted) {
    apagarCamara(stream)
    signal.throwIfAborted()
  }
  signal.addEventListener('abort', () => apagarCamara(stream), { once: true })
  return stream
}
