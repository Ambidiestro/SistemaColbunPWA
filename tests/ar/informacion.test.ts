import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { prepararInformacion } from '../../lib/ar/informacion.ts'
import { fichaDeEtapa } from '../../shared/informacion.ts'
import { presentaciones } from '../../shared/estaciones.ts'

const require = createRequire(import.meta.url)
const three = createRequire(require.resolve('aframe/package.json'))('super-three')

function escena() {
  const modelo = new three.Group()
  modelo.name = 'PEZ_RAIZ'
  modelo.position.z = -6
  const pez = new three.Mesh(new three.BoxGeometry(2, 1, 1))
  pez.name = 'Pez_·_01_·_Cuerpo_y_abertura' // GLTFLoader sustituye espacios.
  const cartel = new three.Group()
  cartel.name = '02_·_EL_ROSTRO'
  modelo.add(pez, cartel)
  const camara = new three.PerspectiveCamera(60, 1, 0.1, 100)
  const info = prepararInformacion(three, modelo, 3)
  return { modelo, pez, cartel, camara, info }
}

test('el punto sigue el objeto al desplazarlo, incluso con animación pausada', () => {
  const { modelo, camara, info } = escena()
  const centro = info.posicion(0, camara, 360, 360)!
  assert.equal(centro.x, 180)
  assert.equal(centro.y, 180)
  modelo.position.x = 1
  const desplazado = info.posicion(0, camara, 360, 360)!
  assert.ok(desplazado.x > centro.x)
  modelo.position.z = 6
  assert.equal(info.posicion(0, camara, 360, 360), null)
  modelo.position.z = -6
  modelo.scale.setScalar(0)
  assert.equal(info.posicion(0, camara, 360, 360), null)
})

test('oculta solo carteles, conserva la jerarquía y restaura la visibilidad', () => {
  const { modelo, pez, cartel, camara, info } = escena()
  assert.equal(info.cartelesOcultos, 1)
  assert.equal(cartel.visible, false)
  assert.equal(pez.visible, true)
  assert.equal(modelo.children.length, 2)
  modelo.visible = false
  assert.equal(info.posicion(0, camara, 360, 360), null)
  info.liberar()
  assert.equal(cartel.visible, true)
})

test('un modelo desconocido conserva sus textos y no inventa puntos flotantes', () => {
  const modelo = new three.Group()
  modelo.name = 'modelo_nuevo'
  const cartel = new three.Group()
  cartel.name = '02 · EL ROSTRO'
  modelo.add(cartel)
  const info = prepararInformacion(three, modelo, 3)
  assert.equal(info.cartelesOcultos, 0)
  assert.equal(cartel.visible, true)
  assert.equal(info.posicion(0, new three.PerspectiveCamera(), 360, 800), null)
})

test('las 35 etapas conservan información legible sin activar audios nuevos', () => {
  let cantidad = 0
  for (const [id, presentacion] of Object.entries(presentaciones)) {
    for (const [etapa] of presentacion.etapas.entries()) {
      const ficha = fichaDeEtapa(Number(id), etapa)!
      assert.ok(ficha.titulo.length > 0)
      assert.ok(ficha.parrafos.length > 0)
      assert.ok(!/\[(happy|calm|curious|excited)\]/u.test(ficha.parrafos.join(' ')))
      assert.ok(!('urlAudio' in ficha))
      cantidad++
    }
  }
  assert.equal(cantidad, 35)
  assert.equal(fichaDeEtapa(8, 0), undefined)
  assert.equal(fichaDeEtapa(1, 99), undefined)
})
