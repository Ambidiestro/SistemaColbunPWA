import { narracionDeEtapa } from './narraciones.ts'
import { estaciones } from './estaciones.ts'
import type { Idioma } from './idiomas.ts'

// Información de lectura independiente de los MP3 publicados.
// No añade URLs de audio pendientes al paquete offline.
export function fichaDeEtapa(estacion: number, etapa: number, idioma: Idioma = 'es') {
  const datos = estaciones.find(e => e.id === estacion)
  const ficha = datos && narracionDeEtapa(datos, etapa, undefined, idioma)
  if (!ficha) return undefined
  return {
    titulo: ficha.titulo,
    parrafos: ficha.transcripcion.split(/\n+/u).filter(Boolean)
  }
}
