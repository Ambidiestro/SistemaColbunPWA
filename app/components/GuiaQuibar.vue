<script setup lang="ts">
import { narracionDeEtapa } from '~~/shared/narraciones'
import { duracionLectura, progresoLectura, fotogramaQuibar } from '~~/lib/ar/lectura'

const props = defineProps<{ idEstacion: number, urlGlb: string, etapa: number, oculto?: boolean }>()
const guia = computed(() => narracionDeEtapa({ id: props.idEstacion, urlGlb: props.urlGlb }, props.etapa))
const titulo = computed(() => guia.value?.titulo ?? '¡Exploremos juntos!')
const texto = computed(() => guia.value?.transcripcion ?? '¡Hola! Soy Quibar, tu compañero de exploración en Angostura.\n\nGira el modelo con un dedo. Pellizca con dos para acercarte a sus detalles. En Menú puedes elegir Mover o restablecer la vista.\n\nRecorre las etapas con las flechas. Cuando termines de observar, abre Menú y responde el desafío. ¡Vamos a descubrir!')
const parrafos = computed(() => texto.value.split(/\n+/u).filter(p => p.trim()))
const tituloId = useId()
const boton = ref<HTMLButtonElement>()
const burbujaId = useId()
const audio = ref<HTMLAudioElement>()
const ventana = ref<HTMLDivElement>()
const cinta = ref<HTMLDivElement>()
const abierto = ref(false)
const movimientoReducido = ref(false)
const reproduciendo = ref(false)
const solicitandoAudio = ref(false)
const error = ref('')
const segundos = ref(0)
const duracionAudio = ref(0)
const altoVentana = ref(56)
const altoTexto = ref(56)
const volumen = ref(1)
const avisoVolumen = ref('')
const duracion = computed(() => guia.value ? duracionAudio.value : duracionLectura(texto.value))
const progreso = computed(() => progresoLectura(segundos.value, duracion.value))
const fotograma = computed(() => fotogramaQuibar(segundos.value, reproduciendo.value && !props.oculto, movimientoReducido.value))
const desplazamiento = computed(() => -Math.max(0, altoTexto.value - altoVentana.value) * progreso.value)
const eventos = new AbortController()
let resize: ResizeObserver | undefined
let frame = 0
let anterior = 0
let solicitud = 0

function pararReloj() {
  cancelAnimationFrame(frame)
  frame = 0
  anterior = 0
}
function medir() {
  altoVentana.value = ventana.value?.clientHeight || 56
  altoTexto.value = cinta.value?.scrollHeight || 56
}
function avanzar(ahora: number) {
  if (!abierto.value || !reproduciendo.value || document.hidden) {
    pararReloj()
    return
  }
  if (guia.value && audio.value) segundos.value = audio.value.currentTime
  else if (anterior) segundos.value = Math.min(duracion.value, segundos.value + (ahora - anterior) / 1000)
  anterior = ahora
  if (!guia.value && progreso.value >= 1) {
    pausar()
    return
  }
  frame = requestAnimationFrame(avanzar)
}
function iniciarReloj() {
  if (guia.value && audio.value?.paused) return
  pararReloj()
  solicitandoAudio.value = false
  reproduciendo.value = true
  if (!abierto.value || props.oculto || document.hidden) pausar()
  else frame = requestAnimationFrame(avanzar)
}
function detenerAnimacion() {
  reproduciendo.value = false
  pararReloj()
}
function pausar() {
  solicitud++
  solicitandoAudio.value = false
  audio.value?.pause()
  detenerAnimacion()
}
function esperandoAudio() {
  detenerAnimacion()
  solicitandoAudio.value = !!audio.value && !audio.value.paused
}
function alBuscarAudio() {
  sincronizarAudio()
  if (audio.value && !audio.value.paused && audio.value.readyState >= 3) iniciarReloj()
}
function sincronizarAudio() {
  if (!audio.value) return
  segundos.value = audio.value.currentTime
  const valor = audio.value.duration
  duracionAudio.value = Number.isFinite(valor) && valor > 0 ? valor : 0
}
async function reproducir() {
  if (!abierto.value || props.oculto || document.hidden) return
  error.value = ''
  if (progreso.value >= 1) reiniciar()
  if (!guia.value || !audio.value) {
    iniciarReloj()
    return
  }
  const intento = ++solicitud
  solicitandoAudio.value = true
  try {
    await audio.value.play()
  } catch (causa) {
    // Cambiar etapa/cerrar puede abortar play(); su promesa no pertenece al relato nuevo.
    if (intento !== solicitud || !abierto.value) return
    const nombre = causa instanceof Error ? causa.name : ''
    if (nombre === 'AbortError') return
    error.value = nombre === 'NotAllowedError'
      ? 'Toca Escuchar para activar el audio.'
      : 'Audio no disponible. Comprueba las descargas.'
  } finally {
    if (intento === solicitud) solicitandoAudio.value = false
  }
}
function reiniciar() {
  pausar()
  segundos.value = 0
  if (audio.value) audio.value.currentTime = 0
}
function abrir() {
  abierto.value = true
  void nextTick(medir)
  if (guia.value) void reproducir()
}
function cerrar(devolverFoco = false) {
  abierto.value = false
  reiniciar()
  if (devolverFoco) boton.value?.focus()
}
defineExpose({ cerrar })
watch(() => props.oculto, (oculto) => {
  if (oculto) cerrar()
})
function falloAudio() {
  pausar()
  error.value = 'Audio no disponible. Comprueba las descargas.'
}
function sincronizarVolumen() {
  if (audio.value) volumen.value = audio.value.muted ? 0 : audio.value.volume
}
function ajustarVolumen() {
  const medio = audio.value
  if (!medio) return
  const valor = Math.min(1, Math.max(0, Number(volumen.value) || 0))
  try {
    medio.volume = valor
    medio.muted = valor === 0
  } catch {
    // Algunos navegadores móviles reservan el volumen al sistema operativo.
  }
  avisoVolumen.value = Math.abs((medio.muted ? 0 : medio.volume) - valor) > 0.01
    ? 'Usa los botones de volumen del teléfono.'
    : ''
  sincronizarVolumen()
}
function cargarNarracion() {
  cerrar()
  duracionAudio.value = 0
  error.value = ''
  const medio = audio.value
  if (!medio) return
  // Reutilizar el elemento conserva la autorización de reproducción cuando es posible.
  if (guia.value) medio.src = guia.value.urlAudio
  else medio.removeAttribute('src')
  medio.load()
  ajustarVolumen()
  if (guia.value && !props.oculto && !document.hidden) abrir()
}
watch(() => [props.idEstacion, props.urlGlb, props.etapa], cargarNarracion, { flush: 'post' })
onMounted(() => {
  const preferencia = matchMedia('(prefers-reduced-motion: reduce)')
  const aplicarPreferencia = () => {
    movimientoReducido.value = preferencia.matches
  }
  aplicarPreferencia()
  preferencia.addEventListener('change', aplicarPreferencia, { signal: eventos.signal })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pausar()
  }, { signal: eventos.signal })
  window.addEventListener('pagehide', pausar, { signal: eventos.signal })
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && abierto.value) {
      event.preventDefault()
      cerrar(true)
    }
  }, { signal: eventos.signal })
  resize = new ResizeObserver(medir)
  if (ventana.value) resize.observe(ventana.value)
  if (cinta.value) resize.observe(cinta.value)
  cargarNarracion()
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
      ref="boton"
      type="button"
      class="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-950 px-3 text-emerald-50 ring-1 ring-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      :aria-expanded="abierto"
      :aria-controls="burbujaId"
      @click="abierto ? cerrar() : abrir()"
    >
      <UIcon
        name="i-lucide-message-circle"
        class="size-4"
      /><span class="text-sm font-semibold">Quibar</span>
    </button>
    <div
      v-show="!oculto"
      class="flex flex-row items-end gap-3"
      :class="$style.presentador"
    >
      <button
        type="button"
        :class="[$style.personaje, reproduciendo && !movimientoReducido && $style.hablando]"
        :aria-expanded="abierto"
        :aria-controls="burbujaId"
        :aria-label="abierto ? 'Ocultar relato de Quibar' : 'Hablar con Quibar'"
        @click="abierto ? cerrar() : abrir()"
      >
        <span
          :class="$style.sprite"
          :data-fotograma="fotograma"
          :style="{ backgroundPosition: `${fotograma % 2 * 100}% ${Math.floor(fotograma / 2) * 100}%` }"
          aria-hidden="true"
        />
      </button>
      <section
        v-show="abierto"
        :id="burbujaId"
        :class="$style.burbuja"
        :aria-labelledby="tituloId"
      >
        <div :class="$style.contenido">
          <header class="flex items-center justify-between gap-2">
            <h2
              :id="tituloId"
              class="min-w-0 flex-1 text-sm font-semibold text-white"
            >
              {{ titulo }}
            </h2>
            <UButton
              icon="i-lucide-x"
              color="neutral"
              variant="soft"
              class="min-h-11 min-w-11 justify-center"
              aria-label="Cerrar texto de Quibar"
              @click="cerrar(true)"
            />
          </header>
          <div
            ref="ventana"
            class="h-14 overflow-hidden"
            aria-label="Relato de Quibar"
          >
            <div
              ref="cinta"
              class="space-y-2 text-sm leading-5 text-white wrap-break-word"
              :style="{ transform: `translateY(${desplazamiento}px)` }"
              aria-hidden="true"
            >
              <p
                v-for="(parrafo, index) in parrafos"
                :key="index"
              >
                {{ parrafo }}
              </p>
            </div>
          </div>
          <p class="sr-only">
            {{ texto }}
          </p>
          <audio
            ref="audio"
            preload="none"
            crossorigin="anonymous"
            class="hidden"
            @playing="iniciarReloj"
            @pause="detenerAnimacion"
            @waiting="esperandoAudio"
            @seeking="detenerAnimacion"
            @timeupdate="sincronizarAudio"
            @volumechange="sincronizarVolumen"
            @durationchange="sincronizarAudio"
            @seeked="alBuscarAudio"
            @ended="sincronizarAudio(); detenerAnimacion()"
            @error="falloAudio"
          />
          <label class="flex items-center gap-2 text-xs text-white">
            <span>Volumen</span>
            <input
              v-model.number="volumen"
              type="range"
              min="0"
              max="1"
              step="0.1"
              :disabled="!guia"
              aria-label="Volumen de Quibar"
              :aria-valuetext="`${Math.round(volumen * 100)} %`"
              class="h-8 w-full min-w-0 flex-1 cursor-pointer accent-emerald-400"
              @input="ajustarVolumen"
            >
            <span class="w-8 text-right tabular-nums">{{ Math.round(volumen * 100) }}%</span>
          </label>
          <p
            v-if="error || avisoVolumen"
            role="status"
            class="text-xs text-white"
          >
            {{ error || avisoVolumen }}
          </p>
          <p
            v-else-if="!guia"
            class="text-xs text-white"
          >
            Esta etapa aún no tiene audio.
          </p>
          <div class="flex items-center gap-1.5">
            <UButton
              class="min-h-11 min-w-11 flex-1 justify-center px-2 text-xs"
              :aria-label="reproduciendo ? 'Pausar' : solicitandoAudio ? 'Cancelar reproducción' : progreso >= 1 ? 'Repetir' : guia ? 'Escuchar' : 'Animar'"
              :aria-busy="solicitandoAudio"
              @click="reproduciendo || solicitandoAudio ? pausar() : reproducir()"
            >
              {{ reproduciendo ? 'Pausar' : solicitandoAudio ? 'Cancelar' : progreso >= 1 ? 'Repetir' : guia ? 'Escuchar' : 'Animar' }}
            </UButton>
            <UButton
              icon="i-lucide-rotate-ccw"
              color="neutral"
              variant="soft"
              class="min-h-11 min-w-11 justify-center"
              aria-label="Volver al inicio del relato"
              @click="reiniciar"
            />
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style module>
.presentador { position: absolute; bottom: calc(100% + .25rem); left: 0; width: 100%; pointer-events: none; }
.personaje { display: block; flex: 0 0 clamp(60px, 18vw, 88px); border-radius: 1rem; pointer-events: auto; cursor: pointer; transform-origin: 50% 100%; }
.personaje:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
.sprite { display: block; width: 100%; aspect-ratio: 2 / 3; background: url('/images/quibar-gestos-v1.png') 0 0 / 200% 200% no-repeat; }
.hablando { animation: explicar 2.4s ease-in-out infinite; }
@keyframes explicar { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2px); } }
.burbuja { position: relative; flex: 1; min-width: 0; border: 1px solid #52796c; border-radius: 1rem; background: #0c2529f5; color: #fff; box-shadow: 0 8px 24px #0006; pointer-events: auto; }
.burbuja::after { content: ''; position: absolute; bottom: 48px; left: -7px; width: 12px; height: 12px; background: #0c2529; border-left: 1px solid #52796c; border-bottom: 1px solid #52796c; transform: rotate(45deg); }
.contenido { position: relative; z-index: 1; max-height: min(44dvh, 20rem); padding: .5rem; overflow-y: auto; overscroll-behavior: contain; display: grid; gap: .375rem; border-radius: inherit; }
@media (max-height: 650px) {
  .personaje { flex-basis: 60px; }
}
@media (max-height: 480px) {
  .personaje { flex-basis: 52px; }
  .contenido { max-height: 35dvh; }
}
</style>
