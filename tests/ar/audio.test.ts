import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inicioTramo, tiempoRelativo, terminoTramo } from '../../lib/ar/audio.ts'
import { narracionDeEtapa, narracionesDeEstacion, recursosDeEstacion } from '../../shared/narraciones.ts'
import { estaciones, presentaciones } from '../../shared/estaciones.ts'
import { traducir } from '../../shared/idiomas.ts'
import curvas from '../../shared/quibar-voz.json' with { type: 'json' }

test('un tramo termina sin esperar al final del MP3 completo y usa tiempo relativo', () => {
  const tramo = { inicio: 23.4, fin: 47.6 }
  assert.equal(inicioTramo(tramo), 23.4)
  assert.equal(tiempoRelativo(24.4, tramo), 1)
  assert.equal(tiempoRelativo(0, tramo), 0)
  assert.equal(terminoTramo(47.59, tramo), false)
  assert.equal(terminoTramo(47.6, tramo), true)
  assert.equal(terminoTramo(0, undefined), false)
})

test('cada estación tiene texto para todos los hitos en ambos idiomas y cortes independientes', () => {
  for (const estacion of estaciones) for (const idioma of ['es', 'en'] as const) {
    let finAnterior = -1
    for (const [etapa] of presentaciones[estacion.id]!.etapas.entries()) {
      const relato = narracionDeEtapa(estacion, etapa, undefined, idioma)!
      assert.equal(relato.idioma, idioma)
      assert.ok(relato.transcripcion.length > 100)
      assert.ok(!relato.transcripcion.includes('[happy]'))
      assert.ok(!relato.pendiente)
      assert.ok(relato.urlAudio)
      assert.ok(relato.inicio! > finAnterior)
      assert.ok(relato.fin! > relato.inicio!)
      finAnterior = relato.fin!
    }
  }
  assert.notEqual(narracionDeEtapa(estaciones[0]!, 2, undefined, 'es')!.inicio,
    narracionDeEtapa(estaciones[0]!, 2, undefined, 'en')!.inicio)
})

test('offline descarga cada audio entero una sola vez e incluye ambos idiomas', () => {
  for (const estacion of estaciones) {
    const audios = recursosDeEstacion(estacion).filter(r => r.extension === 'mp3')
    assert.equal(audios.length, 2)
    assert.ok(audios.every(a => a.url.startsWith('https://assets.ambidiestro.dev/ar/audio/')))
  }
})

test('estación 2 tiene diez segmentos por idioma dentro de sus MP3 completos y curvas de voz', () => {
  const estacion = estaciones.find(e => e.id === 2)!
  const voces: Record<string, { duracion: number }> = curvas
  for (const idioma of ['es', 'en'] as const) {
    const relatos = narracionesDeEstacion(estacion).filter(n => n.idioma === idioma && n.urlAudio)
    const url = `https://assets.ambidiestro.dev/ar/audio/quibar_estacion2-${idioma}.mp3`
    const duracion = voces[url]!.duracion
    assert.equal(relatos.length, 10)
    assert.deepEqual(relatos.map(n => n.etapa), Array.from({ length: 10 }, (_, i) => i))
    assert.equal(relatos[0]!.inicio, 0)
    assert.ok(Math.abs(relatos.at(-1)!.fin! - duracion) < 0.001)
    for (const [i, relato] of relatos.entries()) {
      assert.equal(relato.urlAudio, url)
      assert.ok(relato.fin! <= duracion + 0.001)
      if (i > 0) assert.ok(Math.abs(relato.inicio! - relatos[i - 1]!.fin! - 0.4) < 0.001)
    }
  }
  assert.notEqual(narracionDeEtapa(estacion, 9, undefined, 'es')!.inicio,
    narracionDeEtapa(estacion, 9, undefined, 'en')!.inicio)
})

test('rechaza cortes inválidos y duplicados del mismo idioma, acepta el mismo hito traducido', () => {
  const estacion = estaciones[0]!
  const es = narracionDeEtapa(estacion, 0)!
  const en = narracionDeEtapa(estacion, 0, undefined, 'en')!
  assert.equal(narracionesDeEstacion(estacion, [es, en]).length, 2)
  assert.throws(() => narracionesDeEstacion(estacion, [es, es]))
  for (const datos of [{ inicio: -1 }, { fin: 0 }, { inicio: NaN }, { fin: Infinity }]) {
    assert.throws(() => narracionesDeEstacion(estacion, [{ ...es, ...datos }]))
  }
})

test('traduce textos y valores de mensajes sin alterar URLs ni datos almacenados', () => {
  assert.equal(traducir('Etapa siguiente', 'en'), 'Next stage')
  assert.equal(traducir('ETAPA 2 DE 8', 'en'), 'STAGE 2 OF 8')
  assert.equal(traducir('Insignia obtenida: Explorador del agua', 'en'), 'Badge earned: Water explorer')
  assert.equal(traducir('Estación 3 detectada', 'en'), 'Station 3 detected')
  assert.equal(traducir('https://assets.ambidiestro.dev/ar/audio/test.mp3', 'en'), 'https://assets.ambidiestro.dev/ar/audio/test.mp3')
  assert.equal(traducir('ETAPA 2 DE 8', 'es'), 'ETAPA 2 DE 8')
})
