import { test } from 'node:test'
import assert from 'node:assert/strict'
import { narracionDeEtapa, narracionesDeEstacion, recursosDeEstacion } from '../../shared/narraciones.ts'
import { estaciones, presentaciones } from '../../shared/estaciones.ts'

const estacion = { id: 3, urlGlb: 'https://assets.ambidiestro.dev/ar/pez.glb', urlMind: 'https://assets.ambidiestro.dev/ar/target.mind' }
const intro = { id: 'intro', estacionId: 3, urlGlb: estacion.urlGlb, titulo: 'Inicio', transcripcion: 'Hola', urlAudio: 'https://assets.ambidiestro.dev/ar/audio/intro-v1.mp3' }
const ojos = { ...intro, id: 'ojos', etapa: 2, titulo: 'Ojos', urlAudio: 'https://assets.ambidiestro.dev/ar/audio/ojos-v1.mp3' }

test('elige el índice exacto y reserva la introducción para el inicio, sin repetirla en hitos sin audio', () => {
  const fuente = [intro, ojos]
  assert.equal(narracionDeEtapa(estacion, undefined, fuente), intro)
  assert.equal(narracionDeEtapa(estacion, 0, fuente), intro)
  assert.equal(narracionDeEtapa(estacion, 2, fuente), ojos)
  for (const etapa of [1, 3, 75, -1, 0.5, NaN]) assert.equal(narracionDeEtapa(estacion, etapa, fuente), undefined)
  const inicio = { ...ojos, id: 'hito-inicial', etapa: 0 }
  assert.equal(narracionDeEtapa(estacion, 0, [...fuente, inicio]), inicio)
  assert.equal(narracionDeEtapa({ ...estacion, id: 1 }, 2, fuente), undefined)
  assert.equal(narracionDeEtapa({ ...estacion, urlGlb: `${estacion.urlGlb}?v=2` }, 2, fuente), undefined)
})

test('preparar offline sigue incluyendo la introducción y todos los hitos, no solo el activo', () => {
  assert.deepEqual(narracionesDeEstacion(estacion, [intro, ojos]), [intro, ojos])
  assert.deepEqual(recursosDeEstacion(estacion, [intro, ojos]).map(r => r.url), [estacion.urlGlb, estacion.urlMind, intro.urlAudio, ojos.urlAudio])
})

test('las narraciones de peces de la cuenca coinciden con la especie de cada hito', () => {
  const cuenca = estaciones.find(e => e.id === 4)!
  for (let indice = 0; indice < presentaciones[4]!.etapas.length; indice++) {
    assert.equal(narracionDeEtapa(cuenca, indice)?.titulo, presentaciones[4]!.etapas[indice]!.nombre)
  }
  assert.equal(narracionDeEtapa(cuenca, undefined), undefined) // La bienvenida forma parte de la primera etapa.
})
