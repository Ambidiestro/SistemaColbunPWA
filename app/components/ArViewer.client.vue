<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { cargarMotorAr } from '~~/lib/ar/motor'
import { capturarCamara, leerRecursoAr, validarGlb, validarUrlAr } from '~~/lib/ar/recursos'

const props = defineProps<{ idEstacion: number, urlGlb: string, urlMind: string }>()
const emit = defineEmits<{
  salir: []
  detectado: [idEstacion: number]
  perdido: [idEstacion: number]
  error: [mensaje: string]
}>()
// Identifica el GLB para el que existen estos controles educativos.
const URL_PEZ_ESTACION_3 = 'https://assets.ambidiestro.dev/ar/pez_secuencia_educativa.glb'
const ANIMACION_PEZ = 'Secuencia_educativa_30s'

const ETAPAS_PEZ = [
  { nombre: 'Pez solo', segundo: 15 },
  { nombre: 'Rostro', segundo: 45 },
  { nombre: 'Ojos', segundo: 75 },
  { nombre: 'Branquias', segundo: 105 },
  { nombre: 'Aletas', segundo: 135 },
  { nombre: 'Sistema digestivo', segundo: 165 },
  { nombre: 'Sistema óseo', segundo: 195 },
  { nombre: 'Pez solo', segundo: 225 }
] as const
// Distancia usada por el prototipo para mostrar el pez frente a la cámara.
const DISTANCIA_PEZ = 250
const ZOOM_MIN_PEZ = 0.6
const ZOOM_MAX_PEZ = 2.5

type Disposable = { dispose: () => void }
type Material = Disposable & Record<string, unknown>
type Nodo = {
  traverse: (visit: (node: Nodo) => void) => void
  geometry?: Disposable
  material?: Material | Material[]
  skeleton?: Disposable
}
type ClipPez = { name: string }

type MezcladorPez = {
  clipAction: (clip: ClipPez) => { play: () => void }
  setTime: (segundos: number) => void
  stopAllAction: () => void
}

type MatrizPez = {
  clone: () => MatrizPez
  invert: () => MatrizPez
  multiplyMatrices: (a: MatrizPez, b: MatrizPez) => MatrizPez
  determinant: () => number
}

type VectorPez = { x: number, y: number, z: number }

type CajaPez = {
  copy: (caja: CajaPez) => CajaPez
  applyMatrix4: (matriz: MatrizPez) => CajaPez
  union: (caja: CajaPez) => CajaPez
  isEmpty: () => boolean
  getSize: (vector: VectorPez) => VectorPez
  getCenter: (vector: VectorPez) => VectorPez
}

type ModeloPez = Nodo & {
  animations?: ClipPez[]
  matrixWorld: MatrizPez
  updateWorldMatrix: (padres: boolean, hijos: boolean) => void
}

type MallaPez = Nodo & {
  isMesh?: boolean
  matrixWorld: MatrizPez
  geometry?: Disposable & {
    boundingBox?: CajaPez | null
    computeBoundingBox: () => void
  }
}

type EntidadPez = HTMLElement & {
  object3D: {
    rotation: { order: string, x: number, y: number }
    position: { x: number, y: number }
    scale: { setScalar: (valor: number) => void }
  }
}

type Camara = {
  fov: number
  aspect: number
  near: number
  far: number
  projectionMatrix: { elements: number[] }
  updateProjectionMatrix: () => void
}
type Escena = HTMLElement & {
  pause: () => void
  resize: () => void
  canvas?: HTMLCanvasElement
  object3D: Nodo
  camera: Camara
  renderer?: Disposable & {
    setAnimationLoop: (loop: null) => void
    setPixelRatio: (ratio: number) => void
    forceContextLoss: () => void
  }
}
type Ancla = HTMLElement & {
  components: { 'mindar-image-target': {
    setupMarker: (dimensions: number[]) => void
    updateWorldMatrix: (matrix: number[] | null) => void
  } }
}
type Actualizacion = { type: string, targetIndex?: number, worldMatrix?: number[] | null }
type Controlador = Disposable & {
  worker: Worker
  processingVideo: boolean
  inputLoader: { tempPixelHandle: { dataId: object } }
  tracker?: { featurePointsListT: Disposable[], imagePixelsListT: Disposable[], imagePropertiesListT: Disposable[] }
  onUpdate: ((data: Actualizacion) => void) | null
  addImageTargetsFromBuffer: (buffer: ArrayBuffer) => { dimensions: number[][] }
  getProjectionMatrix: () => number[]
  dummyRun: (video: HTMLVideoElement) => void
  processVideo: (video: HTMLVideoElement) => void
  stopProcessVideo: () => void
}
type Sesion = {
  abort: AbortController
  scene?: Escena
  video?: HTMLVideoElement
  controller?: Controlador
  resize?: ResizeObserver
  mixerPez?: MezcladorPez
  flotantePez?: EntidadPez
  giroPez?: EntidadPez
  ajustarPez?: () => void
  modelUrl?: string
}

const superficie = ref<HTMLDivElement>()
const estado = ref<'listo' | 'cargando' | 'buscando' | 'detectado' | 'pausado' | 'error'>('listo')
const mensaje = ref('')
// Etapa seleccionada y disponibilidad de controles para el GLB cargado.
const etapaPez = ref(0)
const tieneEtapasPez = ref(false)
const cargando = computed(() => estado.value === 'cargando')
const activo = computed(() => ['buscando', 'detectado'].includes(estado.value))
const estadoTexto = computed(() => ({
  listo: 'Activa la cámara para comenzar.',
  cargando: 'Preparando el modelo y la cámara…',
  buscando: `Buscando estación ${props.idEstacion} / target…`,
  detectado: `Estación ${props.idEstacion} detectada`,
  pausado: 'Cámara apagada. Puedes reanudar la experiencia.',
  error: mensaje.value
})[estado.value])
let sesion: Sesion | undefined
const eventos = new AbortController()

function esperar(element: EventTarget, name: string, signal: AbortSignal, failure?: string) {
  return new Promise<void>((resolve, reject) => {
    const listeners = new AbortController()
    const finalizar = (error?: Error) => {
      clearTimeout(timer)
      listeners.abort()
      if (error) reject(error)
      else resolve()
    }
    const timer = setTimeout(() => finalizar(new Error('La preparación tardó demasiado. Reintenta con conexión.')), 45_000)
    element.addEventListener(name, () => finalizar(), { signal: listeners.signal, once: true })
    if (failure) element.addEventListener(failure, () => finalizar(new Error('No se pudo cargar el modelo 3D.')), { signal: listeners.signal, once: true })
    signal.addEventListener('abort', () => finalizar(new DOMException('Cancelado', 'AbortError')), { signal: listeners.signal, once: true })
    if (signal.aborted) finalizar(new DOMException('Cancelado', 'AbortError'))
  })
}

function liberarModelo(root: Nodo) {
  const liberados = new Set<Disposable>()
  const liberar = (item?: Disposable) => {
    if (item && !liberados.has(item)) {
      liberados.add(item)
      item.dispose()
    }
  }
  root.traverse((node) => {
    liberar(node.geometry)
    liberar(node.skeleton)
    const materials = Array.isArray(node.material) ? node.material : [node.material]
    for (const material of materials) {
      if (!material) continue
      for (const value of Object.values(material)) {
        const texture = value as (Disposable & { isTexture?: boolean, image?: { close?: () => void } }) | undefined
        if (texture?.isTexture && !liberados.has(texture)) {
          texture.image?.close?.()
          liberar(texture)
        }
      }
      liberar(material)
    }
  })
}

function detener() {
  const actual = sesion
  sesion = undefined

  etapaPez.value = 0
  tieneEtapasPez.value = false

  if (!actual) return
  actual.abort.abort()

  actual.mixerPez?.stopAllAction()

  actual.resize?.disconnect()
  if (actual.controller) {
    const controller = actual.controller
    const procesando = controller.processingVideo
    controller.stopProcessVideo()
    // MindAR 1.2.5 termina el fotograma pendiente antes de liberar sus tensores.
    const liberar = () => {
      clearTimeout(timeout)
      controller.onUpdate = null
      controller.dispose()
      controller.worker.terminate()
      const tracker = controller.tracker
      if (tracker) {
        for (const tensor of [...tracker.featurePointsListT, ...tracker.imagePixelsListT, ...tracker.imagePropertiesListT]) tensor.dispose()
      }
      // El dispose de MindAR 1.2.5 omite el buffer de entrada de TensorFlow.
      const tf = (window as unknown as {
        _tfengine?: { backend: { disposeData: (id: object) => void } }
      })._tfengine
      tf?.backend.disposeData(controller.inputLoader.tempPixelHandle.dataId)
    }
    const timeout = setTimeout(liberar, 2000)
    if (procesando) controller.onUpdate = (data) => {
      if (data.type === 'processDone') liberar()
    }
    else liberar()
  }
  actual.video?.pause()
  if (actual.video) actual.video.srcObject = null
  actual.video?.remove()
  if (actual.scene) {
    actual.scene.pause()
    if (actual.scene.object3D) liberarModelo(actual.scene.object3D)
    actual.scene.renderer?.setAnimationLoop(null)
    actual.scene.renderer?.dispose()
    actual.scene.renderer?.forceContextLoss()
    actual.scene.remove()
  }
  if (actual.modelUrl) URL.revokeObjectURL(actual.modelUrl)
}

async function iniciar() {
  if (cargando.value || document.hidden) return
  detener()
  const actual: Sesion = { abort: new AbortController() }
  sesion = actual
  const { signal } = actual.abort
  const id = props.idEstacion
  estado.value = 'cargando'
  mensaje.value = ''
  try {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('La cámara requiere HTTPS y un navegador compatible.')
    }
    if (!Number.isInteger(id) || id < 1 || id > 4) throw new Error('Estación inválida.')
    const glbUrl = validarUrlAr(props.urlGlb, 'glb')
    const mindUrl = validarUrlAr(props.urlMind, 'mind')

    const esPezEstacion3 = id === 3 && glbUrl === URL_PEZ_ESTACION_3

    await cargarMotorAr()
    signal.throwIfAborted()
    const model = await leerRecursoAr(glbUrl, signal)
    validarGlb(model)
    const targets = await leerRecursoAr(mindUrl, signal)
    signal.throwIfAborted()

    const scene = document.createElement('a-scene') as Escena
    actual.scene = scene
    scene.setAttribute('embedded', '')
    scene.setAttribute('vr-mode-ui', 'enabled: false')
    scene.setAttribute('device-orientation-permission-ui', 'enabled: false')
    scene.setAttribute('loading-screen', 'enabled: false')
    scene.setAttribute('renderer', 'alpha: true; antialias: false; colorManagement: true')
    scene.setAttribute('gltf-model', 'dracoDecoderPath:; basisTranscoderPath:; meshoptDecoderPath:')
    scene.setAttribute('inspector', 'url:')
    scene.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:1'
    const camera = document.createElement('a-camera')
    camera.setAttribute('position', '0 0 0')
    camera.setAttribute('look-controls', 'enabled: false')
    camera.setAttribute('wasd-controls', 'enabled: false')
    const anchor = document.createElement('a-entity') as Ancla
    // Cada estación tiene su propio .mind: su primer target siempre es el índice 0.
    anchor.setAttribute('mindar-image-target', 'targetIndex: 0')

    const entity = document.createElement('a-entity')
    if (esPezEstacion3) {
      // El target reconoce la imagen; el pez se dibuja delante de la cámara.
      const flotante = document.createElement('a-entity') as EntidadPez
      flotante.setAttribute('visible', 'false')
      flotante.setAttribute('position', `0 25 ${-DISTANCIA_PEZ}`)

      const giro = document.createElement('a-entity') as EntidadPez
      giro.append(entity)
      flotante.append(giro)
      camera.append(flotante)

      actual.flotantePez = flotante
      actual.giroPez = giro
    } else {
      // Las demás estaciones conservan el modelo unido a su target.
      anchor.append(entity)
    }
    scene.append(camera, anchor)

    const loaded = esperar(scene, 'loaded', signal)
    superficie.value!.append(scene)
    await loaded
    scene.removeAttribute('inspector')
    scene.renderer?.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
    const modelLoaded = esperar(entity, 'model-loaded', signal, 'model-error')

    // GLTFLoader puede terminar de cargar aunque ya se haya cerrado la estación.
    let modeloCargado: ModeloPez | undefined
    entity.addEventListener('model-loaded', (event) => {
      const objeto = (event as CustomEvent<{ model: ModeloPez }>).detail.model
      if (signal.aborted) liberarModelo(objeto)
      else if (id === 3 && glbUrl === URL_PEZ_ESTACION_3) modeloCargado = objeto
    }, { once: true })

    actual.modelUrl = URL.createObjectURL(new Blob([model], { type: 'model/gltf-binary' }))
    entity.setAttribute('gltf-model', actual.modelUrl)
    await modelLoaded
    signal.throwIfAborted()

    if (modeloCargado) {
      const clip = modeloCargado.animations?.find(
        animacion => animacion.name === ANIMACION_PEZ
      )

      if (clip) {
        const { AnimationMixer } = (window as unknown as {
          AFRAME: { THREE: { AnimationMixer: new (model: ModeloPez) => MezcladorPez } }
        }).AFRAME.THREE

        const mixer = new AnimationMixer(modeloCargado)
        mixer.clipAction(clip).play()

        // Guarda el tamaño visible del pez en cada etapa.
        const modelo = modeloCargado
        const cajasPez = ETAPAS_PEZ.map((etapa) => {
          mixer.setTime(etapa.segundo)
          return medirEtapaPez(modelo)
        })
        mixer.setTime(ETAPAS_PEZ[0].segundo)

        // Calcula una escala que cabe en la pantalla actual.
        actual.ajustarPez = () => {
          const caja = cajasPez[etapaPez.value]
          if (!caja || caja.isEmpty()) return

          const { Vector3 } = (window as unknown as {
            AFRAME: { THREE: { Vector3: new () => VectorPez } }
          }).AFRAME.THREE

          const tamaño = caja.getSize(new Vector3())
          const centro = caja.getCenter(new Vector3())
          const proyeccion = scene.camera.projectionMatrix.elements

          const ancho = (2 * DISTANCIA_PEZ / proyeccion[0]!) * 0.82
          const alto = (2 * DISTANCIA_PEZ / proyeccion[5]!) * 0.52
          const escala = Math.min(ancho / tamaño.x, alto / tamaño.y)

          if (!Number.isFinite(escala) || escala <= 0) return

          entity.setAttribute('scale', `${escala} ${escala} ${escala}`)
          entity.setAttribute(
            'position',
            `${-centro.x * escala} ${-centro.y * escala} ${-centro.z * escala}`
          )
        }

        actual.mixerPez = mixer
        etapaPez.value = 0
        tieneEtapasPez.value = true
      }
    }

    const video = document.createElement('video')
    actual.video = video
    video.muted = true
    video.playsInline = true
    video.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0'
    superficie.value!.prepend(video)
    video.srcObject = await capturarCamara(signal)
    await video.play()
    signal.throwIfAborted()
    video.width = video.videoWidth
    video.height = video.videoHeight

    const { Controller } = (window as unknown as {
      MINDAR: { IMAGE: { Controller: new (options: Record<string, unknown>) => Controlador } }
    }).MINDAR.IMAGE
    const controller = new Controller({
      inputWidth: video.videoWidth, inputHeight: video.videoHeight, maxTrack: 1,
      onUpdate: (data: Actualizacion) => {
        if (!signal.aborted && data.type === 'updateMatrix' && data.targetIndex === 0) {
          anchor.components['mindar-image-target'].updateWorldMatrix(data.worldMatrix ?? null)
        }
      }
    })
    actual.controller = controller
    const { dimensions } = controller.addImageTargetsFromBuffer(targets)
    if (dimensions.length !== 1) throw new Error('Cada estación debe tener un .mind con un único target.')
    anchor.components['mindar-image-target'].setupMarker(dimensions[0]!)
    const resize = () => {
      if (signal.aborted || !superficie.value) return
      const { clientWidth: width, clientHeight: height } = superficie.value
      if (!width || !height) return
      scene.resize()
      const p = controller.getProjectionMatrix()
      const renderedHeight = video.videoHeight * Math.max(width / video.videoWidth, height / video.videoHeight)
      Object.assign(scene.camera, {
        aspect: width / height,
        fov: 2 * Math.atan(height / renderedHeight / p[5]!) * 180 / Math.PI,
        near: p[14]! / (p[10]! - 1), far: p[14]! / (p[10]! + 1)
      })
      scene.camera.updateProjectionMatrix()
      actual.ajustarPez?.()
    }
    actual.resize = new ResizeObserver(resize)
    actual.resize.observe(superficie.value!)
    resize()
    if (esPezEstacion3) activarGestosPez(scene, actual)
    let pezDetectado = false

    anchor.addEventListener('targetFound', () => {
      if (esPezEstacion3) {
        if (pezDetectado) return
        pezDetectado = true
        actual.flotantePez?.setAttribute('visible', 'true')
      }

      estado.value = 'detectado'
      emit('detectado', id)
    }, { signal })

    anchor.addEventListener('targetLost', () => {
      // En la estación 3, el target solo activa el pez: después queda en pantalla.
      if (esPezEstacion3) return

      estado.value = 'buscando'
      emit('perdido', id)
    }, { signal })

    controller.dummyRun(video)
    estado.value = 'buscando'
    controller.processVideo(video)
  } catch (error) {
    if (sesion !== actual || signal.aborted) return
    detener()
    estado.value = 'error'
    mensaje.value = error instanceof DOMException && error.name === 'NotAllowedError'
      ? 'Permite el acceso a la cámara en tu navegador y vuelve a intentarlo.'
      : error instanceof Error ? error.message : 'No se pudo iniciar la experiencia AR.'
    emit('error', mensaje.value)
  }
}
// Mide únicamente las partes visibles del pez en la etapa actual.
function medirEtapaPez(modelo: ModeloPez): CajaPez {
  const { Box3, Matrix4 } = (window as unknown as {
    AFRAME: { THREE: {
      Box3: new () => CajaPez
      Matrix4: new () => MatrizPez
    } }
  }).AFRAME.THREE

  const total = new Box3()
  const temporal = new Box3()
  const matriz = new Matrix4()

  modelo.updateWorldMatrix(true, true)
  const inversa = modelo.matrixWorld.clone().invert()

  modelo.traverse((nodo) => {
    const malla = nodo as MallaPez
    if (!malla.isMesh || !malla.geometry) return

    matriz.multiplyMatrices(inversa, malla.matrixWorld)
    if (Math.abs(matriz.determinant()) < 1e-10) return

    if (!malla.geometry.boundingBox) malla.geometry.computeBoundingBox()
    const caja = malla.geometry.boundingBox
    if (!caja) return

    temporal.copy(caja).applyMatrix4(matriz)
    total.union(temporal)
  })

  return total
}
// Un dedo gira el pez; dos dedos ajustan el zoom sin perder el punto tocado.
function activarGestosPez(scene: Escena, actual: Sesion) {
  const canvas = scene.canvas
  const flotante = actual.flotantePez
  const giro = actual.giroPez
  if (!canvas || !flotante || !giro) return

  canvas.style.touchAction = 'none'
  giro.object3D.rotation.order = 'YXZ'

  type Punto = { x: number, y: number }
  const punteros = new Map<number, Punto>()
  let zoom = 1

  const distancia = () => {
    const [a, b] = [...punteros.values()]
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
  }
  const centro = (): Punto | null => {
    const [a, b] = [...punteros.values()]
    return a && b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : null
  }
  const puntoEnPlano = (punto: Punto): Punto | null => {
    const rect = canvas.getBoundingClientRect()
    const elementos = scene.camera.projectionMatrix.elements
    if (!rect.width || !rect.height || !elementos[0] || !elementos[5]) return null

    const x = (punto.x - rect.left) / rect.width * 2 - 1
    const y = 1 - (punto.y - rect.top) / rect.height * 2
    return {
      x: (x + (elementos[8] ?? 0)) * DISTANCIA_PEZ / elementos[0],
      y: (y + (elementos[9] ?? 0)) * DISTANCIA_PEZ / elementos[5]
    }
  }
  const acercar = (valor: number, centroAnterior: Punto, centroNuevo: Punto) => {
    const nuevoZoom = Math.min(ZOOM_MAX_PEZ, Math.max(ZOOM_MIN_PEZ, valor))
    const factor = nuevoZoom / zoom
    const antes = puntoEnPlano(centroAnterior)
    const despues = puntoEnPlano(centroNuevo)
    if (antes && despues) {
      const posicion = flotante.object3D.position
      posicion.x = despues.x + (posicion.x - antes.x) * factor
      posicion.y = despues.y + (posicion.y - antes.y) * factor
    }
    zoom = nuevoZoom
    flotante.object3D.scale.setScalar(zoom)
  }

  const { signal } = actual.abort
  canvas.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if (estado.value !== 'detectado' || !actual.mixerPez || punteros.size >= 2) return
    punteros.set(event.pointerId, { x: event.clientX, y: event.clientY })
    canvas.setPointerCapture(event.pointerId)
  }, { signal })
  canvas.addEventListener('pointermove', (event) => {
    const anterior = punteros.get(event.pointerId)
    if (!anterior) return

    const distanciaAnterior = distancia()
    const centroAnterior = centro()
    if (punteros.size === 1) {
      const rotacion = giro.object3D.rotation
      rotacion.y += (event.clientX - anterior.x) * 0.008
      const limite = 75 * Math.PI / 180
      rotacion.x = Math.max(-limite, Math.min(limite, rotacion.x + (event.clientY - anterior.y) * 0.008))
    }
    anterior.x = event.clientX
    anterior.y = event.clientY
    const centroNuevo = centro()
    if (punteros.size === 2 && distanciaAnterior > 0 && centroAnterior && centroNuevo) {
      acercar(zoom * distancia() / distanciaAnterior, centroAnterior, centroNuevo)
    }
  }, { signal })
  canvas.addEventListener('wheel', (event) => {
    if (estado.value !== 'detectado' || !actual.mixerPez) return
    event.preventDefault()
    const punto = { x: event.clientX, y: event.clientY }
    acercar(zoom * Math.exp(-event.deltaY * 0.001), punto, punto)
  }, { signal, passive: false })
  const soltar = (event: PointerEvent) => {
    punteros.delete(event.pointerId)
  }
  canvas.addEventListener('pointerup', soltar, { signal })
  canvas.addEventListener('pointercancel', soltar, { signal })
  canvas.addEventListener('lostpointercapture', soltar, { signal })
}

// Mueve el pez a la etapa anterior o siguiente de su animación.
function cambiarEtapaPez(paso: -1 | 1) {
  const actual = sesion
  if (estado.value !== 'detectado' || !tieneEtapasPez.value || !actual?.mixerPez) return

  const siguiente = etapaPez.value + paso
  const etapa = ETAPAS_PEZ[siguiente]
  if (!etapa) return

  actual.mixerPez.setTime(etapa.segundo)
  etapaPez.value = siguiente
  actual.ajustarPez?.()
}

function salir() {
  detener()
  estado.value = 'listo'
  emit('salir')
}
function pausar() {
  if (!sesion) return
  detener()
  estado.value = 'pausado'
}
onMounted(() => {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pausar()
  }, { signal: eventos.signal })
  window.addEventListener('pagehide', pausar, { signal: eventos.signal })
})
watch(() => [props.idEstacion, props.urlGlb, props.urlMind], () => {
  detener()
  estado.value = 'listo'
})
onBeforeUnmount(() => {
  eventos.abort()
  detener()
})
</script>

<template>
  <section
    class="fixed inset-0 z-50 isolate bg-slate-950 text-white"
    :aria-label="`Visor AR estación ${idEstacion}`"
  >
    <div
      ref="superficie"
      class="absolute inset-0 overflow-hidden"
      aria-hidden="true"
    />
    <div class="pointer-events-none absolute inset-x-4 top-6 z-10 mx-auto max-w-lg rounded-xl bg-slate-950 px-4 py-3 text-center shadow-lg">
      <p
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {{ estadoTexto }}
      </p>
      <p
        v-if="!activo"
        class="mt-2 text-sm text-slate-200"
      >
        La cámara se procesa en este dispositivo; el visor no envía imágenes.
      </p>

      <div
        v-if="idEstacion === 3 && tieneEtapasPez && estado === 'detectado'"
        class="pointer-events-auto mt-3"
      >
        <p
          class="mb-2 text-sm"
          role="status"
          aria-live="polite"
        >
          Etapa {{ etapaPez + 1 }} de {{ ETAPAS_PEZ.length }}:
          {{ ETAPAS_PEZ[etapaPez]?.nombre }}
        </p>
        <div class="flex gap-3">
          <UButton
            class="min-h-11 flex-1 justify-center"
            color="neutral"
            :disabled="etapaPez === 0"
            @click="cambiarEtapaPez(-1)"
          >
            Anterior
          </UButton>
          <UButton
            class="min-h-11 flex-1 justify-center"
            :disabled="etapaPez === ETAPAS_PEZ.length - 1"
            @click="cambiarEtapaPez(1)"
          >
            Siguiente
          </UButton>
        </div>
        <p class="mt-2 text-xs text-slate-300">
          Arrastra para girar. Pellizca para acercar o usa la rueda del mouse.
        </p>
      </div>
    </div>
    <div class="absolute inset-x-4 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-10 mx-auto flex max-w-lg gap-3">
      <UButton
        class="min-h-11 flex-1 justify-center"
        color="primary"
        :loading="cargando"
        :disabled="cargando"
        @click="iniciar"
      >
        {{ activo ? 'Reiniciar' : estado === 'pausado' ? 'Reanudar cámara' : 'Iniciar cámara' }}
      </UButton>
      <UButton
        class="min-h-11 flex-1 justify-center"
        color="neutral"
        variant="solid"
        @click="salir"
      >
        Salir
      </UButton>
    </div>
  </section>
</template>
