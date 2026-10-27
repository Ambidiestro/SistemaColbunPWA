<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { cargarMotorAr } from '~~/lib/ar/motor'
import { capturarCamara, leerRecursoAr, validarGlb, validarUrlAr } from '~~/lib/ar/recursos'
import { activarGestos } from '~~/lib/ar/gestos'
import { crearPresentacion, DISTANCIA_MODELO, type ModeloAr, type MotorThree, type ObjetoAr } from '~~/lib/ar/modelo'
import { presentaciones, type EtapaAr } from '~~/shared/estaciones'

const props = defineProps<{ idEstacion: number, urlGlb: string, urlMind: string }>()
const route = useRoute()
const idActivo = computed(() => Number(route.params.id))
const configuracion = computed(() => presentaciones[idActivo.value])
const provisional = computed(() => configuracion.value?.recursoProvisional === props.urlGlb)
const emit = defineEmits<{
  salir: []
  detectado: [idEstacion: number]
  perdido: [idEstacion: number]
  error: [mensaje: string]
}>()

type Disposable = { dispose: () => void }
type Material = Disposable & Record<string, unknown>
type Nodo = {
  traverse: (visit: (node: Nodo) => void) => void
  geometry?: Disposable
  material?: Material | Material[]
  skeleton?: Disposable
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
  inputLoader?: { tempPixelHandle?: { dataId: object } }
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
  modelUrl?: string
  presentacion?: ReturnType<typeof crearPresentacion>
}

const superficie = ref<HTMLDivElement>()
const cabecera = ref<HTMLDivElement>()
const panel = ref<HTMLDivElement>()
const estado = ref<'listo' | 'cargando' | 'buscando' | 'detectado' | 'pausado' | 'error'>('listo')
const mensaje = ref('')
const aviso = ref('')
const etapas = ref<readonly EtapaAr[]>([])
const etapaActual = ref(0)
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
  if (!actual) return
  actual.abort.abort()
  actual.resize?.disconnect()
  actual.presentacion?.liberar()
  etapas.value = []
  etapaActual.value = 0
  if (actual.controller) {
    const controller = actual.controller
    const procesando = controller.processingVideo
    controller.stopProcessVideo()
    // MindAR 1.2.5 termina el fotograma pendiente antes de liberar sus tensores.
    let liberado = false
    const liberar = () => {
      if (liberado) return
      liberado = true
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
      const dataId = controller.inputLoader?.tempPixelHandle?.dataId
      if (dataId) tf?.backend.disposeData(dataId)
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
  const id = idActivo.value
  const config = configuracion.value
  estado.value = 'cargando'
  mensaje.value = ''
  aviso.value = ''
  try {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('La cámara requiere HTTPS y un navegador compatible.')
    }
    if (!config || id !== props.idEstacion) throw new Error('La ruta y el catálogo de la estación no coinciden.')
    const glbUrl = validarUrlAr(props.urlGlb, 'glb')
    const mindUrl = validarUrlAr(props.urlMind, 'mind')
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
    const contenedor = document.createElement('a-entity') as HTMLElement & { object3D: ObjetoAr }
    contenedor.append(entity)
    if (config.anclaje === 'camara') {
      contenedor.setAttribute('visible', 'false')
      contenedor.setAttribute('position', `0 0 -${DISTANCIA_MODELO}`)
      camera.append(contenedor)
    } else anchor.append(contenedor)
    scene.append(camera, anchor)
    const loaded = esperar(scene, 'loaded', signal)
    superficie.value!.append(scene)
    await loaded
    scene.removeAttribute('inspector')
    scene.renderer?.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
    const modelLoaded = esperar(entity, 'model-loaded', signal, 'model-error')
    // GLTFLoader no cancela la decodificación cuando se abandona la estación.
    let modelo: ModeloAr | undefined
    entity.addEventListener('model-loaded', (event) => {
      const cargado = (event as CustomEvent<{ model: ModeloAr & Nodo }>).detail.model
      if (signal.aborted) liberarModelo(cargado)
      else modelo = cargado
    }, { once: true })
    actual.modelUrl = URL.createObjectURL(new Blob([model], { type: 'model/gltf-binary' }))
    entity.setAttribute('gltf-model', actual.modelUrl)
    await modelLoaded
    signal.throwIfAborted()
    if (!modelo) throw new Error('No se pudo leer la escena del GLB.')
    const three = (window as unknown as { AFRAME: { THREE: MotorThree } }).AFRAME.THREE
    actual.presentacion = crearPresentacion(three, modelo, contenedor.object3D, config)
    etapas.value = actual.presentacion.etapas
    aviso.value = actual.presentacion.aviso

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
      filterMinCF: 0.001, filterBeta: 1000,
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
      const proyeccion = scene.camera.projectionMatrix.elements
      const origen = superficie.value.getBoundingClientRect().top
      const arriba = Math.max(0, (cabecera.value?.getBoundingClientRect().bottom ?? origen) - origen + 12)
      const abajo = Math.max(arriba + 1, (panel.value?.getBoundingClientRect().top ?? origen + height) - origen - 12)
      if (config.anclaje === 'camara') {
        contenedor.object3D.position.y = (1 - (arriba + abajo) / height) * DISTANCIA_MODELO / proyeccion[5]!
      }
      actual.presentacion?.resize(proyeccion, (abajo - arriba) / height * 0.9)
    }
    actual.resize = new ResizeObserver(resize)
    actual.resize.observe(superficie.value!)
    if (cabecera.value) actual.resize.observe(cabecera.value)
    if (panel.value) actual.resize.observe(panel.value)
    resize()
    anchor.addEventListener('targetFound', () => {
      estado.value = 'detectado'
      if (config.anclaje === 'camara') {
        contenedor.object3D.visible = true
        // Tras reconocerlo, la exploración no necesita seguir procesando fotogramas.
        controller.stopProcessVideo()
      }
      emit('detectado', id)
    }, { signal })
    anchor.addEventListener('targetLost', () => {
      if (config.anclaje === 'camara') return
      estado.value = 'buscando'
      emit('perdido', id)
    }, { signal })
    controller.dummyRun(video)
    if (scene.canvas) activarGestos(scene.canvas, actual.presentacion, signal, () => estado.value === 'detectado')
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

function cambiarEtapa(paso: -1 | 1) {
  const siguiente = etapaActual.value + paso
  if (estado.value !== 'detectado' || !etapas.value[siguiente]) return
  try {
    if (sesion?.presentacion?.ir(siguiente)) etapaActual.value = siguiente
  } catch {
    aviso.value = 'No se pudo encuadrar esta etapa. Reinicia el visor y revisa el GLB.'
  }
}

function ajustarVista(accion: 'menos' | 'mas' | 'centrar') {
  if (estado.value !== 'detectado') return
  if (accion === 'centrar') sesion?.presentacion?.restablecer()
  else sesion?.presentacion?.acercar(accion === 'mas' ? 1.2 : 1 / 1.2)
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
watch(() => [route.params.id, props.idEstacion, props.urlGlb, props.urlMind], () => {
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
    <div
      ref="cabecera"
      class="pointer-events-none absolute inset-x-4 top-[max(1rem,env(safe-area-inset-top))] z-10 mx-auto max-w-lg rounded-xl bg-slate-950 px-4 py-3 text-center shadow-lg"
    >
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
      <p
        v-if="provisional"
        class="mt-1 text-sm text-amber-200"
      >
        Modelo de prueba: el contenido de esta estación está en preparación.
      </p>
    </div>
    <div
      ref="panel"
      class="absolute inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-10 mx-auto max-h-[45dvh] max-w-lg space-y-2 overflow-y-auto rounded-xl bg-slate-950 p-3"
    >
      <p
        v-if="aviso"
        role="alert"
        class="text-sm text-amber-200"
      >
        {{ aviso }}
      </p>
      <template v-if="estado === 'detectado'">
        <div
          v-if="etapas.length"
          class="flex items-center gap-2"
        >
          <UButton
            color="neutral"
            class="min-h-11"
            :disabled="etapaActual === 0"
            @click="cambiarEtapa(-1)"
          >
            Anterior
          </UButton>
          <p
            role="status"
            aria-live="polite"
            class="flex-1 text-center text-sm"
          >
            {{ etapaActual + 1 }}/{{ etapas.length }} · {{ etapas[etapaActual]?.nombre }}
          </p>
          <UButton
            color="neutral"
            class="min-h-11"
            :disabled="etapaActual === etapas.length - 1"
            @click="cambiarEtapa(1)"
          >
            Siguiente
          </UButton>
        </div>
        <p class="text-center text-xs text-slate-200">
          Arrastra para girar; pellizca o usa la rueda para acercar.
        </p>
        <div class="flex gap-2">
          <UButton
            class="min-h-11 flex-1 justify-center"
            color="neutral"
            aria-label="Alejar modelo"
            @click="ajustarVista('menos')"
          >
            −
          </UButton>
          <UButton
            class="min-h-11 flex-1 justify-center"
            color="neutral"
            @click="ajustarVista('centrar')"
          >
            Restablecer vista
          </UButton>
          <UButton
            class="min-h-11 flex-1 justify-center"
            color="neutral"
            aria-label="Acercar modelo"
            @click="ajustarVista('mas')"
          >
            +
          </UButton>
        </div>
      </template>
      <slot name="acciones" />
      <div class="flex gap-3">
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
    </div>
  </section>
</template>
