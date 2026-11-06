export type NarracionQuibar = Readonly<{
  id: string
  estacionId: number
  urlGlb: string // Vincula el guion al modelo correcto, incluso con un catálogo offline antiguo.
  etapa?: number // Índice desde 0; omitir para una introducción de toda la estación.
  titulo: string
  transcripcion: string
  urlAudio: string
}>

// Añadir solo MP3 publicados y guiones revisados con Román. Ejemplo en docs/QUIBAR_UI_Y_AUDIO.md.
export const narracionesQuibar: readonly NarracionQuibar[] = Object.freeze([])

type EstacionConModelo = { id: number, urlGlb: string }
export function narracionesDeEstacion(estacion: EstacionConModelo, fuente = narracionesQuibar) {
  const usadas = new Set<string>()
  return fuente.filter(n => n.estacionId === estacion.id && n.urlGlb === estacion.urlGlb).map((n) => {
    const url = new URL(n.urlAudio)
    if (url.origin !== 'https://assets.ambidiestro.dev' || !url.pathname.startsWith('/ar/')
      || !url.pathname.endsWith('.mp3') || url.search || url.hash || url.username || url.password
      || !n.id.trim() || !n.titulo.trim() || !n.transcripcion.trim()
      || (n.etapa !== undefined && (!Number.isInteger(n.etapa) || n.etapa < 0))) {
      throw new Error('Revisa la narración de Quibar: requiere texto, etapa válida y un MP3 versionado en R2/ar/.')
    }
    const clave = String(n.etapa ?? 'introduccion')
    if (usadas.has(clave)) throw new Error('Solo puede haber una narración de Quibar por etapa o introducción.')
    usadas.add(clave)
    return n
  })
}

export function recursosDeEstacion(estacion: EstacionConModelo & { urlMind: string }, fuente = narracionesQuibar) {
  return [
    { url: estacion.urlGlb, extension: 'glb' },
    { url: estacion.urlMind, extension: 'mind' },
    ...narracionesDeEstacion(estacion, fuente).map(n => ({ url: n.urlAudio, extension: 'mp3' }))
  ]
}
