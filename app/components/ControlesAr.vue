<script setup lang="ts">
import type { EtapaAr } from '~~/shared/estaciones'
import type { EstadoVoz } from '~~/lib/ar/reproduccion'

const { t } = useIdioma()

const props = defineProps<{
  idEstacion: number
  urlGlb: string
  detectado: boolean
  activo: boolean
  cargando: boolean
  pausado: boolean
  etapas: readonly EtapaAr[]
  etapaActual: number
  reproduciendo: boolean
  revisionRelato: number
  libre?: boolean
  sinQr?: boolean
  escenarioQuibar?: HTMLElement
}>()
const modoGesto = defineModel<'girar' | 'mover'>('modoGesto', { required: true })
const emit = defineEmits<{
  etapa: [paso: -1 | 1]
  restablecer: []
  iniciar: []
  salir: []
  reproduccion: [valor: boolean]
  voz: [estado: EstadoVoz]
  repetir: []
  interludio: [valor: boolean]
}>()
const menuAbierto = ref(false)
const guia = ref<{ cerrar: () => void, reproducir: () => void, pausar: () => void }>()
const reconocida = ref(props.detectado)
function establecerReproduccion(valor: boolean) {
  emit('reproduccion', valor)
  if (valor) guia.value?.reproducir()
  else guia.value?.pausar()
}
function seleccionarGesto(modo: 'girar' | 'mover') {
  modoGesto.value = modo
  menuAbierto.value = false
}
function reiniciar() {
  menuAbierto.value = false
  emit('iniciar')
}
defineExpose({ reproducir: () => establecerReproduccion(true) })
watch(() => props.detectado, (valor) => {
  if (valor) reconocida.value = true
  menuAbierto.value = false
})
watch(() => props.cargando, (valor) => {
  if (valor && !props.libre) reconocida.value = false
})
watch(menuAbierto, (valor) => {
  if (valor) establecerReproduccion(false)
})
</script>

<template>
  <div :class="[$style.controles, !detectado && $style.inactivo]">
    <div
      v-if="detectado"
      :class="$style.transporte"
    >
      <button
        type="button"
        class="ar-button"
        :aria-label="t('Etapa anterior')"
        :disabled="!etapas.length || etapaActual === 0"
        @click="emit('etapa', -1)"
      >
        <UIcon
          name="i-lucide-chevron-left"
          class="size-5"
        />
      </button>
      <p
        role="status"
        aria-live="polite"
        :class="$style.etapa"
      >
        <span>{{ t(etapas.length ? `ETAPA ${etapaActual + 1} DE ${etapas.length}` : 'EXPLORACIÓN') }}</span><strong>{{ t(etapas[etapaActual]?.nombre) }}</strong>
      </p>
      <button
        type="button"
        :class="$style.play"
        :aria-label="t(reproduciendo ? 'Pausar modelo y voz' : 'Reproducir modelo y voz')"
        :aria-pressed="reproduciendo"
        @click="establecerReproduccion(!reproduciendo)"
      >
        <UIcon
          :name="reproduciendo ? 'i-lucide-pause' : 'i-lucide-play'"
          class="size-6"
        />
      </button>
      <button
        type="button"
        class="ar-button"
        :aria-label="t('Etapa siguiente')"
        :disabled="!etapas.length || etapaActual === etapas.length - 1"
        @click="emit('etapa', 1)"
      >
        <UIcon
          name="i-lucide-chevron-right"
          class="size-5"
        />
      </button>
    </div>
    <div
      v-if="reconocida"
      v-show="detectado"
      :class="$style.narrador"
    >
      <GuiaQuibar
        ref="guia"
        class="min-w-0 flex-1"
        :id-estacion="idEstacion"
        :url-glb="urlGlb"
        :etapa="etapaActual"
        :oculto="!detectado"
        :reproduciendo="reproduciendo"
        :revision="revisionRelato"
        :escenario-quibar="escenarioQuibar"
        @interludio="emit('interludio', $event)"
        @voz="emit('voz', $event)"
        @reproduccion="emit('reproduccion', $event)"
        @repetir="emit('repetir')"
      />
      <button
        type="button"
        :class="$style.ajustes"
        :aria-label="t('Abrir opciones del visor')"
        @click="menuAbierto = true"
      >
        <UIcon
          name="i-lucide-sliders-horizontal"
          class="size-5"
        /><span>{{ t("Opciones") }}</span>
      </button>
    </div>
    <div
      v-if="!detectado"
      class="flex items-center justify-between gap-3"
    >
      <p class="text-sm text-muted">
        {{ t(sinQr ? 'Explora el modelo sin cámara.' : activo ? libre ? 'Escanea el QR de cualquier estación' : 'Apunta al QR completo de esta estación.' : 'Activa la cámara para explorar.') }}
      </p><UButton
        icon="i-lucide-camera"
        class="min-h-12 shrink-0"
        :loading="cargando"
        :disabled="cargando"
        @click="emit('iniciar')"
      >
        {{ t(sinQr ? pausado ? 'Reanudar vista 3D' : 'Abrir vista 3D' : activo ? 'Reiniciar cámara' : pausado ? 'Reanudar cámara' : 'Iniciar cámara') }}
      </UButton>
    </div>
    <PanelDialogo
      v-model="menuAbierto"
      :titulo="t('Explora a tu manera')"
      :etiqueta="t('Opciones del visor')"
    >
      <p class="mb-4 text-sm text-muted">
        {{ t("La experiencia está pausada. Elige una herramienta y vuelve al modelo.") }}
      </p>
      <div
        class="grid grid-cols-2 gap-3"
        role="group"
        :aria-label="t('Acción con un dedo')"
      >
        <button
          type="button"
          :class="[$style.herramienta, modoGesto === 'girar' && $style.elegida]"
          :aria-pressed="modoGesto === 'girar'"
          @click="seleccionarGesto('girar')"
        >
          <UIcon
            name="i-lucide-rotate-3d"
            class="size-7"
          /><strong>{{ t("Girar") }}</strong><span>{{ t("Arrastra con un dedo") }}</span>
        </button>
        <button
          type="button"
          :class="[$style.herramienta, modoGesto === 'mover' && $style.elegida]"
          :aria-pressed="modoGesto === 'mover'"
          @click="seleccionarGesto('mover')"
        >
          <UIcon
            name="i-lucide-move"
            class="size-7"
          /><strong>{{ t("Mover") }}</strong><span>{{ t("Desplaza el modelo") }}</span>
        </button>
      </div>
      <p class="my-4 text-sm text-muted">
        {{ t("Pellizca con dos dedos para acercar o alejar. También puedes desplazar con dos dedos.") }}
      </p>
      <UButton
        icon="i-lucide-scan"
        color="neutral"
        variant="outline"
        class="min-h-12 w-full justify-center"
        @click="emit('restablecer'); menuAbierto = false"
      >
        {{ t("Restablecer vista") }}
      </UButton>
      <UButton
        icon="i-lucide-camera"
        color="neutral"
        variant="ghost"
        class="mt-2 min-h-12 w-full justify-center"
        @click="reiniciar"
      >
        {{ t(sinQr ? 'Reiniciar vista 3D' : 'Reiniciar cámara') }}
      </UButton>
      <div
        class="mt-4 border-t border-default pt-4"
        @click="menuAbierto = false"
      >
        <UButton
          v-if="!libre"
          to="/explorar"
          color="neutral"
          variant="outline"
          class="mb-3 min-h-11 w-full justify-center"
        >
          {{ t('Cambiar a modo libre') }}
        </UButton>
        <p
          v-else
          class="text-sm text-muted"
        >
          {{ t('Escanea otro QR para cambiar de estación') }}
        </p>
        <slot name="acciones" />
      </div>
    </PanelDialogo>
  </div>
</template>

<style module>
.controles { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 1.5rem; align-items: center; }
.inactivo { grid-template-columns: 1fr; }
.transporte { display: flex; align-items: center; gap: .6rem; min-width: 0; }
.etapa { min-width: 0; flex: 1; text-align: center; line-height: 1.3; }
.etapa > span { display: block; color: var(--ui-primary); font-size: .6rem; letter-spacing: .1em; font-weight: 700; margin-bottom: .25rem; }
.etapa > strong { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: .8rem; font-weight: 600; }
.play { display: grid; place-items: center; width: 46px; height: 46px; flex-shrink: 0; border-radius: 50%; color: var(--ui-bg); background: var(--ui-primary); cursor: pointer; }
.narrador { display: flex; align-items: center; gap: .75rem; min-width: 0; border-left: 1px solid var(--ui-border); padding-left: 1.25rem; }
.ajustes { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .3rem; min-height: 52px; min-width: 54px; font-size: .6rem; border-left: 1px solid var(--ui-border); padding-left: .6rem; cursor: pointer; }
.herramienta { display: flex; flex-direction: column; align-items: center; gap: .5rem; padding: 1.25rem .75rem; border: 1px solid var(--ui-border); border-radius: 1rem; cursor: pointer; }
.herramienta > span:last-child { font-size: .75rem; color: var(--ui-text-muted); }
.elegida { border-color: var(--ui-primary); background: color-mix(in srgb, var(--ui-primary) 8%, var(--ui-bg-elevated)); }
@media (max-width: 760px) { .controles { grid-template-columns: minmax(0, 1fr); gap: .35rem; } .narrador { border-left: 0; border-top: 1px solid var(--ui-border); padding: .2rem 0 0; gap: .5rem; } .transporte { gap: .4rem; } }
@media (max-height: 450px) and (orientation: landscape) { .controles { grid-template-columns: 1.1fr 1fr; gap: .75rem; } .narrador { border-top: 0; border-left: 1px solid var(--ui-border); padding: 0 0 0 .5rem; } .inactivo { grid-template-columns: 1fr; } }
</style>
