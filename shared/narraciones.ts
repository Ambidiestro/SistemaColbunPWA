import { esUrlRecurso, urlRecursoVersionado } from './recursos.ts'
import contenido from './narraciones-contenido.json' with { type: 'json' }
import type { Idioma } from './idiomas.ts'

export type NarracionQuibar = Readonly<{
  id: string
  estacionId: number
  urlGlb: string
  etapa?: number // Índice desde 0 del visor, no segundos del GLB. Omitir para introducción.
  titulo: string
  transcripcion: string
  urlAudio: string
  idioma?: Idioma
  inicio?: number
  fin?: number
  pendiente?: boolean
}>

export const narracionesQuibar: readonly NarracionQuibar[] = Object.freeze(contenido.map(n => Object.freeze(n as NarracionQuibar)))

type EstacionConModelo = { id: number, urlGlb: string }
export function narracionesDeEstacion(estacion: EstacionConModelo, fuente = narracionesQuibar) {
  const usadas = new Set<string>()
  return fuente.filter(n => n.estacionId === estacion.id && n.urlGlb === estacion.urlGlb).map((n) => {
    if ((!n.urlAudio && !n.pendiente) || (n.urlAudio && !esUrlRecurso(new URL(n.urlAudio), 'mp3'))
      || !n.id.trim() || !n.titulo.trim() || !n.transcripcion.trim()
      || (n.idioma !== undefined && !['es', 'en'].includes(n.idioma))
      || ((n.inicio !== undefined || n.fin !== undefined)
        && (!Number.isFinite(n.inicio) || !Number.isFinite(n.fin) || n.inicio! < 0 || n.fin! <= n.inicio!))
      || (n.etapa !== undefined && (!Number.isInteger(n.etapa) || n.etapa < 0))) {
      throw new Error('Revisa la narración de Quibar: requiere texto, etapa válida y un MP3 en un dominio autorizado.')
    }
    const clave = `${n.idioma ?? 'es'}:${n.etapa ?? 'introduccion'}`
    if (usadas.has(clave)) throw new Error('Solo puede haber una narración de Quibar por etapa o introducción.')
    usadas.add(clave)
    return n
  })
}

export function narracionDeEtapa(estacion: EstacionConModelo, etapa: number | undefined, fuente = narracionesQuibar, idioma: Idioma = 'es') {
  if (etapa !== undefined && (!Number.isInteger(etapa) || etapa < 0)) return undefined
  const piezas = narracionesDeEstacion(estacion, fuente).filter(n => (n.idioma ?? 'es') === idioma)
  // Un hito específico tiene prioridad. La introducción solo acompaña el inicio.
  return piezas.find(n => n.etapa === etapa)
    ?? (etapa === 0 ? piezas.find(n => n.etapa === undefined) : undefined)
}

export function recursosDeEstacion(estacion: EstacionConModelo & { urlMind: string }, fuente = narracionesQuibar) {
  const recursos = [
    { url: urlRecursoVersionado(estacion.urlGlb), extension: 'glb' },
    { url: estacion.urlMind, extension: 'mind' },
    ...narracionesDeEstacion(estacion, fuente).filter(n => n.urlAudio).map(n => ({ url: n.urlAudio, extension: 'mp3' }))
  ]
  return [...new Map(recursos.map(recurso => [recurso.url, recurso])).values()]
}
