import { esUrlRecurso } from './recursos.ts'

export type NarracionQuibar = Readonly<{
  id: string
  estacionId: number
  urlGlb: string
  etapa?: number // Índice desde 0 del visor, no segundos del GLB. Omitir para introducción.
  titulo: string
  transcripcion: string
  urlAudio: string
}>

export const narracionesQuibar: readonly NarracionQuibar[] = Object.freeze([

  // -------------------------------------------------------------------------
  // ESTACIÓN 1: (Ciclo del Agua)
  // -------------------------------------------------------------------------
  Object.freeze({
    id: 'e1-intro-v1',
    estacionId: 1,
    urlGlb: 'https://assets.ambidiestro.dev/ar/Ciclo_del_agua_E1.glb', // Match Estación 1
    titulo: 'Ciclo del agua',
    transcripcion: '¡Hola! Soy Quibar, tu compañero de exploración en Angostura.\n\nGira el modelo con un dedo. Pellizca con dos para acercarte a sus detalles. En Menú puedes elegir Mover o restablecer la vista.\n\nRecorre las etapas con las flechas. Cuando termines de observar, abre Menú y responde el desafío. ¡Vamos a descubrir!',
    urlAudio: 'https://assets.ambidiestro.dev/ar/audio/quibar-e1-intro-v1.mp3'
  }),

  // -------------------------------------------------------------------------
  // ESTACIÓN 2: LÓGICA DE LA EVOLUCIÓN GEOLÓGICA (Abanico de 8 Etapas)
  // -------------------------------------------------------------------------
  Object.freeze({
    id: 'e2-intro-v1',
    estacionId: 2,
    urlGlb: 'https://assets.ambidiestro.dev/ar/Estacion_evolutiva_E2.glb', // Match Exacto de URL Estación 2
    titulo: 'Agua, Origen de la Vida',
    transcripcion: '¡Bienvenido a la línea de tiempo geológica! Observa cómo los anillos concéntricos del acrílico verde representan millones de años. Avanza con las flechas para ver cómo la vida emergió del agua hacia la tierra.',
    urlAudio: 'https://assets.ambidiestro.dev/ar/audio/quibar-e1-intro-v1.mp3'
  }),

  // -------------------------------------------------------------------------
  // ESTACIÓN 3: LÓGICA DEL PEZ (Anatomía)
  // -------------------------------------------------------------------------
  Object.freeze({
    id: 'e3-intro-v1',
    estacionId: 3,
    urlGlb: 'https://assets.ambidiestro.dev/ar/Pez_E3.glb', // Match Estación 3
    titulo: 'Anatomía de los Peces',
    transcripcion: '¡Hola de nuevo! En esta estación analizaremos la anatomía interna de los peces óseos de nuestra cuenca. Avanza por los fotogramas para revelar sus sistemas biológicos.',
    urlAudio: 'https://assets.ambidiestro.dev/ar/audio/quibar-e1-intro-v1.mp3'
  }),
  Object.freeze({ id: 'e3-intro-v1_e2', estacionId: 3, etapa: 1, urlGlb: 'https://assets.ambidiestro.dev/ar/Pez_E3.glb', titulo: 'Rostro', transcripcion: 'Relato temporal para comprobar el cambio automático de etapa y la pausa al cerrar Quibar.', urlAudio: 'https://assets.ambidiestro.dev/ar/audio/quibar-e1-intro-v1.mp3' }),
  Object.freeze({ id: 'e3-intro-v1_e3', estacionId: 3, etapa: 2, urlGlb: 'https://assets.ambidiestro.dev/ar/Pez_E3.glb', titulo: 'Ojos', transcripcion: 'Relato temporal para comprobar el cambio automático de etapa y la pausa al cerrar Quibar.', urlAudio: 'https://assets.ambidiestro.dev/ar/audio/quibar-e1-intro-v1.mp3' }),
  Object.freeze({ id: 'e3-intro-v1_e4', estacionId: 3, etapa: 3, urlGlb: 'https://assets.ambidiestro.dev/ar/Pez_E3.glb', titulo: 'Branquias', transcripcion: 'Relato temporal para comprobar el cambio automático de etapa y la pausa al cerrar Quibar.', urlAudio: 'https://assets.ambidiestro.dev/ar/audio/quibar-e1-intro-v1.mp3' }),
  Object.freeze({ id: 'e3-intro-v1_e5', estacionId: 3, etapa: 4, urlGlb: 'https://assets.ambidiestro.dev/ar/Pez_E3.glb', titulo: 'Aletas', transcripcion: 'Relato temporal para comprobar el cambio automático de etapa y la pausa al cerrar Quibar.', urlAudio: 'https://assets.ambidiestro.dev/ar/audio/quibar-e1-intro-v1.mp3' }),
  Object.freeze({ id: 'e3-intro-v1_e6', estacionId: 3, etapa: 5, urlGlb: 'https://assets.ambidiestro.dev/ar/Pez_E3.glb', titulo: 'Sistema Digestivo', transcripcion: 'Relato temporal para comprobar el cambio automático de etapa y la pausa al cerrar Quibar.', urlAudio: 'https://assets.ambidiestro.dev/ar/audio/quibar-e1-intro-v1.mp3' }),
  Object.freeze({ id: 'e3-intro-v1_e7', estacionId: 3, etapa: 6, urlGlb: 'https://assets.ambidiestro.dev/ar/Pez_E3.glb', titulo: 'Sistema Óseo', transcripcion: 'Relato temporal para comprobar el cambio automático de etapa y la pausa al cerrar Quibar.', urlAudio: 'https://assets.ambidiestro.dev/ar/audio/quibar-e1-intro-v1.mp3' }),
  Object.freeze({ id: 'e3-intro-v1_e8', estacionId: 3, etapa: 7, urlGlb: 'https://assets.ambidiestro.dev/ar/Pez_E3.glb', titulo: 'Pez solo', transcripcion: 'Fin de la secuencia', urlAudio: 'https://assets.ambidiestro.dev/ar/audio/quibar-e1-intro-v1.mp3' })

])

type EstacionConModelo = { id: number, urlGlb: string }
export function narracionesDeEstacion(estacion: EstacionConModelo, fuente = narracionesQuibar) {
  const usadas = new Set<string>()
  return fuente.filter(n => n.estacionId === estacion.id && n.urlGlb === estacion.urlGlb).map((n) => {
    const url = new URL(n.urlAudio)
    if (!esUrlRecurso(url, 'mp3')
      || !n.id.trim() || !n.titulo.trim() || !n.transcripcion.trim()
      || (n.etapa !== undefined && (!Number.isInteger(n.etapa) || n.etapa < 0))) {
      throw new Error('Revisa la narración de Quibar: requiere texto, etapa válida y un MP3 en un dominio autorizado.')
    }
    const clave = String(n.etapa ?? 'introduccion')
    if (usadas.has(clave)) throw new Error('Solo puede haber una narración de Quibar por etapa o introducción.')
    usadas.add(clave)
    return n
  })
}

export function narracionDeEtapa(estacion: EstacionConModelo, etapa: number | undefined, fuente = narracionesQuibar) {
  if (etapa !== undefined && (!Number.isInteger(etapa) || etapa < 0)) return undefined
  const piezas = narracionesDeEstacion(estacion, fuente)
  // Un hito específico tiene prioridad. La introducción solo acompaña el inicio.
  return piezas.find(n => n.etapa === etapa)
    ?? (etapa === 0 ? piezas.find(n => n.etapa === undefined) : undefined)
}

export function recursosDeEstacion(estacion: EstacionConModelo & { urlMind: string }, fuente = narracionesQuibar) {
  const recursos = [
    { url: estacion.urlGlb, extension: 'glb' },
    { url: estacion.urlMind, extension: 'mind' },
    ...narracionesDeEstacion(estacion, fuente).map(n => ({ url: n.urlAudio, extension: 'mp3' }))
  ]
  return [...new Map(recursos.map(recurso => [recurso.url, recurso])).values()]
}
