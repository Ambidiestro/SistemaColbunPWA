import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { crearPresentacion, crearSecuencia, medirModelo, type MotorThree } from '../../lib/ar/modelo.ts'
import { estaciones, presentaciones } from '../../shared/estaciones.ts'
import { crearSeguimiento, TOLERANCIA_PERDIDA_MS } from '../../lib/ar/seguimiento.ts'
import { limiteReproduccion } from '../../lib/ar/reproduccion.ts'

// La misma implementación r158 distribuida por A-Frame, sin otra versión de Three.
const require = createRequire(import.meta.url)
const three = createRequire(require.resolve('aframe/package.json'))('super-three')
const config = presentaciones[3]!

function secuenciaContinua() {
  const modelo = new three.Group()
  modelo.animations = [new three.AnimationClip('Recorrido', 12, [new three.NumberKeyframeTrack('.position[x]', [0, 12], [0, 12])])]
  const secuencia = crearSecuencia(three, modelo, {
    ...config,
    etapas: [{ nombre: 'Inicio', segundo: 0 }, { nombre: 'Centro', segundo: 3 }, { nombre: 'Final', segundo: 6 }]
  })
  return { modelo, secuencia }
}

test('reproducción continua actualiza etapas, conserva la pausa y permite buscar y repetir al terminar', () => {
  const { modelo, secuencia } = secuenciaContinua()
  secuencia.avanzar(5)
  assert.equal(modelo.position.x, 0)
  secuencia.reproducir()
  assert.equal(secuencia.avanzar(3.5).indice, 1)
  assert.equal(modelo.position.x, 3.5)
  secuencia.pausar()
  secuencia.avanzar(10)
  assert.equal(modelo.position.x, 3.5)
  secuencia.ir(2)
  assert.equal(modelo.position.x, 6)
  secuencia.reproducir(false)
  assert.equal(secuencia.avanzar(1).tiempo, 7)
  assert.equal(secuencia.avanzar(100).finalizado, true)
  assert.equal(secuencia.estado().reproduciendo, false)
  assert.equal(modelo.position.x, 12)
  secuencia.reproducir()
  assert.equal(secuencia.estado().indice, 0)
  assert.equal(modelo.position.x, 0)
  secuencia.liberar()
  assert.equal(secuencia.avanzar(1).tiempo, 0)
})

test('la voz larga retiene la etapa y libera el siguiente hito cuando termina', () => {
  const { secuencia } = secuenciaContinua()
  secuencia.reproducir()
  for (const voz of ['cargando', 'sonando', 'pausado', 'bloqueado'] as const) {
    const avance = secuencia.avanzar(20, limiteReproduccion(3, 12, voz))
    assert.equal(avance.indice, 0)
    assert.ok(avance.tiempo < 3)
  }
  assert.equal(secuencia.avanzar(1, limiteReproduccion(3, 12, 'finalizado')).indice, 1)
  secuencia.ir(2) // Las flechas pueden interrumpir el relato y avanzar directamente.
  assert.equal(secuencia.estado().indice, 2)
  assert.equal(secuencia.estado().reproduciendo, true)
  assert.ok(secuencia.avanzar(20, limiteReproduccion(12, 12, 'sonando')).tiempo < 12)
  assert.equal(secuencia.avanzar(1, limiteReproduccion(12, 12, 'finalizado')).finalizado, true)
  secuencia.liberar()
})

test('una secuencia desordenada no inicia animación ni salta hitos', () => {
  const modelo = new three.Group()
  modelo.animations = [new three.AnimationClip('Recorrido', 12, [])]
  const secuencia = crearSecuencia(three, modelo, { ...config, etapas: [{ nombre: 'A', segundo: 6 }, { nombre: 'B', segundo: 3 }] })
  assert.equal(secuencia.animable, false)
  assert.equal(secuencia.reproducir(), false)
  secuencia.liberar()
})

test('el catálogo separa los cuatro QR y la presentación no añade campos a MySQL', () => {
  assert.equal(new Set(estaciones.map(e => e.urlMind)).size, 4)
  assert.equal(estaciones[2]!.nombre, 'Estación 3: Los Peces')
  for (const e of estaciones) {
    assert.equal(Object.isFrozen(e), true)
    assert.deepEqual(Object.keys(e).sort(), ['id', 'nombre', 'urlGlb', 'urlMind', 'versionContenido'])
    assert.equal(Object.isFrozen(presentaciones[e.id]!.rotacion), true)
  }
  assert.equal(config.etapas.length, 8)
  assert.equal(config.etapas[0]!.segundo, 0)
  assert.ok(config.etapas.every((e, i) => i === 0 || e.segundo > config.etapas[i - 1]!.segundo))
  assert.ok(estaciones.every(e => e.urlMind.endsWith(`targets_estacion${e.id}_qr.mind`)))
})

test('setTime respeta segundos, permite volver tras el final y libera las acciones', () => {
  const modelo = new three.Group()
  const largo = new three.AnimationClip('Otro nombre', 240, [new three.NumberKeyframeTrack('.position[x]', [0, 240], [0, 240])])
  const corto = new three.AnimationClip('Corto', 30, [new three.NumberKeyframeTrack('.position[y]', [0, 30], [0, 30])])
  modelo.animations = [largo, corto]
  const mixers: InstanceType<typeof three.AnimationMixer>[] = []
  const motor = { ...three, AnimationMixer: class extends three.AnimationMixer {
    constructor(root: typeof modelo) {
      super(root)
      mixers.push(this)
    }
  } } as MotorThree
  const secuencia = crearSecuencia(motor, modelo, {
    ...config, clips: ['Otro nombre', 'Corto'],
    etapas: [{ nombre: 'Inicio', segundo: 15 }, { nombre: 'Final', segundo: 240 }]
  })
  assert.equal(modelo.position.x, 15)
  assert.equal(modelo.position.y, 15)
  secuencia.ir(1)
  assert.equal(modelo.position.x, 240)
  assert.equal(modelo.position.y, 30)
  secuencia.ir(0)
  assert.equal(modelo.position.x, 15)
  assert.equal(modelo.position.y, 15)
  secuencia.liberar()
  assert.equal(mixers[0]!.existingAction(largo, modelo), null)
})

test('GLB estático y hitos incompatibles no inventan una secuencia educativa', () => {
  const modelo = new three.Group()
  const estatico = crearSecuencia(three, modelo, { ...config, etapas: [] })
  assert.deepEqual(estatico.etapas, [])
  assert.equal(estatico.aviso, '')
  modelo.animations = [new three.AnimationClip('Breve', 2, [])]
  const incompatible = crearSecuencia(three, modelo, config)
  assert.equal(incompatible.etapas.length, 0)
  assert.match(incompatible.aviso, /hitos/)
  incompatible.liberar()
})

test('encuadra modelos gigantes sin animaciones y limita gestos, incluso con target oculto', () => {
  const contenedor = new three.Group()
  contenedor.scale.setScalar(0) // MindAR sin target no ofrece una matriz invertible.
  const modelo = new three.Mesh(new three.BoxGeometry(1000, 2000, 1000), new three.MeshBasicMaterial())
  modelo.position.set(400, 100, -100)
  const presentacion = crearPresentacion(three, modelo, contenedor, presentaciones[1]!)
  presentacion.resize([2, 0, 0, 0, 0, 2])
  const giro = contenedor.children[0]
  const encuadre = giro.children[0]
  assert.ok(encuadre.scale.x > 0 && encuadre.scale.x < 1)
  assert.equal(encuadre.children[0].position.x, -400)
  presentacion.acercar(100)
  assert.equal(giro.scale.x, 2.5)
  presentacion.acercar(0)
  assert.equal(giro.scale.x, 0.6)
  presentacion.girar(100, 10000)
  assert.equal(giro.rotation.x, Math.PI * 75 / 180)
  presentacion.mover(0.25, -0.5)
  assert.equal(giro.position.x, 62.5)
  assert.equal(giro.position.y, 125)
  presentacion.mover(10, 0)
  assert.equal(giro.position.x, 250)
  presentacion.resize([4, 0, 0, 0, 0, 2])
  assert.equal(giro.position.x, 125)
  presentacion.restablecer()
  assert.equal(giro.scale.x, 1)
  assert.equal(giro.rotation.y, 0)
  assert.equal(giro.position.x, 0)
  assert.ok(giro.position.y === 0)
  presentacion.liberar()
  modelo.geometry.dispose()
  modelo.material.dispose()
})

test('el encuadre excluye partes ocultas y restaura la jerarquía también ante un GLB vacío', () => {
  const padre = new three.Group()
  const grupo = new three.Group()
  const malla = new three.Mesh(new three.BoxGeometry(2, 4, 6))
  const oculta = new three.Mesh(new three.BoxGeometry(999, 999, 999))
  oculta.visible = false
  grupo.add(malla, oculta)
  padre.add(grupo)
  const medida = medirModelo(three, grupo)
  assert.deepEqual([medida.tamano.x, medida.tamano.y, medida.tamano.z], [2, 4, 6])
  assert.equal(grupo.parent, padre)
  malla.scale.setScalar(0)
  assert.throws(() => medirModelo(three, grupo), /geometría visible/)
  assert.equal(grupo.parent, padre)
  for (const objeto of [malla, oculta]) {
    objeto.geometry.dispose()
    objeto.material.dispose()
  }
})

test('una etapa sin geometría recupera la pose anterior; la rotación y escala de marcador son configurables', () => {
  const modelo = new three.Mesh(new three.BoxGeometry(2, 4, 6))
  modelo.animations = [new three.AnimationClip('Ocultar', 1, [new three.NumberKeyframeTrack('.scale[x]', [0, 1], [1, 0])])]
  const contenedor = new three.Group()
  const vista = crearPresentacion(three, modelo, contenedor, {
    ...config, anclaje: 'marcador', rotacion: [90, 0, 0], escala: 2,
    etapas: [{ nombre: 'Visible', segundo: 0 }, { nombre: 'Oculto', segundo: 1 }]
  })
  vista.resize([2, 0, 0, 0, 0, 2])
  const encuadre = contenedor.children[0].children[0]
  assert.ok(Math.abs(encuadre.scale.x - 0.3) < 1e-8)
  assert.throws(() => vista.ir(1), /geometría visible/)
  assert.equal(modelo.scale.x, 1)
  assert.equal(vista.ir(0), true)
  vista.liberar()
  modelo.geometry.dispose()
  modelo.material.dispose()
})

const pose = (x: number, angulo = 0) => new three.Matrix4().compose(new three.Vector3(x, 0, -100), new three.Quaternion().setFromAxisAngle(new three.Vector3(0, 1, 0), angulo), new three.Vector3(1, 1, 1)).elements

test('suaviza desplazamiento y rotación sin introducir deformación', () => {
  const s = crearSeguimiento(three)
  s.recibir(pose(0), 0)
  s.recibir(pose(10, Math.PI / 2), 30)
  const m = new three.Matrix4().fromArray(s.leer(30).matriz)
  assert.ok(m.elements[12] > 0 && m.elements[12] < 10)
  assert.ok(Math.abs(m.determinant() - 1) < 1e-6)
})
test('tolera pérdidas breves, descarta datos inválidos y recupera sin ocultar el modelo', () => {
  const s = crearSeguimiento(three)
  s.recibir(pose(0), 0)
  s.recibir(null, 100)
  assert.ok(s.leer(800).matriz)
  assert.equal(s.leer(800).recuperando, true)
  s.recibir([NaN], 900)
  s.recibir(Array(16).fill(0), 910)
  assert.ok(s.leer(950).matriz)
  s.recibir(pose(2), 1000)
  assert.equal(s.leer(1000).recuperando, false)
  assert.equal(s.leer(1000 + TOLERANCIA_PERDIDA_MS).matriz, null)
  s.recibir(pose(80), 2400)
  assert.equal(s.leer(2400).matriz![12], 80)
})
test('una pérdida continua caduca aunque MindAR solo notifique null una vez', () => {
  const s = crearSeguimiento(three)
  assert.equal(s.leer(0).matriz, null)
  s.recibir(pose(0), 0)
  s.recibir(null, 10)
  assert.equal(s.leer(10 + TOLERANCIA_PERDIDA_MS).matriz, null)
})
test('cambiar anclaje conserva tiempo, etapa y reproducción del modelo', () => {
  const modelo = new three.Group()
  modelo.add(new three.Mesh(new three.BoxGeometry(), new three.MeshBasicMaterial()))
  modelo.animations = [new three.AnimationClip('Prueba', 10, [new three.NumberKeyframeTrack('.position[x]', [0, 10], [0, 2])])]
  const vista = crearPresentacion(three, modelo, new three.Group(), { ...presentaciones[1]!, etapas: [{ nombre: 'Inicio', segundo: 0 }, { nombre: 'Detalle', segundo: 5 }] })
  vista.resize([1, 0, 0, 0, 0, 1], .9)
  vista.ir(1)
  vista.reproducir()
  vista.avanzar(.25)
  const antes = vista.estado()
  vista.cambiarAnclaje('marcador')
  assert.deepEqual(vista.estado(), antes)
  vista.cambiarAnclaje('camara')
  assert.deepEqual(vista.estado(), antes)
  vista.liberar()
})
