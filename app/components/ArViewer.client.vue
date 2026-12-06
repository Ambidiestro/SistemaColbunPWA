<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { cargarMotorAr } from '~~/lib/ar/motor'
import { capturarCamara, leerRecursoAr, validarGlb, validarUrlAr } from '~~/lib/ar/recursos'
import { activarGestos } from '~~/lib/ar/gestos'
import { crearPresentacion, DISTANCIA_MODELO, type ModeloAr, type MotorThree, type ObjetoAr } from '~~/lib/ar/modelo'
import { presentaciones, type EtapaAr } from '~~/shared/estaciones'
import { narracionDeEtapa } from '~~/shared/narraciones'
import { limiteReproduccion, type EstadoVoz } from '~~/lib/ar/reproduccion'
import { prepararInformacion, type MotorInformacion } from '~~/lib/ar/informacion'
import { fichaDeEtapa } from '~~/shared/informacion'
import { crearSeguimiento, CONFIG_SEGUIMIENTO, type MotorSeguimiento } from '~~/lib/ar/seguimiento'
import type { PuntoInformacion } from '~~/lib/ar/etiquetas'
import { detalleExploracion } from '~~/shared/exploracion'
import { combinarTargets, crearSelectorTarget, type CompiladorTargets } from '~~/lib/ar/targets'
import type { Estacion } from '~~/shared/catalogo'

const { t, idioma } = useIdioma()

const props = defineProps<{ idEstacion: number, urlGlb: string, urlMind: string, catalogoLibre?: readonly Estacion[] }>()
const libre = computed(() => !!props.catalogoLibre?.length)
const seleccionada = ref({ id: props.idEstacion, urlGlb: props.urlGlb, urlMind: props.urlMind })
const idActivo = computed(() => seleccionada.value.id)
const configuracion = computed(() => presentaciones[idActivo.value])
const provisional = computed(() => configuracion.value?.recursoProvisional === seleccionada.value.urlGlb)
const emit = defineEmits<{
  salir: []
  detectado: [idEstacion: number]
  explorado: [idEstacion: number]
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
  object3D: ObjetoAr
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
  cargaModelo?: AbortController
  modelo?: ModeloAr & Nodo
  presentacion?: ReturnType<typeof crearPresentacion>
  frame?: number
  anterior?: number
  reconocida?: boolean
  reanudarAlDetectar?: boolean
  informacion?: ReturnType<typeof prepararInformacion>
  framePunto?: number
  cambiarAnclaje?: (modo: 'camara' | 'marcador') => void
}

const superficie = ref<HTMLDivElement>()
const cabecera = ref<HTMLDivElement>()
const panel = ref<HTMLDivElement>()
const fichaAbierta = ref(false)
const botonFicha = ref<HTMLButtonElement>()
const controles = ref<{ reproducir: () => void }>()
const punto = ref<PuntoInformacion | null>(null)
const resaltado = ref(false)
const detalle = computed(() => detalleExploracion(idActivo.value, etapaActual.value, idioma.value, t(etapas.value[etapaActual.value]?.nombre)))
const ficha = computed(() => fichaDeEtapa(idActivo.value, etapaActual.value, idioma.value))
const cambiandoModelo = ref(false)
const estado = ref<'listo' | 'cargando' | 'buscando' | 'detectado' | 'pausado' | 'error'>('listo')
const mensaje = ref('')
const aviso = ref('')
const etapas = ref<readonly EtapaAr[]>([])
const etapaActual = ref(0)
const reproduciendo = ref(false)
const enPaseo = ref(false)
const escenarioQuibar = ref<HTMLElement>()
const reservaQuibar = ref(160)
const revisionRelato = ref(0)
const voz = ref<EstadoVoz>('sin-audio')
const modoGesto = ref<'girar' | 'mover'>('girar')
const modoAnclaje = ref<'camara' | 'marcador'>(configuracion.value?.anclaje ?? 'camara')
const reconocida = ref(false)
const vistaSinQr = ref(false)
const elegirEstacion = ref(false)
const recuperando = ref(false)
const cargando = computed(() => estado.value === 'cargando')
const activo = computed(() => ['buscando', 'detectado'].includes(estado.value))
const estadoTexto = computed(() => ({
  listo: 'Activa la cámara para comenzar.',
  cargando: vistaSinQr.value ? 'Preparando el modelo 3D…' : 'Preparando el modelo y la cámara…',
  buscando: libre.value ? 'Escanea el QR de cualquier estación' : 'Apunta al QR de esta estación',
  detectado: vistaSinQr.value ? 'Vista 3D sin QR · Arrastra para explorar' : libre.value ? 'Escanea otro QR para cambiar de estación' : modoAnclaje.value === 'camara' ? 'Puedes apartar la cámara del QR' : recuperando.value ? 'Recuperando el QR…' : 'Sigue el QR con la cámara',
  pausado: vistaSinQr.value ? 'Vista 3D en pausa. Puedes reanudarla sin cámara.' : 'Cámara apagada. Puedes reanudar la experiencia.',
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
  cambiandoModelo.value = false
  const actual = sesion
  sesion = undefined
  if (!actual) return
  reproduciendo.value = false
  fichaAbierta.value = false
  punto.value = null
  resaltado.value = false
  cancelAnimationFrame(actual.framePunto ?? 0)
  cancelAnimationFrame(actual.frame ?? 0)
  actual.abort.abort()
  actual.cargaModelo?.abort()
  actual.resize?.disconnect()
  actual.presentacion?.liberar()
  actual.informacion?.liberar()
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

async function iniciar(sinQr = false) {
  if (cargando.value || document.hidden) return
  detener()
  vistaSinQr.value = sinQr
  if (sinQr) modoAnclaje.value = 'camara'
  const actual: Sesion = { abort: new AbortController() }
  sesion = actual
  const { signal } = actual.abort
  const catalogo = libre.value ? [...props.catalogoLibre!] : [{ ...seleccionada.value }]
  let indiceTarget = libre.value ? -1 : 0
  let targetFallido = -1
  reconocida.value = false
  recuperando.value = false
  estado.value = 'cargando'
  mensaje.value = ''
  aviso.value = ''
  try {
    if (!sinQr && (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia)) {
      throw new Error('La cámara requiere HTTPS y un navegador compatible.')
    }
    if (!catalogo.length || catalogo.some(e => !presentaciones[e.id])) throw new Error('Estación no encontrada.')
    await cargarMotorAr(!sinQr)
    signal.throwIfAborted()
    const buffers: ArrayBuffer[] = []
    let targets: ArrayBuffer | undefined
    if (!sinQr) {
      for (const estacion of catalogo) buffers.push(await leerRecursoAr(validarUrlAr(estacion.urlMind, 'mind'), signal))
      const { Compiler } = (window as unknown as { MINDAR: { IMAGE: { Compiler: new () => CompiladorTargets } } }).MINDAR.IMAGE
      targets = libre.value ? combinarTargets(Compiler, buffers) : buffers[0]!
    }
    signal.throwIfAborted()

    const scene = document.createElement('a-scene') as Escena
    actual.scene = scene
    scene.setAttribute('embedded', '')
    scene.setAttribute('xr-mode-ui', 'enabled: false')
    scene.setAttribute('device-orientation-permission-ui', 'enabled: false')
    scene.setAttribute('loading-screen', 'enabled: false')
    scene.setAttribute('renderer', 'alpha: true; antialias: false; colorManagement: true')
    scene.setAttribute('gltf-model', 'dracoDecoderPath:; basisTranscoderPath:; meshoptDecoderPath:')
    scene.setAttribute('inspector', 'url:')
    scene.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:1'
    const camera = document.createElement('a-camera') as HTMLElement & { object3D: ObjetoAr }
    camera.setAttribute('position', '0 0 0')
    camera.setAttribute('look-controls', 'enabled: false')
    camera.setAttribute('wasd-controls', 'enabled: false')
    const anchor = document.createElement('a-entity') as Ancla
    // Cada estación tiene su propio .mind: su primer target siempre es el índice 0.
    if (!sinQr) anchor.setAttribute('mindar-image-target', 'targetIndex: 0')
    const contenedor = document.createElement('a-entity') as HTMLElement & { object3D: ObjetoAr }
    if (modoAnclaje.value === 'camara') {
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
    const three = (window as unknown as { AFRAME: { THREE: MotorThree & MotorInformacion & MotorSeguimiento } }).AFRAME.THREE
    let seguimiento = crearSeguimiento(three)
    let aplicada: number[] | null = null
    let dimensiones: number[][] = []
    let redimensionar = () => {}
    const detectar = () => {
      if (cambiandoModelo.value || !actual.presentacion) return
      estado.value = 'detectado'
      contenedor.object3D.visible = true
      reconocida.value = true
      if (!actual.reconocida) {
        actual.reconocida = true
        prepararRelato()
        establecerReproduccion(true)
      } else if (actual.reanudarAlDetectar) establecerReproduccion(true, false)
      actual.reanudarAlDetectar = false
      if (sinQr) emit('explorado', idActivo.value)
      else emit('detectado', idActivo.value)
    }
    const cargarEstacion = async (indice: number, matriz?: number[]) => {
      actual.cargaModelo?.abort()
      const carga = new AbortController()
      actual.cargaModelo = carga
      const cancelar = () => carga.abort()
      signal.addEventListener('abort', cancelar, { once: true })
      const estacion = catalogo[indice]!
      indiceTarget = indice
      establecerReproduccion(false)
      fichaAbierta.value = false
      cambiandoModelo.value = true
      estado.value = 'buscando'
      reconocida.value = false
      actual.reconocida = false
      actual.reanudarAlDetectar = false
      seleccionada.value = estacion
      etapaActual.value = 0
      etapas.value = []
      revisionRelato.value++
      punto.value = null
      resaltado.value = false
      actual.presentacion?.liberar()
      actual.informacion?.liberar()
      actual.presentacion = undefined
      actual.informacion = undefined
      if (actual.modelo) liberarModelo(actual.modelo)
      actual.modelo = undefined
      // La escena, el vídeo y el controlador sobreviven al cambio de modelo.
      const hijos = [...(contenedor.object3D as ObjetoAr & { children: ObjetoAr[] }).children]
      hijos.forEach(hijo => contenedor.object3D.remove(hijo))
      contenedor.replaceChildren()
      contenedor.object3D.visible = false
      if (actual.modelUrl) URL.revokeObjectURL(actual.modelUrl)
      actual.modelUrl = undefined
      seguimiento = crearSeguimiento(three)
      aplicada = null
      anchor.components['mindar-image-target']?.updateWorldMatrix(null)
      if (dimensiones[indice]) anchor.components['mindar-image-target'].setupMarker(dimensiones[indice]!)
      if (matriz) seguimiento.recibir(matriz, performance.now())
      let blob: string | undefined
      try {
        const buffer = await leerRecursoAr(validarUrlAr(estacion.urlGlb, 'glb'), carga.signal)
        validarGlb(buffer)
        const entity = document.createElement('a-entity')
        contenedor.append(entity)
        let modelo: (ModeloAr & Nodo) | undefined
        entity.addEventListener('model-loaded', (event) => {
          const cargado = (event as CustomEvent<{ model: ModeloAr & Nodo }>).detail.model
          if (carga.signal.aborted) liberarModelo(cargado)
          else modelo = cargado
        }, { once: true })
        const loaded = esperar(entity, 'model-loaded', carga.signal, 'model-error')
        blob = URL.createObjectURL(new Blob([buffer], { type: 'model/gltf-binary' }))
        entity.setAttribute('gltf-model', blob)
        await loaded
        carga.signal.throwIfAborted()
        if (!modelo) throw new Error('No se pudo leer la escena del GLB.')
        actual.modelo = modelo
        actual.modelUrl = blob
        blob = undefined
        actual.informacion = prepararInformacion(three, modelo, estacion.id)
        actual.presentacion = crearPresentacion(three, modelo, contenedor.object3D, { ...presentaciones[estacion.id]!, anclaje: modoAnclaje.value })
        etapas.value = actual.presentacion.etapas
        aviso.value = actual.presentacion.aviso
        redimensionar()
        cambiandoModelo.value = false
        if (matriz && (modoAnclaje.value === 'camara' || seguimiento.leer(performance.now()).matriz)) detectar()
      } catch (error) {
        if (!carga.signal.aborted) {
          cambiandoModelo.value = false
          if (!libre.value || sinQr) throw error
          aviso.value = 'No se pudo cargar esta estación. Comprueba las descargas y vuelve a escanear.'
          targetFallido = indice
          indiceTarget = -1
        }
      } finally {
        signal.removeEventListener('abort', cancelar)
        if (blob) URL.revokeObjectURL(blob)
      }
    }
    if (!libre.value || sinQr) await cargarEstacion(Math.max(0, catalogo.findIndex(e => e.id === idActivo.value)))
    signal.throwIfAborted()

    let video: HTMLVideoElement | undefined
    let controller: Controlador | undefined
    if (!sinQr) {
      video = document.createElement('video')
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
      const elegirTarget = crearSelectorTarget()
      controller = new Controller({
        inputWidth: video.videoWidth, inputHeight: video.videoHeight, maxTrack: 1,
        ...CONFIG_SEGUIMIENTO,
        onUpdate: (data: Actualizacion) => {
          if (signal.aborted || data.type !== 'updateMatrix' || data.targetIndex === undefined) return
          const indice = data.targetIndex
          if (!data.worldMatrix && indice === targetFallido) targetFallido = -1
          if (indice === indiceTarget) seguimiento.recibir(data.worldMatrix ?? null, performance.now())
          if (libre.value && catalogo[indice] && indice !== indiceTarget && indice !== targetFallido && !fichaAbierta.value
            && elegirTarget(indice, !!data.worldMatrix, performance.now())) void cargarEstacion(indice, data.worldMatrix!)
        }
      })
      actual.controller = controller
      const { dimensions } = controller.addImageTargetsFromBuffer(targets!)
      dimensiones = dimensions
      if (dimensions.length !== catalogo.length) throw new Error('Los QR no coinciden con el catálogo.')
      anchor.components['mindar-image-target'].setupMarker(dimensions[0]!)
    }
    const resize = () => {
      if (signal.aborted || !superficie.value) return
      const { clientWidth: width, clientHeight: height } = superficie.value
      if (!width || !height) return
      scene.resize()
      if (controller && video) {
        const p = controller.getProjectionMatrix()
        const renderedHeight = video.videoHeight * Math.max(width / video.videoWidth, height / video.videoHeight)
        Object.assign(scene.camera, {
          aspect: width / height,
          fov: 2 * Math.atan(height / renderedHeight / p[5]!) * 180 / Math.PI,
          near: p[14]! / (p[10]! - 1), far: p[14]! / (p[10]! + 1)
        })
      } else Object.assign(scene.camera, { aspect: width / height, fov: 45, near: 0.01, far: 1000 })
      scene.camera.updateProjectionMatrix()
      const proyeccion = scene.camera.projectionMatrix.elements
      // Reserva el suelo del presentador y los controles superiores, sin achicar
      // el vídeo ni desplazar físicamente el modelo cuando está unido al QR.
      reservaQuibar.value = (escenarioQuibar.value?.clientHeight ?? 150) + 12
      const arriba = height < 300 ? 88 : 110
      if (modoAnclaje.value === 'camara') contenedor.object3D.position.y = (reservaQuibar.value - arriba) / height * DISTANCIA_MODELO / proyeccion[5]!
      actual.presentacion?.resize(proyeccion, Math.max(0.2, Math.min(0.85, (height - reservaQuibar.value - arriba) / height)))
    }
    redimensionar = resize
    actual.resize = new ResizeObserver(resize)
    actual.resize.observe(superficie.value!)
    if (cabecera.value) actual.resize.observe(cabecera.value)
    if (panel.value) actual.resize.observe(panel.value)
    resize()
    actual.cambiarAnclaje = (modo) => {
      const enPantalla = modo === 'camara'
      const disponible = !!seguimiento.leer(performance.now()).matriz
      const continuar = reproduciendo.value || actual.reanudarAlDetectar
      ;(enPantalla ? camera : anchor).object3D.add(contenedor.object3D)
      contenedor.object3D.position.set(0, 0, enPantalla ? -DISTANCIA_MODELO : 0)
      contenedor.object3D.visible = !!actual.reconocida
      actual.presentacion?.cambiarAnclaje(modo)
      if (actual.reconocida) {
        estado.value = enPantalla || disponible ? 'detectado' : 'buscando'
        if (estado.value === 'buscando') {
          actual.reanudarAlDetectar = continuar
          establecerReproduccion(false)
        } else if (continuar) {
          actual.reanudarAlDetectar = false
          establecerReproduccion(true, false)
        }
      }
      resize()
    }
    let ultimoPunto = 0
    const seguirPunto = (ahora: number) => {
      if (signal.aborted) return
      const lectura = seguimiento.leer(ahora)
      recuperando.value = lectura.recuperando
      if (lectura.matriz !== aplicada) {
        aplicada = lectura.matriz
        anchor.components['mindar-image-target']?.updateWorldMatrix(aplicada)
      }
      if (ahora - ultimoPunto >= 50) {
        ultimoPunto = ahora
        const area = superficie.value
        punto.value = estado.value === 'detectado' && area
          ? actual.informacion?.posicion(etapaActual.value, scene.camera, area.clientWidth, area.clientHeight) ?? null
          : null
        if (punto.value) punto.value.reservaInferior = reservaQuibar.value
      }
      actual.framePunto = requestAnimationFrame(seguirPunto)
    }
    actual.framePunto = requestAnimationFrame(seguirPunto)
    anchor.addEventListener('targetFound', detectar, { signal })
    anchor.addEventListener('targetLost', () => {
      if (modoAnclaje.value === 'camara' || cambiandoModelo.value) return
      actual.reanudarAlDetectar = reproduciendo.value
      establecerReproduccion(false)
      estado.value = 'buscando'
      emit('perdido', idActivo.value)
    }, { signal })
    if (controller && video) controller.dummyRun(video)
    if (scene.canvas) activarGestos(scene.canvas, { girar: (x, y) => actual.presentacion?.girar(x, y), acercar: f => actual.presentacion?.acercar(f), mover: (x, y) => actual.presentacion?.mover(x, y) }, signal, () => estado.value === 'detectado', () => modoGesto.value, (x, y) => {
      if (actual.informacion?.contiene(x, y, scene.camera)) void abrirFicha()
    })
    if (sinQr) detectar()
    else if (controller && video) {
      estado.value = 'buscando'
      controller.processVideo(video)
    }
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

function abrirSinQr(id = idActivo.value) {
  if (cargando.value) return
  const estacion = props.catalogoLibre?.find(e => e.id === id)
  if (libre.value && !estacion) return
  if (estacion) seleccionada.value = estacion
  elegirEstacion.value = false
  void iniciar(true)
}

function solicitarSinQr() {
  if (libre.value) {
    establecerReproduccion(false)
    elegirEstacion.value = true
  } else abrirSinQr()
}

function prepararRelato() {
  voz.value = narracionDeEtapa(seleccionada.value, etapaActual.value, undefined, idioma.value)?.urlAudio
    ? 'cargando'
    : 'sin-audio'
}

function fotograma(actual: Sesion, ahora: number) {
  if (sesion !== actual || actual.abort.signal.aborted || !reproduciendo.value || document.hidden) return
  const vista = actual.presentacion!
  const delta = actual.anterior === undefined ? 0 : Math.min(0.1, (ahora - actual.anterior) / 1000)
  actual.anterior = ahora
  // La voz en carga detiene el reloj 3D; al final de etapa se espera al MP3.
  if (!enPaseo.value && voz.value !== 'cargando' && voz.value !== 'bloqueado') {
    const siguiente = etapas.value[etapaActual.value + 1]?.segundo ?? vista.duracion
    const avance = vista.avanzar(delta, limiteReproduccion(siguiente, vista.duracion, voz.value, etapas.value[etapaActual.value]?.espera))
    if (avance.indice !== etapaActual.value) {
      etapaActual.value = avance.indice
      prepararRelato()
    }
    if ((avance.finalizado || !vista.animable) && ['sin-audio', 'finalizado', 'error'].includes(voz.value)) {
      establecerReproduccion(false)
      return
    }
  }
  actual.frame = requestAnimationFrame(ahora => fotograma(actual, ahora))
}

function establecerReproduccion(valor: boolean, repetirAlFinal = true) {
  const actual = sesion
  const vista = actual?.presentacion
  if (!actual || !vista || (valor && estado.value !== 'detectado')) return
  cancelAnimationFrame(actual.frame ?? 0)
  actual.anterior = undefined
  if (valor && repetirAlFinal && vista.animable && vista.estado().finalizado) {
    vista.ir(0)
    etapaActual.value = 0
    revisionRelato.value++
    prepararRelato()
  }
  reproduciendo.value = valor
  if (valor) {
    vista.reproducir(false)
    actual.frame = requestAnimationFrame(ahora => fotograma(actual, ahora))
  } else vista.pausar()
}

function cambiarVoz(estadoVoz: EstadoVoz) {
  voz.value = estadoVoz
  if (estadoVoz === 'bloqueado') establecerReproduccion(false)
}

function irAEtapa(indice: number) {
  if (estado.value !== 'detectado') return
  fichaAbierta.value = false
  try {
    if (!sesion?.presentacion?.ir(indice)) return
    etapaActual.value = indice
    revisionRelato.value++
    prepararRelato()
    establecerReproduccion(true, false)
  } catch {
    aviso.value = 'No se pudo encuadrar esta etapa. Reinicia el visor y revisa el GLB.'
  }
}

function cambiarEtapa(paso: -1 | 1) {
  const siguiente = etapaActual.value + paso
  if (estado.value !== 'detectado' || !etapas.value[siguiente]) return
  irAEtapa(siguiente)
}

function restablecerVista() {
  if (estado.value !== 'detectado') return
  resaltado.value = false
  sesion?.informacion?.quitarResaltado()
  sesion?.presentacion?.restablecer()
}

async function abrirFicha() {
  if (estado.value !== 'detectado' || !ficha.value) return
  establecerReproduccion(false)
  fichaAbierta.value = true
}
async function cerrarFicha(continuar = false) {
  fichaAbierta.value = false
  if (continuar) controles.value?.reproducir()
  await nextTick()
  botonFicha.value?.focus()
}
function resaltarDetalle() {
  if (resaltado.value) {
    sesion?.informacion?.quitarResaltado()
    resaltado.value = false
  } else resaltado.value = sesion?.informacion?.resaltar() ?? false
  void cerrarFicha()
}
watch(etapaActual, () => {
  resaltado.value = false
  sesion?.informacion?.quitarResaltado()
})

function salir() {
  establecerReproduccion(false)
  // La página confirma el desafío pendiente; cancelar conserva la experiencia.
  // Al salir realmente (o abrir la trivia), onBeforeUnmount libera cámara/WebGL.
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
watch(() => [props.idEstacion, props.urlGlb, props.urlMind, props.catalogoLibre], () => {
  detener()
  seleccionada.value = { id: props.idEstacion, urlGlb: props.urlGlb, urlMind: props.urlMind }
  estado.value = 'listo'
})
watch(modoAnclaje, modo => sesion?.cambiarAnclaje?.(modo))
onBeforeUnmount(() => {
  eventos.abort()
  detener()
})
</script>

<template>
  <section
    :class="$style.visor"
    class="fixed inset-0 z-50 isolate"
    :aria-label="t(`Visor AR estación ${idActivo}`)"
  >
    <header
      ref="cabecera"
      :class="$style.cabecera"
    >
      <div class="min-w-0 flex-1">
        <p class="brand-kicker">
          {{ t("Angostura AR") }}
        </p><h1 class="text-sm font-bold whitespace-nowrap sm:text-base">
          {{ libre ? t("Modo libre") : t("Estación") }} {{ reconocida || !libre ? t(idActivo) : '' }}
        </h1>
      </div>
      <button
        v-if="estado === 'detectado' && ficha"
        ref="botonFicha"
        type="button"
        class="ar-button"
        :aria-label="t('Información de esta etapa')"
        @click="abrirFicha"
      >
        <UIcon
          name="i-lucide-info"
          class="size-5"
        /><span class="hidden sm:inline">{{ t("Ficha") }}</span>
      </button>
      <CambioIdioma /><CambioTema />
      <button
        type="button"
        :class="$style.salir"
        :aria-label="t('Salir de la estación')"
        @click="salir"
      >
        <UIcon
          name="i-lucide-log-out"
          class="size-5"
        /><span>{{ t("Salir") }}</span>
      </button>
    </header>
    <div
      :class="$style.escenario"
      data-ar-viewport
    >
      <div
        ref="superficie"
        class="absolute inset-0 overflow-hidden"
        aria-hidden="true"
      />
      <p
        v-if="activo"
        :class="$style.estado"
        role="status"
        aria-live="polite"
      >
        <span :class="estado === 'detectado' && $style.detectada" />{{ t(cambiandoModelo ? 'Cargando la estación…' : estadoTexto) }}
      </p>
      <div
        v-if="activo && reconocida && !vistaSinQr"
        :class="$style.anclaje"
        role="group"
        :aria-label="t('Posición del modelo')"
      >
        <button
          type="button"
          :aria-pressed="modoAnclaje === 'camara'"
          @click="modoAnclaje = 'camara'"
        >
          <UIcon name="i-lucide-smartphone" />{{ t('Fijo en pantalla') }}
        </button>
        <button
          type="button"
          :aria-pressed="modoAnclaje === 'marcador'"
          @click="modoAnclaje = 'marcador'"
        >
          <UIcon name="i-lucide-scan-line" />{{ t('Seguir QR') }}
        </button>
      </div>
      <EtiquetaModelo
        v-if="punto && ficha && estado === 'detectado'"
        :punto="punto"
        :titulo="detalle.etiqueta"
        :resaltado="resaltado"
        @abrir="abrirFicha"
      />
      <div
        ref="escenarioQuibar"
        :class="$style.paseo"
        aria-hidden="true"
      />
      <div
        v-if="!activo"
        :class="$style.espera"
      >
        <span :class="$style.escaner"><UIcon
          name="i-lucide-scan-line"
          class="size-12"
        /></span>
        <h2 class="mt-5 text-2xl font-bold">
          {{ t(libre ? "Cuatro estaciones, una cámara" : "Una nueva forma de mirar") }}
        </h2>
        <p class="mt-3 max-w-sm text-sm leading-relaxed text-slate-300">
          {{ t(vistaSinQr ? "Explora el modelo sin cámara. Puedes girarlo, acercarte y escuchar a Quibar." : "Activa la cámara y encuadra el QR completo, con buena luz y sin reflejos. Tras reconocerlo, elige Fijo en pantalla o Seguir QR.") }}
        </p>
        <p class="mt-5 max-w-sm text-xs text-slate-400">
          {{ t(vistaSinQr ? "La vista 3D usa los recursos guardados del recorrido." : "La cámara se procesa en tu dispositivo. No enviamos imágenes.") }}
        </p>
        <p
          v-if="cargando || estado === 'error' || estado === 'pausado'"
          role="status"
          class="mt-4 max-w-sm text-sm text-white"
        >
          {{ t(estadoTexto) }}
        </p>
      </div>
    </div>
    <div
      ref="panel"
      :class="$style.panel"
    >
      <p
        v-if="aviso || provisional"
        role="status"
        class="mb-2 text-xs text-muted"
      >
        {{ t(aviso || 'Modelo de prueba: contenido en preparación.') }}
      </p>
      <slot name="avisos" />
      <ControlesAr
        ref="controles"
        v-model:modo-gesto="modoGesto"
        :id-estacion="idActivo"
        :libre="libre"
        :url-glb="seleccionada.urlGlb"
        :detectado="estado === 'detectado'"
        :activo="activo"
        :cargando="cargando || cambiandoModelo"
        :pausado="estado === 'pausado'"
        :etapas="etapas"
        :etapa-actual="etapaActual"
        :reproduciendo="reproduciendo"
        :revision-relato="revisionRelato"
        :escenario-quibar="escenarioQuibar"
        :sin-qr="vistaSinQr"
        @interludio="enPaseo = $event"
        @etapa="cambiarEtapa"
        @reproduccion="establecerReproduccion"
        @voz="cambiarVoz"
        @repetir="irAEtapa(etapaActual)"
        @restablecer="restablecerVista"
        @iniciar="iniciar(vistaSinQr)"
        @salir="salir"
      >
        <template #acciones>
          <slot name="acciones" />
        </template>
      </ControlesAr>
      <div
        v-if="!cargando"
        class="mt-2 flex flex-wrap justify-center gap-2"
      >
        <UButton
          v-if="!vistaSinQr || !activo || libre"
          icon="i-lucide-box"
          variant="outline"
          class="min-h-11"
          @click="solicitarSinQr"
        >
          {{ t(vistaSinQr && libre ? 'Cambiar estación' : 'No puedo escanear · Ver en 3D') }}
        </UButton>
        <UButton
          v-if="vistaSinQr"
          icon="i-lucide-scan-line"
          color="neutral"
          variant="outline"
          class="min-h-11"
          @click="iniciar(false)"
        >
          {{ t('Volver a escanear QR') }}
        </UButton>
      </div>
      <NuxtLink
        v-if="!libre && estado === 'listo'"
        to="/explorar"
        class="mt-3 block text-center text-sm font-bold text-primary"
      >{{ t('¿Prefieres escanear cualquier estación? Modo libre') }}</NuxtLink>
    </div>
    <PanelDialogo
      v-model="elegirEstacion"
      :titulo="t('Elige una estación sin QR')"
    >
      <p class="mb-4 text-sm text-muted">
        {{ t('Abre sus modelos y narraciones sin cámara. Tu pasaporte no cambia en modo libre.') }}
      </p>
      <div class="grid gap-3">
        <UButton
          v-for="estacion in catalogoLibre"
          :key="estacion.id"
          icon="i-lucide-box"
          variant="outline"
          class="min-h-12 whitespace-normal text-left"
          @click="abrirSinQr(estacion.id)"
        >
          {{ t(estacion.nombre) }}
        </UButton>
      </div>
    </PanelDialogo>
    <PanelDialogo
      v-model="fichaAbierta"
      :titulo="t(ficha?.titulo || 'Información de la etapa')"
      :etiqueta="t(`Estación ${idActivo} · Etapa ${etapaActual + 1} de ${etapas.length || 1}`)"
    >
      <div
        v-if="ficha"
        role="region"
        :aria-label="t('Información de la etapa')"
        class="space-y-4 text-base"
      >
        <div class="rounded-xl border border-primary/25 bg-primary/5 p-4">
          <p class="mb-2 text-sm font-bold text-primary">
            {{ t('Observa de cerca') }}
          </p>
          <p class="text-sm">
            {{ detalle.invitacion }}
          </p>
          <UButton
            v-if="punto"
            class="mt-3 min-h-11"
            icon="i-lucide-scan-search"
            color="neutral"
            variant="outline"
            @click="resaltarDetalle"
          >
            {{ t(resaltado ? 'Quitar resaltado' : 'Señalar en el modelo') }}
          </UButton>
        </div>
        <p class="text-xs text-muted">
          {{ t('Puedes tocar la parte señalada para abrir su ficha. Arrastrar sigue girando el modelo.') }}
        </p>
        <p
          v-for="parrafo in ficha.parrafos"
          :key="parrafo"
        >
          {{ t(parrafo) }}
        </p>
      </div>
      <template #acciones>
        <div class="flex flex-wrap items-center justify-between gap-3">
          <span class="text-xs text-muted">{{ t("Modelo y voz en pausa") }}</span><UButton
            icon="i-lucide-play"
            class="min-h-12"
            @click="cerrarFicha(true)"
          >
            {{ t("Continuar exploración") }}
          </UButton>
        </div>
      </template>
    </PanelDialogo>
  </section>
</template>

<style module>
.visor { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr) auto; height: 100dvh; padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); background: var(--ui-bg); color: var(--ui-text); }
.cabecera { display: flex; align-items: center; gap: .6rem; padding: .65rem 1rem; border-bottom: 1px solid var(--ui-border); background: var(--ui-bg-elevated); }
.salir { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .1rem; min-width: 44px; min-height: 44px; font-size: .6rem; cursor: pointer; }
.escenario { position: relative; overflow: hidden; background: #0b1c29; }
.paseo { --quibar-alto: clamp(120px, 19dvh, 160px); --quibar-ancho: calc(var(--quibar-alto) * .75); position: absolute; bottom: 0; left: max(12px, calc((100% - 1000px) / 2)); right: calc(max(12px, (100% - 1000px) / 2) + var(--quibar-ancho)); height: var(--quibar-alto); pointer-events: none; z-index: 4; }
@media (max-height: 450px) and (orientation: landscape) { .paseo { --quibar-alto: 80px; } }
.estado { position: absolute; top: .75rem; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: .4rem; max-width: calc(100% - 1.5rem); padding: .4rem .75rem; background: #071d2de6; color: white; font-size: .7rem; border: 1px solid #ffffff30; border-radius: 2rem; pointer-events: none; white-space: nowrap; }
.estado > span { width: 6px; height: 6px; border-radius: 50%; background: #ff8031; flex-shrink: 0; }
.estado > .detectada { background: #8bbb2f; }
.anclaje { position: absolute; z-index: 4; left: 50%; top: 3.25rem; transform: translateX(-50%); display: flex; max-width: calc(100% - 1rem); padding: 3px; border: 1px solid #ffffff40; border-radius: .85rem; background: #071d2deb; box-shadow: 0 3px 12px #0002; }
.anclaje button { display: flex; align-items: center; justify-content: center; gap: .35rem; min-height: 44px; padding: .5rem .65rem; border-radius: .65rem; font-size: .75rem; font-weight: 700; color: white; white-space: nowrap; cursor: pointer; }
.anclaje button[aria-pressed="true"] { background: #bcefff; color: #073e54; }
.punto { position: absolute; z-index: 3; display: grid; place-items: center; width: 44px; height: 44px; transform: translate(-50%, -50%); border: 2px solid white; border-radius: 50%; background: #006e8e; color: white; box-shadow: 0 0 0 5px #00b2e64a, 0 3px 14px #0007; cursor: pointer; }
.espera { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 1.5rem; text-align: center; color: white; overflow-y: auto; }
.escaner { display: grid; place-items: center; width: 88px; height: 88px; border-radius: 1.5rem; border: 1px solid #00b2e650; background: #00b2e612; color: #73d6f2; }
.panel { width: 100%; padding: .65rem max(1rem, calc((100% - 1100px) / 2)); background: var(--ui-bg-elevated); border-top: 1px solid var(--ui-border); }
@media (max-width: 760px) { .cabecera { padding: .5rem .75rem; gap: .35rem; } .panel { padding: .5rem .75rem; } }
@media (max-width: 359px) { .cabecera :global(.brand-kicker) { font-size: .5rem; letter-spacing: .08em; white-space: nowrap; } }
@media (max-height: 450px) and (orientation: landscape) { .cabecera { padding: .25rem .75rem; } .cabecera > div:first-child { display: flex; align-items: center; gap: .75rem; } .panel { padding: .25rem .75rem; } .espera { padding: .5rem; } .escaner { display: none; } .espera h2 { margin-top: 0; font-size: 1.1rem; } .espera p { margin-top: .35rem; } }
</style>
