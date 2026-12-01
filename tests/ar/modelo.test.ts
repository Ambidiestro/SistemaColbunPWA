import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { crearPresentacion, crearSecuencia, medirModelo, type MotorThree } from '../../lib/ar/modelo.ts'
import { estaciones, presentaciones } from '../../shared/estaciones.ts'
import { crearSeguimiento, TOLERANCIA_PERDIDA_MS } from '../../lib/ar/seguimiento.ts'
import { limiteReproduccion } from '../../lib/ar/reproduccion.ts'
import { colocarEtiqueta } from '../../lib/ar/etiquetas.ts'
import { prepararInformacion } from '../../lib/ar/informacion.ts'
import { combinarTargets, crearSelectorTarget } from '../../lib/ar/targets.ts'
import { energiaVoz, pausaParaPaseo, posicionPresentador, pieCaminando, rodilla } from '../../lib/ar/presentador.ts'

test('el cambio de QR exige detección sostenida y no depende del orden del pasaporte', () => {
  const elegir = crearSelectorTarget()
  assert.equal(elegir(3, true, 0), false)
  assert.equal(elegir(3, true, 260), true)
  assert.equal(elegir(3, false, 300), false)
  assert.equal(elegir(1, true, 320), false)
  assert.equal(elegir(1, true, 600), true)
})

test('las dos piernas alternan el apoyo; nunca despegan ambas ni patina el pie plantado', () => {
  let izquierda = false, derecha = false
  for (let p = 0; p < 1; p += 0.01) {
    const a = pieCaminando(p), b = pieCaminando(p + 0.5)
    izquierda ||= a.elevacion > 10
    derecha ||= b.elevacion > 10
    assert.ok(a.elevacion < 0.001 || b.elevacion < 0.001)
    assert.ok(Object.values(rodilla(105, 238, 105 + a.x, 300 - a.elevacion)).every(Number.isFinite))
  }
  assert.ok(izquierda && derecha)
  assert.ok(Math.abs(pieCaminando(0.2).x + 12 - pieCaminando(0.3).x - 18) < 1e-9)
  for (let e = 1; e <= 4; e++) for (let etapa = 0; etapa < presentaciones[e]!.etapas.length; etapa++) assert.ok(posicionPresentador(e, etapa) >= 0 && posicionPresentador(e, etapa) <= 1)
})

test('los silencios reales delimitan los paseos sin cortar palabras ni salir del tramo', async () => {
  const { default: curvas } = await import('../../shared/quibar-voz.json', { with: { type: 'json' } })
  for (const [url, curva] of Object.entries(curvas)) {
    const silencio = curva.silencios.find(([a, b]) => b - a > 0.4)!
    assert.equal(energiaVoz(url, (silencio[0] + silencio[1]) / 2), 0)
    assert.ok(energiaVoz(url, curva.niveles.indexOf('f') / curva.hz) > 0.9)
    const pausa = pausaParaPaseo(url, 0, 45)!
    assert.ok(pausa.inicio > 9 && pausa.fin < 38)
    assert.equal(energiaVoz(url, pausa.inicio), 0)
    assert.equal(pausaParaPaseo(url, 10, 20), undefined)
  }
  assert.equal(energiaVoz('sin-audio', 10), 0)
})

test('combina targets conservando correspondencia por índice y rechaza estaciones ambiguas', () => {
  class Compiler {
    data: { targetImage: { width: number, height: number }, trackingData: unknown, matchingData: unknown }[] = []
    importData(buffer: ArrayBuffer) {
      this.data = Array.from(new Uint8Array(buffer), id => ({ targetImage: { width: id, height: id }, trackingData: id, matchingData: id }))
      return this.data
    }

    exportData() { return new Uint8Array(this.data.map(d => d.targetImage.width)) }
  }
  assert.deepEqual([...new Uint8Array(combinarTargets(Compiler, [new Uint8Array([4]).buffer, new Uint8Array([2]).buffer]))], [4, 2])
  assert.throws(() => combinarTargets(Compiler, [new Uint8Array([1, 2]).buffer]))
})

test('la espera repite movimiento visual sin avanzar el relato y recupera la transición al terminar', () => {
  const m = new three.Group()
  m.animations = [new three.AnimationClip('Movimiento', 20, [new three.NumberKeyframeTrack('.position[x]', [0, 20], [0, 20])])]
  const s = crearSecuencia(three, m, { ...presentaciones[2]!, etapas: [{ nombre: 'A', segundo: 0 }, { nombre: 'B', segundo: 10 }], cicloEspera: [[1, 7], [11, 17]] })
  s.reproducir()
  s.avanzar(7.9, 7.9)
  s.avanzar(1, 7.9)
  assert.equal(s.estado().tiempo, 7.9)
  assert.equal(s.estado().indice, 0)
  assert.ok(m.position.x >= 1 && m.position.x < 7)
  s.pausar()
  const pose = m.position.x
  s.avanzar(1, 7.9)
  assert.equal(m.position.x, pose)
  s.reproducir()
  s.avanzar(3, 20)
  assert.equal(s.estado().indice, 1)
  assert.ok(Math.abs(m.position.x - 10.9) < 0.0001)
  s.ir(0)
  assert.equal(m.position.x, 0)
  s.liberar()
})

// La misma implementación r158 distribuida por A-Frame, sin otra versión de Three.
const require = createRequire(import.meta.url)
const three = createRequire(require.resolve('aframe/package.json'))('super-three')
const config = presentaciones[3]!

test('resaltar y tocar una parte respeta visibilidad y restaura materiales compartidos al cambiar de etapa', () => {
  const modelo = new three.Group(), cabeza = new three.Group(), material = new three.MeshBasicMaterial({ color: 'orange' })
  modelo.name = 'PEZ_RAIZ'
  cabeza.name = 'Pez · 06 · Cabeza y ojos'
  const malla = new three.Mesh(new three.BoxGeometry(), material), otra = new three.Mesh(new three.BoxGeometry(), material)
  otra.position.x = 2
  cabeza.add(malla)
  modelo.add(cabeza, otra)
  const camara = new three.PerspectiveCamera(60, 320 / 600, 0.1, 100)
  camara.position.z = 5
  const info = prepararInformacion(three, modelo, 3)
  assert.ok(info.posicion(1, camara, 320, 600))
  assert.equal(info.contiene(0, 0, camara), true)
  assert.equal(info.resaltar(), true)
  assert.notEqual(malla.material, material)
  assert.equal(otra.material, material)
  info.posicion(2, camara, 320, 600)
  assert.equal(malla.material, material)
  cabeza.visible = false
  assert.equal(info.contiene(0, 0, camara), false)
  assert.equal(info.posicion(2, camara, 320, 600), null)
  info.liberar()
  malla.geometry.dispose()
  otra.geometry.dispose()
  material.dispose()
})

test('partículas y aletas continúan durante la espera de voz, respetan pausa y salto sin cambiar etapa', () => {
  for (const [nombre, tipo] of [['Gota_001', 'agua'], ['Espina_01', 'peces']] as const) {
    const modelo = new three.Group(), detalle = new three.Group(), control = new three.Group()
    detalle.name = nombre
    control.name = 'Control'
    modelo.add(detalle, control)
    modelo.animations = [new three.AnimationClip('Ciclo', 10, [
      new three.NumberKeyframeTrack(`${nombre}.position[x]`, [0, 2, 4, 6, 8, 10], [0, 2, 0, 2, 0, 2]),
      new three.NumberKeyframeTrack('Control.position[y]', [0, 5, 10], [0, 5, 10])
    ])]
    const s = crearSecuencia(three, modelo, { ...config, movimientoContinuo: tipo, etapas: [{ nombre: 'A', segundo: 0 }, { nombre: 'B', segundo: 5 }] })
    s.reproducir()
    s.avanzar(4.9, 4.9)
    const x = detalle.position.x
    s.avanzar(1, 4.9)
    assert.equal(s.estado().indice, 0)
    assert.equal(s.estado().tiempo, 4.9)
    assert.equal(control.position.y, 4.9)
    assert.notEqual(detalle.position.x, x)
    s.pausar()
    const detenido = detalle.position.x
    s.avanzar(1, 4.9)
    assert.equal(detalle.position.x, detenido)
    s.ir(1)
    assert.equal(s.estado().indice, 1)
    s.reproducir()
    s.avanzar(0.5)
    assert.ok(detalle.position.x > 0)
    s.liberar()
  }
})

test('la espera de voz mantiene visible el granizo antes de que su pista lo oculte', () => {
  assert.ok(limiteReproduccion(49, 72, 'sonando', 41) < 41)
  assert.equal(limiteReproduccion(49, 72, 'finalizado', 41), 49)
})

test('la etiqueta queda fuera de la silueta y se omite cuando no existe espacio', () => {
  for (const ancho of [320, 393, 1366]) {
    const limites = { izquierda: 20, derecha: ancho - 20, arriba: 240, abajo: 400 }
    const e = colocarEtiqueta({ x: ancho / 2, y: 300, ancho, alto: 600, limites })!
    assert.ok(e)
    assert.ok(e.x >= 12 && e.x + e.ancho <= ancho - 12)
    assert.ok(e.y + e.alto < limites.arriba || e.y > limites.abajo)
  }
  assert.equal(colocarEtiqueta({ x: 160, y: 200, ancho: 320, alto: 350, limites: { izquierda: 0, derecha: 320, arriba: 0, abajo: 350 } }), null)
  const juntoAlGuia = { x: 160, y: 240, ancho: 320, alto: 600, limites: { izquierda: 0, derecha: 320, arriba: 100, abajo: 420 } }
  assert.ok(colocarEtiqueta(juntoAlGuia))
  assert.equal(colocarEtiqueta({ ...juntoAlGuia, reservaInferior: 160 }), null)
})

test('el seguimiento absorbe el ruido pequeño y responde a un desplazamiento intencional', () => {
  const s = crearSeguimiento(three)
  s.recibir(pose(0), 0)
  for (let i = 1; i <= 30; i++) s.recibir(pose(i % 2 ? 0.08 : -0.08, 0.002), i * 30)
  assert.equal(s.leer(900).matriz![12], 0)
  s.recibir(pose(8), 930)
  assert.ok(s.leer(930).matriz![12]! > 2)
})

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
  vista.resize([1, 0, 0, 0, 0, 1], 0.9)
  vista.ir(1)
  vista.reproducir()
  vista.avanzar(0.25)
  const antes = vista.estado()
  vista.cambiarAnclaje('marcador')
  assert.deepEqual(vista.estado(), antes)
  vista.cambiarAnclaje('camara')
  assert.deepEqual(vista.estado(), antes)
  vista.liberar()
})
