import aframeUrl from 'aframe/dist/aframe-master.min.js?url'
import mindarUrl from 'mind-ar/dist/mindar-image-aframe.prod.js?url'
import { respuestaCompleta, buscarRecursoGuardado } from '../offline/almacenamiento'

export const archivosMotorAr = [aframeUrl, mindarUrl] as const
let carga: Promise<void> | undefined
let seguimiento: Promise<void> | undefined

export async function verificarMotorAr() {
  for (const url of archivosMotorAr) {
    if (!await buscarRecursoGuardado(url, 'angostura-ar-runtime-v1')) return false
  }
  return true
}

export async function prepararMotorAr() {
  const cache = await caches.open('angostura-ar-runtime-v1')
  for (const url of archivosMotorAr) {
    if (await buscarRecursoGuardado(url, 'angostura-ar-runtime-v1')) continue
    const response = await fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(120_000) })
    if (!respuestaCompleta(response)) throw new Error('No se pudo descargar el motor AR.')
    await cache.put(url, response)
    if (!respuestaCompleta(await cache.match(url))) throw new Error('No se pudo guardar el motor AR.')
  }
}

function cargarScript(url: string) {
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = url
    script.onload = () => resolve()
    script.onerror = () => {
      script.remove()
      reject(new Error('No se pudo cargar el motor AR. Descarga el recorrido con conexión.'))
    }
    document.head.append(script)
  })
}

export async function cargarMotorAr(conSeguimiento = true) {
  carga ??= (async () => {
    const globals = window as unknown as { AFRAME?: unknown, MINDAR?: { IMAGE?: unknown } }
    if (!globals.AFRAME) await cargarScript(aframeUrl)
  })().catch((error: unknown) => {
    carga = undefined
    throw error
  })
  await carga
  // El visor de respaldo no necesita cámara ni reconocimiento de marcadores.
  if (conSeguimiento) {
    seguimiento ??= (async () => {
      const globals = window as unknown as { MINDAR?: { IMAGE?: unknown } }
      if (!globals.MINDAR?.IMAGE) await cargarScript(mindarUrl)
    })().catch((error: unknown) => {
      seguimiento = undefined
      throw error
    })
    await seguimiento
  }
}
