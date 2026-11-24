<script setup lang="ts">
import { colocarEtiqueta, type PuntoInformacion } from '~~/lib/ar/etiquetas'

const props = defineProps<{ punto: PuntoInformacion, titulo: string, resaltado: boolean }>()
const emit = defineEmits<{ abrir: [] }>()
const { t } = useIdioma()
const ubicacion = computed(() => colocarEtiqueta(props.punto))
</script>

<template>
  <div
    v-if="ubicacion"
    :class="$style.capa"
  >
    <svg
      :class="$style.lineas"
      aria-hidden="true"
    >
      <line
        :x1="ubicacion.lineaX"
        :y1="ubicacion.lineaY"
        :x2="punto.x"
        :y2="punto.y"
      />
      <circle
        :cx="punto.x"
        :cy="punto.y"
        r="3"
      />
    </svg>
    <button
      type="button"
      :class="[$style.etiqueta, resaltado && $style.resaltada]"
      :style="{ left: `${ubicacion.x}px`, top: `${ubicacion.y}px`, width: `${ubicacion.ancho}px` }"
      :aria-label="`${t('Explorar detalle')}: ${titulo}`"
      @click.stop="emit('abrir')"
    >
      <UIcon
        name="i-lucide-scan-search"
        class="size-4 shrink-0"
      /><span>{{ titulo }}</span><UIcon
        name="i-lucide-chevron-right"
        class="size-4 shrink-0"
      />
    </button>
  </div>
</template>

<style module>
.capa { position: absolute; inset: 0; z-index: 3; pointer-events: none; }
.lineas { position: absolute; width: 100%; height: 100%; overflow: hidden; }
.lineas line { stroke: #ccf4ff; stroke-width: 1.5; stroke-dasharray: 4 3; }
.lineas circle { fill: #00b2e6; stroke: white; stroke-width: 1.5; }
.etiqueta { position: absolute; display: flex; align-items: center; justify-content: space-between; gap: .35rem; height: 44px; padding: .45rem .65rem; border: 1px solid #bcefff; border-radius: .8rem; color: white; background: #073e54ed; font-size: .75rem; font-weight: 600; box-shadow: 0 2px 10px #0003; pointer-events: auto; cursor: pointer; }
.etiqueta span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.resaltada { background: #006e8e; border-color: white; }
</style>
