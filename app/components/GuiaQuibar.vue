<script setup lang="ts">
import { narracionDeEtapa } from '~~/shared/narraciones'
import { fotogramaQuibar } from '~~/lib/ar/lectura'
import type { EstadoVoz } from '~~/lib/ar/reproduccion'
import { inicioTramo, tiempoRelativo, terminoTramo } from '~~/lib/ar/audio'

const { t, idioma } = useIdioma()

const props = defineProps<{
  idEstacion: number
  urlGlb: string
  etapa: number
  oculto?: boolean
  reproduciendo: boolean
  revision: number
}>()
const emit = defineEmits<{ voz: [estado: EstadoVoz], reproduccion: [valor: boolean], repetir: [] }>()
const guia = computed(() => narracionDeEtapa({ id: props.idEstacion, urlGlb: props.urlGlb }, props.etapa, undefined, idioma.value))
const titulo = computed(() => guia.value?.titulo ?? '¡Exploremos juntos!')
const texto = computed(() => guia.value?.transcripcion ?? t('Esta etapa aún no tiene narración de audio.'))
const parrafos = computed(() => texto.value.split(/\n+/u).filter(p => p.trim()))
const boton = ref<HTMLButtonElement>()
const audio = ref<HTMLAudioElement>()
const abierto = ref(false)
const audioAbierto = ref(false)
const movimientoReducido = ref(false)
const vozSonando = ref(false)
const estadoVoz = ref<EstadoVoz>('sin-audio')
const solicitandoAudio = ref(false)
const error = ref('')
const segundos = ref(0)
const volumen = ref(1)
const avisoVolumen = ref('')
const fotograma = computed(() => fotogramaQuibar(segundos.value, vozSonando.value && !props.oculto, movimientoReducido.value))
const eventos = new AbortController()
let frame = 0
let solicitud = 0
let quiereAudio = false
let tramoPendiente = false
let temporizador: ReturnType<typeof setTimeout> | undefined

function publicarEstado(estado: EstadoVoz) {
  estadoVoz.value = estado
  emit('voz', estado)
}

function pararReloj() {
  clearTimeout(temporizador)
  cancelAnimationFrame(frame)
  frame = 0
}

function avanzar() {
  if (!vozSonando.value || document.hidden) {
    pararReloj()
    return
  }
  sincronizarAudio()
  if (!vozSonando.value) return
  frame = requestAnimationFrame(avanzar)
}
function vigilarFin() {
  clearTimeout(temporizador)
  if (!audio.value || audio.value.paused || guia.value?.fin === undefined || tramoPendiente) return
  temporizador = setTimeout(() => {
    sincronizarAudio()
    if (vozSonando.value) vigilarFin()
  }, Math.max(10, Math.min(500, (guia.value.fin - audio.value.currentTime) * 1000)))
}
function prepararTramo() {
  const medio = audio.value
  if (!tramoPendiente || !medio || medio.readyState < 1 || !guia.value?.urlAudio) return true
  const inicio = inicioTramo(guia.value)
  if (Number.isFinite(medio.duration) && (inicio >= medio.duration || (guia.value.fin ?? 0) > medio.duration + 0.05)) {
    falloAudio()
    return false
  }
  medio.currentTime = inicio
  tramoPendiente = false
  return true
}
function iniciarReloj() {
  if (audio.value?.paused) return
  if (!quiereAudio || props.oculto || document.hidden) {
    pausar()
    return
  }
  pararReloj()
  if (!prepararTramo()) return
  solicitandoAudio.value = false
  vozSonando.value = true
  publicarEstado('sonando')
  vigilarFin()
  frame = requestAnimationFrame(avanzar)
}
function detenerAnimacion() {
  vozSonando.value = false
  pararReloj()
}
function audioPausado() {
  detenerAnimacion()
  if (quiereAudio && audio.value?.paused && !audio.value.ended) {
    publicarEstado('pausado')
    emit('reproduccion', false)
  }
}
function pausar() {
  solicitud++
  quiereAudio = false
  solicitandoAudio.value = false
  audio.value?.pause()
  detenerAnimacion()
  if (guia.value?.urlAudio && !['bloqueado', 'error', 'finalizado'].includes(estadoVoz.value)) publicarEstado('pausado')
}
function esperandoAudio() {
  detenerAnimacion()
  solicitandoAudio.value = !!audio.value && !audio.value.paused
  if (quiereAudio) publicarEstado('cargando')
}
function alBuscarAudio() {
  sincronizarAudio()
  if (audio.value && !audio.value.paused && audio.value.readyState >= 3) iniciarReloj()
}
function sincronizarAudio() {
  if (!audio.value) return
  segundos.value = tiempoRelativo(audio.value.currentTime, guia.value)
  if (!tramoPendiente && quiereAudio && terminoTramo(audio.value.currentTime, guia.value)) terminarAudio()
}
async function reproducir(desdeGesto = false) {
  if ((!desdeGesto && !props.reproduciendo) || props.oculto || document.hidden) return
  if (solicitandoAudio.value || vozSonando.value) return
  error.value = ''
  if (!guia.value?.urlAudio || !audio.value) {
    publicarEstado('sin-audio')
    return
  }
  if (audio.value.ended || estadoVoz.value === 'finalizado') return
  quiereAudio = true
  const intento = ++solicitud
  solicitandoAudio.value = true
  publicarEstado('cargando')
  try {
    if (!prepararTramo()) return
    await audio.value.play()
  } catch (causa) {
    // Cambiar etapa/cerrar puede abortar play(); su promesa no pertenece al relato nuevo.
    if (intento !== solicitud) return
    const nombre = causa instanceof Error ? causa.name : ''
    error.value = nombre === 'NotAllowedError'
      ? 'Toca Activar voz para continuar.'
      : 'Audio no disponible. Comprueba las descargas.'
    detenerAnimacion()
    publicarEstado(nombre === 'NotAllowedError' ? 'bloqueado' : 'error')
  } finally {
    if (intento === solicitud) solicitandoAudio.value = false
  }
}
function activarVoz() {
  emit('reproduccion', true)
  void reproducir(true)
}
function abrir() {
  audioAbierto.value = false
  abierto.value = true
}
function cerrar(devolverFoco = false) {
  abierto.value = false
  audioAbierto.value = false
  if (devolverFoco) boton.value?.focus()
}
defineExpose({ cerrar, pausar, reproducir: () => reproducir(true) })
watch(() => props.oculto, (oculto) => {
  if (oculto) {
    pausar()
    cerrar()
  }
})
function falloAudio() {
  if (!guia.value || !audio.value?.getAttribute('src')) return
  pausar()
  error.value = 'Audio no disponible. Comprueba las descargas.'
  publicarEstado('error')
}
function terminarAudio() {
  quiereAudio = false
  solicitandoAudio.value = false
  if (audio.value) segundos.value = tiempoRelativo(audio.value.currentTime, guia.value)
  audio.value?.pause()
  detenerAnimacion()
  publicarEstado('finalizado')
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
  pausar()
  segundos.value = 0
  error.value = ''
  const medio = audio.value
  if (!medio) return
  // Reutilizar el elemento conserva la autorización de reproducción cuando es posible.
  tramoPendiente = !!guia.value?.urlAudio
  if (guia.value?.urlAudio) {
    if (medio.getAttribute('src') !== guia.value.urlAudio) {
      medio.src = guia.value.urlAudio
      medio.load()
    }
    if (!prepararTramo()) return
  } else {
    medio.removeAttribute('src')
    medio.load()
  }
  ajustarVolumen()
  publicarEstado(guia.value?.urlAudio ? 'pausado' : 'sin-audio')
  if (guia.value?.urlAudio) {
    if (props.reproduciendo) void reproducir()
  }
}
watch(() => [props.idEstacion, props.urlGlb, props.etapa, props.revision, idioma.value], cargarNarracion, { flush: 'post' })
watch(() => props.reproduciendo, (valor) => {
  if (valor) void reproducir()
  else pausar()
}, { flush: 'post' })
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
  cargarNarracion()
})
onBeforeUnmount(() => {
  eventos.abort()
  pausar()
  audio.value?.removeAttribute('src')
  audio.value?.load()
})
</script>

<template>
  <div class="min-w-0">
    <div
      v-show="!oculto"
      :class="$style.guia"
    >
      <button
        ref="boton"
        type="button"
        :class="[$style.personaje, vozSonando && !movimientoReducido && $style.hablando]"
        :aria-label="t('Leer a Quibar')"
        @click="abrir"
      >
        <span
          :class="$style.sprite"
          :data-fotograma="fotograma"
          :style="{ backgroundPosition: `${fotograma % 2 * 100}% ${Math.floor(fotograma / 2) * 100}%` }"
          aria-hidden="true"
        />
      </button>
      <div class="min-w-0 flex-1">
        <div :class="$style.nombre">
          <strong>{{ t("Quibar") }}</strong><span>{{ t(vozSonando ? 'Hablando…' : solicitandoAudio ? 'Preparando voz…' : error ? 'Audio pendiente' : 'Tu guía') }}</span>
        </div>
        <div class="mt-1 flex items-center gap-2">
          <button
            v-if="estadoVoz === 'bloqueado' || estadoVoz === 'error'"
            type="button"
            :class="$style.texto"
            @click="activarVoz"
          >
            <UIcon name="i-lucide-play" />{{ t("Activar voz") }}
          </button>
          <button
            v-else
            type="button"
            :class="$style.texto"
            @click="abrir"
          >
            <UIcon name="i-lucide-captions" />{{ t("Texto") }}
          </button>
          <button
            type="button"
            :class="$style.sonido"
            :aria-label="t('Volumen y audio de Quibar')"
            @click="audioAbierto = true"
          >
            <UIcon
              :name="volumen === 0 ? 'i-lucide-volume-x' : 'i-lucide-volume-2'"
              class="size-5"
            />
          </button>
        </div>
      </div>
    </div>
    <PanelDialogo
      v-model="abierto"
      :titulo="t(titulo)"
      :etiqueta="t('Quibar · Transcripción')"
    >
      <div
        class="space-y-4 text-base"
        role="region"
        :aria-label="t('Transcripción de Quibar')"
      >
        <p
          v-for="(parrafo, index) in parrafos"
          :key="index"
        >
          {{ t(parrafo) }}
        </p>
      </div>
      <p
        v-if="!guia?.urlAudio"
        class="mt-4 text-sm text-muted"
      >
        {{ t("Esta etapa aún no tiene narración de audio.") }}
      </p>
      <template #acciones>
        <UButton
          color="neutral"
          variant="outline"
          class="min-h-11 w-full justify-center"
          @click="cerrar(true)"
        >
          {{ t("Volver al modelo") }}
        </UButton>
      </template>
    </PanelDialogo>
    <PanelDialogo
      v-model="audioAbierto"
      :titulo="t('Escucha a tu ritmo')"
      :etiqueta="t('La voz de Quibar')"
    >
      <label
        class="block font-semibold"
        for="volumen-quibar"
      >{{ t("Volumen ·") }} {{ t(Math.round(volumen * 100)) }} %</label>
      <input
        id="volumen-quibar"
        v-model.number="volumen"
        type="range"
        min="0"
        max="1"
        step="0.1"
        :disabled="!guia?.urlAudio"
        :aria-valuetext="t(`${Math.round(volumen * 100)} %`)"
        class="my-4 h-11 w-full accent-[var(--ui-primary)]"
        @input="ajustarVolumen"
      >
      <p
        v-if="error || avisoVolumen"
        role="status"
        class="mb-4 text-sm"
      >
        {{ t(error || avisoVolumen) }}
      </p>
      <p class="text-sm text-muted">
        {{ t("El botón de reproducción del visor controla a la vez el modelo y la voz.") }}
      </p>
      <div class="mt-5 flex flex-wrap gap-3">
        <UButton
          v-if="estadoVoz === 'bloqueado' || estadoVoz === 'error'"
          class="min-h-11"
          @click="activarVoz"
        >
          {{ t("Activar voz") }}
        </UButton><UButton
          icon="i-lucide-rotate-ccw"
          color="neutral"
          variant="outline"
          class="min-h-11"
          @click="cerrar(); emit('repetir')"
        >
          {{ t("Repetir etapa y relato") }}
        </UButton><UButton
          icon="i-lucide-captions"
          color="neutral"
          variant="ghost"
          class="min-h-11"
          @click="abrir"
        >
          {{ t("Leer transcripción") }}
        </UButton>
      </div>
    </PanelDialogo>
    <audio
      ref="audio"
      preload="none"
      crossorigin="anonymous"
      class="hidden"
      @playing="iniciarReloj"
      @loadedmetadata="prepararTramo"
      @pause="audioPausado"
      @waiting="esperandoAudio"
      @seeking="detenerAnimacion"
      @timeupdate="sincronizarAudio"
      @volumechange="sincronizarVolumen"
      @seeked="alBuscarAudio"
      @ended="terminarAudio"
      @error="falloAudio"
    />
  </div>
</template>

<style module>
.guia { display: flex; align-items: center; gap: .65rem; min-height: 84px; }
.personaje { display: grid; place-items: center; flex: 0 0 64px; height: 84px; border-radius: .5rem; cursor: pointer; transform-origin: 50% 100%; }
.sprite { display: block; width: 63px; height: 84px; background: url('/images/quibar-gestos-v1.png') 0 0 / 200% 200% no-repeat; }
.nombre { display: flex; flex-wrap: wrap; gap: .25rem .5rem; align-items: baseline; line-height: 1.2; }
.nombre > strong { font-size: .85rem; }
.nombre > span { font-size: .65rem; color: var(--ui-text-muted); }
.texto, .sonido { display: inline-flex; align-items: center; justify-content: center; gap: .4rem; min-height: 44px; border-radius: .5rem; cursor: pointer; }
.texto { padding-inline: .6rem; font-size: .75rem; font-weight: 600; border: 1px solid var(--ui-border); }
.sonido { min-width: 44px; color: var(--ui-primary); }
.hablando { animation: explicar 2.4s ease-in-out infinite; }
@keyframes explicar { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2px); } }
@media (max-height: 450px) and (orientation: landscape) { .guia { min-height: 64px; gap: .4rem; } .personaje { flex-basis: 48px; height: 64px; } .sprite { width: 48px; height: 64px; } }
</style>
