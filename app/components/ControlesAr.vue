<script setup lang="ts">
import type { EtapaAr } from '~~/shared/estaciones'

const props = defineProps<{
  idEstacion: number
  urlGlb: string
  detectado: boolean
  activo: boolean
  cargando: boolean
  pausado: boolean
  etapas: readonly EtapaAr[]
  etapaActual: number
}>()
const modoGesto = defineModel<'girar' | 'mover'>('modoGesto', { required: true })
const emit = defineEmits<{ etapa: [paso: -1 | 1], restablecer: [], iniciar: [], salir: [] }>()
const menu = ref<HTMLDetailsElement>()
const menuAbierto = ref(false)
const guia = ref<{ cerrar: () => void }>()
const resumen = ref<HTMLElement>()
const eventos = new AbortController()

function cerrarMenu(foco = false) {
  if (!menu.value?.open) return
  menu.value.open = false
  if (foco) resumen.value?.focus()
}
function reiniciar() {
  cerrarMenu()
  emit('iniciar')
}
function solicitarSalida() {
  cerrarMenu()
  guia.value?.cerrar()
  emit('salir')
}
watch(() => props.detectado, () => cerrarMenu())
onMounted(() => {
  document.addEventListener('pointerdown', (event) => {
    if (event.target instanceof Node && !menu.value?.contains(event.target)) cerrarMenu()
  }, { signal: eventos.signal })
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.value?.open) {
      event.preventDefault()
      cerrarMenu(true)
    }
  }, { signal: eventos.signal })
})
onBeforeUnmount(() => eventos.abort())
</script>

<template>
  <div class="relative space-y-2">
    <div
      v-if="detectado && etapas.length"
      class="flex items-center gap-2 border-b border-slate-700 pb-2"
    >
      <UButton
        icon="i-lucide-chevron-left"
        color="neutral"
        variant="soft"
        class="min-h-11 min-w-11 justify-center"
        aria-label="Etapa anterior"
        :disabled="etapaActual === 0"
        @click="emit('etapa', -1)"
      />
      <p
        role="status"
        aria-live="polite"
        class="min-w-0 flex-1 text-center text-sm leading-snug"
      >
        <span class="text-xs text-emerald-300">{{ etapaActual + 1 }} / {{ etapas.length }}</span><br>{{ etapas[etapaActual]?.nombre }}
      </p>
      <UButton
        icon="i-lucide-chevron-right"
        color="neutral"
        variant="soft"
        class="min-h-11 min-w-11 justify-center"
        aria-label="Etapa siguiente"
        :disabled="etapaActual === etapas.length - 1"
        @click="emit('etapa', 1)"
      />
    </div>
    <div class="flex items-center gap-2">
      <GuiaQuibar
        v-if="detectado"
        ref="guia"
        :id-estacion="idEstacion"
        :url-glb="urlGlb"
        :etapa="etapaActual"
        :oculto="menuAbierto"
      />
      <UButton
        v-else
        class="min-h-12 min-w-0 flex-1 justify-center"
        :loading="cargando"
        :disabled="cargando"
        @click="emit('iniciar')"
      >
        {{ activo ? 'Reiniciar cámara' : pausado ? 'Reanudar cámara' : 'Iniciar cámara' }}
      </UButton>
      <details
        v-if="detectado"
        ref="menu"
        @toggle="menuAbierto = !!menu?.open"
      >
        <summary
          ref="resumen"
          class="flex min-h-12 cursor-pointer list-none items-center justify-center gap-2 rounded-xl border border-slate-600 px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <UIcon
            name="i-lucide-sliders-horizontal"
            class="size-4"
          />Menú
        </summary>
        <div class="absolute inset-x-0 bottom-[calc(100%+1rem)] max-h-[55dvh] space-y-3 overflow-y-auto overscroll-contain rounded-2xl border border-slate-600 bg-slate-950 p-3 text-white shadow-xl">
          <div class="flex items-center justify-between gap-3">
            <h2 class="font-semibold">
              Explorar el modelo
            </h2>
            <UButton
              icon="i-lucide-x"
              color="neutral"
              variant="ghost"
              class="min-h-11 min-w-11 justify-center"
              aria-label="Cerrar menú"
              @click="cerrarMenu(true)"
            />
          </div>
          <div
            class="flex gap-2"
            role="group"
            aria-label="Acción con un dedo"
          >
            <UButton
              class="min-h-11 flex-1 justify-center"
              :aria-pressed="modoGesto === 'girar'"
              :variant="modoGesto === 'girar' ? 'solid' : 'outline'"
              @click="modoGesto = 'girar'"
            >
              Girar
            </UButton>
            <UButton
              class="min-h-11 flex-1 justify-center"
              :aria-pressed="modoGesto === 'mover'"
              :variant="modoGesto === 'mover' ? 'solid' : 'outline'"
              @click="modoGesto = 'mover'"
            >
              Mover
            </UButton>
          </div>
          <p class="text-sm text-slate-300">
            Un dedo para {{ modoGesto }}. Dos dedos para desplazar; pellizca para acercar o alejar.
          </p>
          <UButton
            icon="i-lucide-scan"
            color="neutral"
            variant="soft"
            class="min-h-11 w-full justify-center"
            @click="emit('restablecer'); cerrarMenu(true)"
          >
            Restablecer vista
          </UButton>
          <div @click="cerrarMenu()">
            <slot name="acciones" />
          </div>
          <UButton
            icon="i-lucide-rotate-ccw"
            color="neutral"
            variant="outline"
            class="min-h-11 w-full justify-center"
            @click="reiniciar"
          >
            Reiniciar cámara
          </UButton>
        </div>
      </details>
      <UButton
        color="neutral"
        variant="soft"
        class="min-h-12 justify-center rounded-xl px-3"
        @click="solicitarSalida"
      >
        Salir
      </UButton>
    </div>
  </div>
</template>

<style scoped>
summary::-webkit-details-marker { display: none; }
details[open] > summary { background: #334155; }
</style>
