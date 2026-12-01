import type { EtapaAr, PresentacionAr } from '../../shared/estaciones'

type Vector = { x: number, y: number, z: number, set: (x: number, y: number, z: number) => void, setScalar: (n: number) => void }
type Matriz = { determinant: () => number }
type Caja = {
  copy: (otra: Caja) => Caja
  applyMatrix4: (matriz: Matriz) => Caja
  union: (otra: Caja) => Caja
  isEmpty: () => boolean
  getSize: (vector: Vector) => Vector
  getCenter: (vector: Vector) => Vector
}
export type ObjetoAr = {
  parent: ObjetoAr | null
  position: Vector
  scale: Vector
  rotation: { x: number, y: number, order: string, set: (x: number, y: number, z: number) => void }
  visible: boolean
  matrixWorld: Matriz
  add: (...objetos: ObjetoAr[]) => void
  remove: (objeto: ObjetoAr) => void
  updateMatrixWorld: (force: boolean) => void
  traverseVisible: (visitar: (nodo: ObjetoAr) => void) => void
  isMesh?: boolean
  isSkinnedMesh?: boolean
  isInstancedMesh?: boolean
  skeleton?: { update: () => void }
  geometry?: { boundingBox: Caja | null, computeBoundingBox: () => void }
  boundingBox?: Caja | null
  computeBoundingBox?: () => void
}
export type ClipAr = { name: string, duration: number, tracks?: { name: string }[] }
export type ModeloAr = ObjetoAr & { animations?: ClipAr[] }
type Accion = { clampWhenFinished: boolean, reset: () => Accion, play: () => Accion, setLoop: (modo: number, repeticiones: number) => Accion }
type Mixer = {
  timeScale: number
  time: number
  update: (delta: number) => void
  clipAction: (clip: ClipAr) => Accion
  setTime: (segundos: number) => void
  stopAllAction: () => void
  uncacheRoot: (modelo: ModeloAr) => void
}
export type MotorThree = {
  Group: new () => ObjetoAr
  Box3: new () => Caja
  Vector3: new () => Vector
  AnimationMixer: new (modelo: ModeloAr) => Mixer
  AnimationClip: new (nombre: string, duracion: number, pistas: { name: string }[]) => ClipAr
  LoopOnce: number
  LoopRepeat: number
}

export const DISTANCIA_MODELO = 250

export function crearSecuencia(three: MotorThree, modelo: ModeloAr, config: PresentacionAr) {
  const disponibles = (modelo.animations ?? []).filter(clip => Number.isFinite(clip.duration) && clip.duration > 0)
  const seleccionados = config.clips?.length
    ? disponibles.filter(clip => config.clips!.includes(clip.name))
    : disponibles.slice(0, 1)
  const patron = config.movimientoContinuo === 'agua'
    ? /^(Gota_|Hielo_|Flujo_Rio_|Infiltracion_\d|Aporte_Base_|Evaporacion_simbolica_)/u
    : config.movimientoContinuo === 'peces' ? /^Espina_/u : /$a/u
  const ciclos: ClipAr[] = []
  const clips = seleccionados.map((clip) => {
    const movimiento = clip.tracks?.filter(pista => patron.test(pista.name)) ?? []
    if (!movimiento.length) return clip
    ciclos.push(new three.AnimationClip(`${clip.name}_movimiento`, clip.duration, movimiento))
    return new three.AnimationClip(`${clip.name}_etapas`, clip.duration, clip.tracks!.filter(pista => !patron.test(pista.name)))
  })
  const seleccionInvalida = config.clips?.some(nombre => !seleccionados.some(clip => clip.name === nombre))
  const duracion = Math.max(0, ...clips.map(clip => clip.duration))
  const valida = !seleccionInvalida && config.etapas.every((etapa, i) => Number.isFinite(etapa.segundo)
    && etapa.segundo >= 0 && etapa.segundo <= duracion
    && (i === 0 || etapa.segundo > config.etapas[i - 1]!.segundo))
  const etapas: readonly EtapaAr[] = valida ? config.etapas : []
  const aviso = !valida ? 'Los hitos configurados no corresponden a las animaciones de este modelo. Revisa su configuración.' : ''
  const mixer = clips.length ? new three.AnimationMixer(modelo) : undefined
  const ambiente = ciclos.length ? new three.AnimationMixer(modelo) : undefined
  const accionesAmbiente = ciclos.map(clip => ambiente!.clipAction(clip).setLoop(three.LoopRepeat, Infinity).play())
  const acciones = clips.map((clip) => {
    const accion = mixer!.clipAction(clip).setLoop(three.LoopOnce, 1)
    accion.clampWhenFinished = true
    return accion
  })
  let reproduciendo = false
  let tiempo = 0
  let tiempoEspera: number | undefined
  const indice = () => Math.max(0, etapas.findLastIndex(etapa => etapa.segundo <= tiempo + 1e-8))
  const estado = () => ({ tiempo, indice: indice(), reproduciendo, finalizado: tiempo >= duracion })
  const ir = (indice: number) => {
    if (!Number.isInteger(indice) || indice < 0 || (indice !== 0 && !etapas[indice])) return false
    // Un clip que terminó queda pausado: reset permite buscar hacia atrás también.
    tiempoEspera = undefined
    acciones.forEach(accion => accion.reset().play())
    accionesAmbiente.forEach(accion => accion.reset().play())
    ambiente?.setTime(0)
    if (mixer) {
      mixer.timeScale = 1
      tiempo = etapas[indice]?.segundo ?? 0
      mixer.setTime(tiempo)
      mixer.timeScale = reproduciendo ? 1 : 0
    }
    return true
  }
  ir(0)
  return {
    etapas, aviso, ir, estado, duracion,
    animable: !!mixer && valida,
    reproducir(reiniciarAlFinal = true) {
      if (!mixer || !valida) return false
      if (tiempo >= duracion) {
        if (!reiniciarAlFinal) return false
        ir(0)
      }
      reproduciendo = true
      mixer.timeScale = 1
      return true
    },
    pausar() {
      reproduciendo = false
      if (mixer) mixer.timeScale = 0
    },
    avanzar(delta: number, limite = duracion) {
      if (!mixer || !reproduciendo || !Number.isFinite(delta) || delta <= 0) return estado()
      // Las partículas y las aletas siguen animadas aunque el relato retenga la etapa.
      ambiente?.update(delta)
      const destino = Math.min(duracion, tiempo + delta, Math.max(tiempo, limite))
      const ciclo = config.cicloEspera?.[indice()]
      const cicloValido = ciclo && ciclo[0] >= (etapas[indice()]?.segundo ?? 0)
        && ciclo[1] <= (etapas[indice() + 1]?.segundo ?? duracion) && ciclo[1] > ciclo[0]
      if (ciclo && cicloValido && destino === tiempo && limite < duracion) {
        // Reloj visual independiente: no cambia etapa, audio ni visibilidad futura.
        tiempoEspera = ciclo[0] + ((tiempoEspera ?? ciclo[0]) - ciclo[0] + delta) % (ciclo[1] - ciclo[0])
        mixer.setTime(tiempoEspera)
      } else {
        if (tiempoEspera !== undefined) {
          mixer.setTime(tiempo)
          tiempoEspera = undefined
        }
        mixer.update(destino - tiempo)
      }
      tiempo = destino
      if (tiempo >= duracion) {
        // El GLB de peces vuelve a la primera especie en su último fotograma.
        if (config.movimientoContinuo === 'peces') mixer.setTime(Math.max(0, duracion - 0.00001))
        reproduciendo = false
        mixer.timeScale = 0
      }
      return estado()
    },
    liberar() {
      reproduciendo = false
      mixer?.stopAllAction()
      mixer?.uncacheRoot(modelo)
      ambiente?.stopAllAction()
      ambiente?.uncacheRoot(modelo)
    }
  }
}

// Solo se mide al cargar/cambiar de hito. Se excluyen partes invisibles o con escala cero.
// La medición aislada evita la matriz singular que MindAR usa cuando pierde el target.
export function medirModelo(three: MotorThree, orientacion: ObjetoAr) {
  const padre = orientacion.parent
  padre?.remove(orientacion)
  try {
    orientacion.updateMatrixWorld(true)
    orientacion.traverseVisible(nodo => nodo.skeleton?.update())
    const caja = new three.Box3()
    const temporal = new three.Box3()
    orientacion.traverseVisible((nodo) => {
      if (!nodo.isMesh || !nodo.geometry || Math.abs(nodo.matrixWorld.determinant()) < 1e-12) return
      // SkinnedMesh incluye la pose actual; InstancedMesh incluye sus instancias.
      if (nodo.isSkinnedMesh || nodo.isInstancedMesh) nodo.computeBoundingBox?.()
      else nodo.geometry.computeBoundingBox()
      const limites = nodo.isSkinnedMesh || nodo.isInstancedMesh ? nodo.boundingBox : nodo.geometry.boundingBox
      if (limites) caja.union(temporal.copy(limites).applyMatrix4(nodo.matrixWorld))
    })
    const centro = caja.getCenter(new three.Vector3())
    const tamano = caja.getSize(new three.Vector3())
    if (caja.isEmpty() || ![centro.x, centro.y, centro.z, tamano.x, tamano.y, tamano.z].every(Number.isFinite)
      || Math.max(tamano.x, tamano.y, tamano.z) <= 1e-8) throw new Error('El modelo no tiene una geometría visible de tamaño válido.')
    return { centro, tamano }
  } finally { padre?.add(orientacion) }
}

export function crearPresentacion(three: MotorThree, modelo: ModeloAr, contenedor: ObjetoAr, config: PresentacionAr) {
  const giro = new three.Group()
  giro.rotation.order = 'YXZ'
  const encuadre = new three.Group()
  const centrado = new three.Group()
  const orientacion = new three.Group()
  orientacion.rotation.set(...config.rotacion.map(grados => grados * Math.PI / 180) as [number, number, number])
  contenedor.add(giro)
  giro.add(encuadre)
  encuadre.add(centrado)
  centrado.add(orientacion)
  orientacion.add(modelo)
  const secuencia = crearSecuencia(three, modelo, config)
  let medida: ReturnType<typeof medirModelo>
  try {
    medida = medirModelo(three, orientacion)
  } catch (error) {
    secuencia.liberar()
    throw error
  }
  let proyeccion: readonly number[] = []
  let fraccionAltura = 0.45
  let zoom = 1
  let anclaje = config.anclaje
  const desplazamiento = { x: 0, y: 0 }
  const posicionar = () => {
    const ancho = anclaje === 'camara' ? 2 * DISTANCIA_MODELO / (proyeccion[0] || 1) : 1
    const alto = anclaje === 'camara' ? 2 * DISTANCIA_MODELO / (proyeccion[5] || 1) : 1
    giro.position.set(desplazamiento.x * ancho, -desplazamiento.y * alto, 0)
  }
  const ajustar = () => {
    const { tamano, centro } = medida
    let escala = 0.9 / Math.max(tamano.x, tamano.y, tamano.z)
    if (anclaje === 'camara') {
      const [px, py] = [proyeccion[0], proyeccion[5]]
      if (!px || !py) return
      escala = Math.min(2 * DISTANCIA_MODELO / px * 0.82 / Math.max(tamano.x, tamano.z),
        2 * DISTANCIA_MODELO / py * fraccionAltura / Math.max(tamano.y, tamano.z))
    }
    encuadre.scale.setScalar(escala * config.escala)
    centrado.position.set(-centro.x, -centro.y, -centro.z)
  }
  return {
    etapas: secuencia.etapas,
    aviso: secuencia.aviso,
    duracion: secuencia.duracion,
    animable: secuencia.animable,
    estado: secuencia.estado,
    reproducir: secuencia.reproducir,
    pausar: secuencia.pausar,
    cambiarAnclaje(valor: PresentacionAr['anclaje']) {
      anclaje = valor
      ajustar()
      posicionar()
    },
    avanzar(delta: number, limite?: number) {
      const anterior = secuencia.estado().indice
      const estado = secuencia.avanzar(delta, limite)
      if (estado.indice !== anterior) {
        try {
          medida = medirModelo(three, orientacion)
          ajustar()
        } catch { /* Una transición puede ocultar toda la geometría: conservar encuadre. */ }
      }
      return estado
    },
    resize(elementos: readonly number[], alturaDisponible = 0.45) {
      proyeccion = elementos
      fraccionAltura = Math.max(0.01, Math.min(1, alturaDisponible))
      ajustar()
      posicionar()
    },
    ir(indice: number) {
      const indiceAnterior = secuencia.estado().indice
      if (!secuencia.ir(indice)) return false
      try {
        medida = medirModelo(three, orientacion)
      } catch (error) {
        secuencia.ir(indiceAnterior)
        throw error
      }
      ajustar()
      return true
    },
    girar(dx: number, dy: number) {
      giro.rotation.y += dx * 0.008
      const limite = Math.PI * 75 / 180
      giro.rotation.x = Math.max(-limite, Math.min(limite, giro.rotation.x + dy * 0.008))
    },
    acercar(factor: number) {
      zoom = Math.min(2.5, Math.max(0.6, zoom * factor))
      giro.scale.setScalar(zoom)
    },
    mover(dx: number, dy: number) {
      if (!Number.isFinite(dx) || !Number.isFinite(dy)) return
      desplazamiento.x = Math.max(-1, Math.min(1, desplazamiento.x + dx))
      desplazamiento.y = Math.max(-1, Math.min(1, desplazamiento.y + dy))
      posicionar()
    },
    restablecer() {
      giro.rotation.set(0, 0, 0)
      giro.scale.setScalar(1)
      zoom = 1
      desplazamiento.x = 0
      desplazamiento.y = 0
      posicionar()
    },
    liberar: secuencia.liberar
  }
}
