<script setup lang="ts">
import { narracionDeEtapa } from '~~/shared/narraciones'
import type { EstadoVoz } from '~~/lib/ar/reproduccion'
import { inicioTramo, tiempoRelativo, terminoTramo } from '~~/lib/ar/audio'
import { energiaVoz, gestoPresentador, pausaParaPaseo, posicionPresentador } from '~~/lib/ar/presentador'

const { t, idioma } = useIdioma()

const props = defineProps<{
  idEstacion: number
  urlGlb: string
  etapa: number
  oculto?: boolean
  reproduciendo: boolean
  revision: number
  escenarioQuibar?: HTMLElement
}>()
const emit = defineEmits<{ voz: [estado: EstadoVoz], reproduccion: [valor: boolean], repetir: [], interludio: [valor: boolean] }>()
const guia = computed(() => narracionDeEtapa({ id: props.idEstacion, urlGlb: props.urlGlb }, props.etapa, undefined, idioma.value))
const titulo = computed(() => guia.value?.titulo ?? '¡Exploremos juntos!')
const texto = computed(() => guia.value?.transcripcion ?? t('Esta etapa aún no tiene narración de audio.'))
const parrafos = computed(() => texto.value.split(/\n+/u).filter(p => p.trim()))
const boton = ref<HTMLButtonElement>()
const audio = ref<HTMLAudioElement>()
const abierto = ref(false)
const audioAbierto = ref(false)
const movimientoReducido = ref(false)
const animarGuia = ref(true)
const vozSonando = ref(false)
const estadoVoz = ref<EstadoVoz>('sin-audio')
const solicitandoAudio = ref(false)
const error = ref('')
const segundos = ref(0)
const volumen = ref(1)
const avisoVolumen = ref('')
const eventos = new AbortController()
let frame = 0
let solicitud = 0
let quiereAudio = false
let tramoPendiente = false
let temporizador: ReturnType<typeof setTimeout> | undefined
const reducir = computed(() => movimientoReducido.value || !animarGuia.value)
const posicion = ref(0.04)
const distancia = ref(0)
const impulso = ref(0)
const vuelta = ref(false)
const caminando = ref(false)
const energia = ref(0)
const gesto = computed(() => gestoPresentador(props.idEstacion, props.etapa, segundos.value / Math.max(1, (guia.value?.fin ?? 30) - inicioTramo(guia.value))))
const pausaPaseo = computed(() => pausaParaPaseo(guia.value?.urlAudio ?? '', inicioTramo(guia.value), guia.value?.fin ?? 0))
let paseoUsado = false
let destinoPendiente: number | undefined
let paseo: { origen: number, destino: number, progreso: number, duracion: number, recorrido: number, distanciaInicial: number } | undefined
let framePaseo = 0
let ultimoPaso = 0

function cancelarPaseo() {
  cancelAnimationFrame(framePaseo)
  framePaseo = 0
  paseo = undefined
  destinoPendiente = undefined
  caminando.value = false
  impulso.value = 0
  emit('interludio', false)
}
function caminar(ahora: number) {
  framePaseo = 0
  if (!paseo || !props.reproduciendo || props.oculto || document.hidden) return
  const delta = ultimoPaso ? Math.min(0.05, (ahora - ultimoPaso) / 1000) : 0
  ultimoPaso = ahora
  paseo.progreso = Math.min(1, paseo.progreso + delta / paseo.duracion)
  const p = paseo.progreso, suave = p * p * (3 - 2 * p)
  posicion.value = paseo.origen + (paseo.destino - paseo.origen) * suave
  distancia.value = paseo.distanciaInicial + paseo.recorrido * suave
  impulso.value = Math.min(1, p / 0.12, (1 - p) / 0.12)
  if (p < 1) framePaseo = requestAnimationFrame(caminar)
  else {
    cancelarPaseo()
    void reproducir()
  }
}
function iniciarPaseo(destino: number) {
  if (!props.escenarioQuibar || reducir.value || Math.abs(destino - posicion.value) < 0.025) {
    posicion.value = destino
    destinoPendiente = undefined
    return false
  }
  // Pausa interna: no cambia la intención del botón maestro ni rebobina el MP3.
  quiereAudio = false
  audio.value?.pause()
  detenerAnimacion()
  caminando.value = true
  emit('interludio', true)
  const ancho = props.escenarioQuibar.clientWidth
  const escala = props.escenarioQuibar.clientHeight / 320
  const recorrido = Math.abs(destino - posicion.value) * ancho
  paseo = { origen: posicion.value, destino, progreso: 0, duracion: Math.max(0.45, recorrido / 65), recorrido: recorrido / Math.max(0.1, escala), distanciaInicial: distancia.value }
  vuelta.value = destino < posicion.value
  destinoPendiente = undefined
  ultimoPaso = 0
  framePaseo = requestAnimationFrame(caminar)
  return true
}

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
  if (caminando.value) {
    audio.value?.pause()
    return
  }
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
  energia.value = 0
  pararReloj()
}
function audioPausado() {
  detenerAnimacion()
  if (caminando.value) return
  if (quiereAudio && audio.value?.paused && !audio.value.ended) {
    publicarEstado('pausado')
    emit('reproduccion', false)
  }
}
function pausar() {
  cancelAnimationFrame(framePaseo)
  framePaseo = 0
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
  energia.value = vozSonando.value && !audio.value.paused ? energiaVoz(guia.value?.urlAudio ?? '', audio.value.currentTime) : 0
  if (!tramoPendiente && quiereAudio && terminoTramo(audio.value.currentTime, guia.value)) {
    terminarAudio()
    return
  }
  const pausa = pausaPaseo.value
  if (!paseoUsado && !reducir.value && props.reproduciendo && vozSonando.value && pausa && audio.value.currentTime >= pausa.inicio && audio.value.currentTime <= pausa.fin) {
    paseoUsado = true
    iniciarPaseo(posicion.value < 0.5 ? Math.min(0.8, posicion.value + 0.28) : Math.max(0.2, posicion.value - 0.28))
  }
}
async function reproducir(desdeGesto = false) {
  if ((!desdeGesto && !props.reproduciendo) || props.oculto || document.hidden) return
  if (paseo) {
    if (!framePaseo) {
      ultimoPaso = 0
      framePaseo = requestAnimationFrame(caminar)
    }
    return
  }
  if (destinoPendiente !== undefined && iniciarPaseo(destinoPendiente)) return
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
  emit('reproduccion', false)
  pausar()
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
  cancelarPaseo()
  paseoUsado = false
  destinoPendiente = posicionPresentador(props.idEstacion, props.etapa)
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
  if (props.reproduciendo) void reproducir()
}
watch(reducir, (valor) => {
  if (valor && paseo) {
    posicion.value = paseo.destino
    cancelarPaseo()
    if (props.reproduciendo) void reproducir()
  }
})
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
    if (document.hidden) {
      pausar()
      emit('reproduccion', false)
    }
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
  cancelarPaseo()
  audio.value?.removeAttribute('src')
  audio.value?.load()
})
</script>

<template>
  <div class="min-w-0">
    <Teleport
      v-if="escenarioQuibar"
      :to="escenarioQuibar"
    >
      <QuibarPresentador
        v-show="!oculto"
        :x="posicion"
        :distancia="distancia"
        :impulso="impulso"
        :caminando="caminando"
        :vuelta="vuelta"
        :energia="energia"
        :segundos="segundos"
        :activo="vozSonando && !oculto"
        :reducir="reducir"
        :gesto="gesto"
      />
    </Teleport>
    <div
      v-show="!oculto"
      :class="$style.guia"
    >
      <div :class="$style.fila">
        <div :class="$style.nombre">
          <strong>{{ t("Quibar") }}</strong><span>{{ t(caminando && reproduciendo ? 'Caminando…' : vozSonando ? 'Hablando…' : solicitandoAudio ? 'Preparando voz…' : error ? 'Audio pendiente' : guia?.pendiente ? 'Texto disponible' : 'Tu guía') }}</span>
        </div>
        <div class="flex items-center gap-1">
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
            ref="boton"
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
      <label class="mt-4 flex min-h-11 items-center gap-3 text-sm">
        <input
          v-model="animarGuia"
          type="checkbox"
          :disabled="movimientoReducido"
          class="size-5 accent-[var(--ui-primary)]"
        >
        {{ t('Animar a Quibar') }}
      </label>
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
.guia { display: flex; align-items: center; min-height: 52px; }
.fila { min-width: 0; width: 100%; display: flex; align-items: center; justify-content: space-between; gap: .5rem; }
.nombre { display: flex; flex-direction: column; gap: .25rem; line-height: 1.2; }
.nombre > strong { font-size: .85rem; }
.nombre > span { font-size: .65rem; color: var(--ui-text-muted); }
.texto, .sonido { display: inline-flex; align-items: center; justify-content: center; gap: .4rem; min-height: 44px; border-radius: .5rem; cursor: pointer; }
.texto { padding-inline: .6rem; font-size: .75rem; font-weight: 600; border: 1px solid var(--ui-border); }
.sonido { min-width: 44px; color: var(--ui-primary); }
</style>
