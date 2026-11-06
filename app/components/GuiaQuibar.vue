<script setup lang="ts">
import { narracionesDeEstacion } from '~~/shared/narraciones'
import { duracionLectura, posicionLectura, progresoLectura } from '~~/lib/ar/lectura'

const props = defineProps<{ idEstacion: number, urlGlb: string, etapa: number }>()
const guia = computed(() => {
  const piezas = narracionesDeEstacion({ id: props.idEstacion, urlGlb: props.urlGlb })
  return piezas.find(n => n.etapa === props.etapa) ?? piezas.find(n => n.etapa === undefined)
})
const titulo = computed(() => guia.value?.titulo ?? '¡Exploremos juntos!')
const texto = computed(() => guia.value?.transcripcion ?? '¡Hola! Soy Quibar, tu compañero de exploración en Angostura.\n\nGira el modelo con un dedo. Pellizca con dos para acercarte a sus detalles. En Menú puedes elegir Mover o restablecer la vista.\n\nRecorre las etapas con las flechas. Cuando termines de observar, abre Menú y responde el desafío. ¡Vamos a descubrir!')
const parrafos = computed(() => texto.value.split(/\n+/u).filter(p => p.trim()))
const tituloId = useId()
const dialogo = ref<HTMLDialogElement>()
const audio = ref<HTMLAudioElement>()
const ventana = ref<HTMLDivElement>()
const cinta = ref<HTMLDivElement>()
const abierto = ref(false)
const perspectiva = ref(true)
const movimientoReducido = ref(false)
const reproduciendo = ref(false)
const error = ref('')
const segundos = ref(0)
const duracionAudio = ref(0)
const altoVentana = ref(260)
const altoTexto = ref(300)
const duracion = computed(() => guia.value ? duracionAudio.value : duracionLectura(texto.value))
const progreso = computed(() => progresoLectura(segundos.value, duracion.value))
const desplazamiento = computed(() => posicionLectura(progreso.value, altoVentana.value, altoTexto.value))
const eventos = new AbortController()
let resize: ResizeObserver | undefined
let frame = 0
let anterior = 0

function pararReloj() {
  cancelAnimationFrame(frame)
  frame = 0
  anterior = 0
}
function medir() {
  altoVentana.value = ventana.value?.clientHeight || 260
  altoTexto.value = cinta.value?.offsetHeight || 300
}
function avanzar(ahora: number) {
  if (!abierto.value || !reproduciendo.value || document.hidden) {
    pararReloj()
    return
  }
  if (audio.value) segundos.value = audio.value.currentTime
  else if (anterior) segundos.value = Math.min(duracion.value, segundos.value + (ahora - anterior) / 1000)
  anterior = ahora
  if (!audio.value && progreso.value >= 1) {
    pausar()
    return
  }
  frame = requestAnimationFrame(avanzar)
}
function iniciarReloj() {
  pararReloj()
  reproduciendo.value = true
  if (!abierto.value || document.hidden) pausar()
  else if (perspectiva.value) frame = requestAnimationFrame(avanzar)
}
function pausar() {
  audio.value?.pause()
  reproduciendo.value = false
  pararReloj()
}
function sincronizarAudio() {
  if (!audio.value) return
  segundos.value = audio.value.currentTime
  const valor = audio.value.duration
  duracionAudio.value = Number.isFinite(valor) && valor > 0 ? valor : 0
}
async function reproducir() {
  error.value = ''
  if (progreso.value >= 1) reiniciar()
  if (!audio.value) {
    iniciarReloj()
    return
  }
  try {
    await audio.value.play()
  } catch {
    if (abierto.value) error.value = 'No se pudo reproducir el audio. Puedes leer el texto fijo.'
  }
}
function reiniciar() {
  pausar()
  segundos.value = 0
  if (audio.value) audio.value.currentTime = 0
}
function abrir() {
  if (!dialogo.value || dialogo.value.open) return
  dialogo.value.showModal()
  abierto.value = true
  void nextTick(medir)
}
function cerrar() {
  dialogo.value?.close()
}
function alCerrar() {
  abierto.value = false
  reiniciar()
}
function cambiarLectura(animada: boolean) {
  // La preferencia del sistema elige el inicio; el visitante puede activar el efecto.
  perspectiva.value = animada
  if (!perspectiva.value && !audio.value) pausar()
  else if (reproduciendo.value) iniciarReloj()
  void nextTick(medir)
}
function falloAudio() {
  pausar()
  error.value = 'Audio no disponible. Puedes leer el texto fijo y comprobar tus descargas.'
  cambiarLectura(false)
}
watch(() => [props.idEstacion, props.urlGlb, props.etapa], () => {
  cerrar()
  alCerrar()
  duracionAudio.value = 0
  error.value = ''
}, { flush: 'sync' })
onMounted(() => {
  const preferencia = matchMedia('(prefers-reduced-motion: reduce)')
  const aplicarPreferencia = () => {
    movimientoReducido.value = preferencia.matches
    if (preferencia.matches) cambiarLectura(false)
  }
  aplicarPreferencia()
  preferencia.addEventListener('change', aplicarPreferencia, { signal: eventos.signal })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pausar()
  }, { signal: eventos.signal })
  window.addEventListener('pagehide', pausar, { signal: eventos.signal })
  resize = new ResizeObserver(medir)
  if (ventana.value) resize.observe(ventana.value)
  if (cinta.value) resize.observe(cinta.value)
})
onBeforeUnmount(() => {
  eventos.abort()
  resize?.disconnect()
  pausar()
  cerrar()
  audio.value?.removeAttribute('src')
  audio.value?.load()
})
</script>

<template>
  <div class="min-w-0 flex-1">
    <button
      type="button"
      class="flex min-h-12 w-full items-center gap-2 rounded-xl bg-emerald-950 px-3 text-left text-emerald-50 ring-1 ring-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      aria-haspopup="dialog"
      aria-label="Abrir guía de Quibar"
      @click="abrir"
    >
      <img
        src="/images/quibar-v1.png"
        alt=""
        width="32"
        height="44"
        class="h-11 w-8 object-contain"
      >
      <span class="truncate text-sm font-semibold">Quibar</span>
    </button>
    <dialog
      ref="dialogo"
      :class="$style.dialogo"
      :aria-labelledby="tituloId"
      @close="alCerrar"
      @click="event => { if (event.target === dialogo) cerrar() }"
    >
      <div :class="$style.contenido">
        <header class="flex items-start justify-between gap-3">
          <div>
            <p class="text-xs font-semibold tracking-widest text-emerald-300 uppercase">
              Quibar · Estación {{ idEstacion }}
            </p>
            <h2
              :id="tituloId"
              class="mt-1 text-xl font-bold text-white"
            >
              {{ titulo }}
            </h2>
          </div>
          <UButton
            icon="i-lucide-x"
            color="neutral"
            variant="soft"
            class="min-h-11 min-w-11 justify-center"
            aria-label="Cerrar guía de Quibar"
            @click="cerrar"
          />
        </header>
        <div
          class="flex flex-wrap gap-2"
          role="group"
          aria-label="Presentación del texto"
        >
          <UButton
            color="neutral"
            :variant="perspectiva ? 'solid' : 'outline'"
            :aria-pressed="perspectiva"
            class="min-h-11"
            @click="cambiarLectura(true)"
          >
            En perspectiva
          </UButton>
          <UButton
            color="neutral"
            :variant="!perspectiva ? 'solid' : 'outline'"
            :aria-pressed="!perspectiva"
            class="min-h-11"
            @click="cambiarLectura(false)"
          >
            Texto fijo
          </UButton>
        </div>
        <div :class="$style.escena">
          <div
            ref="ventana"
            :class="[$style.ventana, !perspectiva && $style.ventana_fija]"
            :tabindex="!perspectiva ? 0 : undefined"
            aria-label="Relato de Quibar"
          >
            <div :class="$style.plano">
              <div
                ref="cinta"
                :class="$style.texto"
                :style="perspectiva ? { transform: `translateY(${desplazamiento}px)` } : undefined"
                :aria-hidden="perspectiva ? true : undefined"
              >
                <p
                  v-for="(parrafo, index) in parrafos"
                  :key="index"
                >
                  {{ parrafo }}
                </p>
              </div>
            </div>
          </div>
          <p
            v-if="perspectiva"
            class="sr-only"
          >
            {{ texto }}
          </p>
          <img
            src="/images/quibar-v1.png"
            alt="Quibar, un zorro explorador con sombrero y cámara"
            width="1086"
            height="1448"
            :class="$style.personaje"
          >
        </div>
        <p
          v-if="!guia"
          class="text-sm text-slate-300"
        >
          Guía de uso · Solo texto por ahora.
        </p>
        <p
          v-if="movimientoReducido && !perspectiva"
          class="text-xs text-slate-300"
        >
          Texto fijo según tu preferencia de movimiento reducido.
        </p>
        <audio
          v-if="guia"
          :key="guia.urlAudio"
          ref="audio"
          :src="guia.urlAudio"
          controls
          preload="none"
          crossorigin="anonymous"
          class="w-full"
          :aria-label="`Escuchar a Quibar: ${titulo}`"
          @playing="iniciarReloj"
          @pause="pausar"
          @waiting="pararReloj"
          @timeupdate="sincronizarAudio"
          @durationchange="sincronizarAudio"
          @seeked="sincronizarAudio"
          @ended="sincronizarAudio(); pausar()"
          @error="falloAudio"
        />
        <p
          v-if="error"
          role="alert"
          class="text-sm text-amber-200"
        >
          {{ error }}
        </p>
        <div class="flex flex-wrap gap-2">
          <UButton
            v-if="guia || perspectiva"
            :icon="reproduciendo ? 'i-lucide-pause' : 'i-lucide-play'"
            class="min-h-11 flex-1 justify-center"
            @click="reproduciendo ? pausar() : reproducir()"
          >
            {{ reproduciendo ? 'Pausar' : progreso >= 1 ? 'Repetir' : guia ? 'Escuchar' : 'Animar texto' }}
          </UButton>
          <UButton
            v-if="guia || perspectiva"
            color="neutral"
            variant="outline"
            class="min-h-11"
            @click="reiniciar"
          >
            Al inicio
          </UButton>
          <UButton
            color="neutral"
            variant="soft"
            class="min-h-11 flex-1 justify-center"
            @click="cerrar"
          >
            Volver al modelo
          </UButton>
        </div>
      </div>
    </dialog>
  </div>
</template>

<style module>
.dialogo {
  width: min(36rem, calc(100vw - 1.5rem));
  max-width: calc(100vw - 1.5rem);
  max-height: min(90dvh, 52rem);
  margin: auto;
  padding: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 1px solid #3c655a;
  border-radius: 1.5rem;
  color: #fff;
  background: #0d1e23;
  box-shadow: 0 24px 80px #0009;
}
.dialogo::backdrop { background: #020617b3; }
.contenido { display: grid; gap: .875rem; padding: 1.25rem; }
.escena {
  position: relative;
  min-height: 15rem;
  border-radius: 1rem;
  overflow: hidden;
  background: radial-gradient(ellipse at 65% 90%, #244f49, #091a22 75%);
  border: 1px solid #31504d;
}
.ventana {
  height: clamp(15rem, 36dvh, 22rem);
  margin-left: 30%;
  padding: 0 .75rem;
  overflow: hidden;
  perspective: 400px;
  perspective-origin: 50% 0;
  mask-image: linear-gradient(transparent, black 16%, black 95%, transparent);
}
.plano { height: 100%; transform: rotateX(18deg); transform-origin: 50% 100%; }
.texto { color: #ffe6a4; font-size: 1.125rem; font-weight: 600; line-height: 1.65; }
.texto p + p { margin-top: 1.25rem; }
.personaje { position: absolute; bottom: .75rem; left: .25rem; width: 29%; max-height: 85%; object-fit: contain; object-position: bottom; pointer-events: none; }
.ventana_fija { overflow-y: auto; perspective: none; mask-image: none; padding: 1rem .75rem; }
.ventana_fija .plano { transform: none; }
.ventana_fija .texto { color: #f1f5f9; font-size: 1rem; font-weight: 400; }
@media (max-width: 360px) {
  .contenido { padding: .875rem; }
  .texto { font-size: 1rem; }
}
</style>
