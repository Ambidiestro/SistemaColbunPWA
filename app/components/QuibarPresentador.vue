<script setup lang="ts">
const props = defineProps<{
  x: number
  distancia: number
  caminando: boolean
  vuelta: boolean
  energia: number
  segundos: number
  activo: boolean
  reducir: boolean
  impulso: number
  gesto: 'explicar' | 'senalar' | 'saludar'
}>()

// Cada fotograma contiene a Quibar completo: nunca se ensamblan cabeza, ropa o extremidades.
const boca = computed(() => {
  if (!props.activo || props.caminando || props.reducir || props.energia < 0.06) return 0
  return props.energia > 0.67 ? 2 : 1
})
const fotograma = computed(() => {
  if (props.reducir) return 0
  if (props.caminando) return 8 + Math.floor(Math.max(0, props.distancia) / 18) % 8
  if (!props.activo) return 0
  if (props.gesto === 'saludar') return boca.value ? 7 : 6
  if (props.gesto === 'senalar') return boca.value ? 5 : 4
  if (!boca.value && props.segundos % 5.7 > 5.52) return 3
  return boca.value
})
const reflejado = computed(() => props.caminando ? props.vuelta : props.x < 0.5)
// Alineación del dibujo entero con el suelo; mantiene la proporción original en todas las poses.
const apoyo = [0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 5, 8, 4, 3, 3, 6]
const origen = computed(() => ({
  x: -(fotograma.value % 4) * 271.5 - 12,
  y: -Math.floor(fotograma.value / 4) * 362 + (apoyo[fotograma.value] ?? 0)
}))
</script>

<template>
  <div
    :class="$style.actor"
    :style="{ left: `${x * 100}%` }"
    data-quibar-actor
    :data-caminando="caminando"
    :data-boca="boca"
    :data-fotograma="fotograma"
    :data-energia="energia.toFixed(2)"
    aria-hidden="true"
  >
    <svg
      viewBox="0 0 271.5 362"
      xmlns="http://www.w3.org/2000/svg"
      :style="{ transform: reflejado ? 'scaleX(-1)' : undefined }"
      focusable="false"
    >
      <image
        href="/images/quibar-completo-v4.png"
        :x="origen.x"
        :y="origen.y"
        width="1086"
        height="1448"
      />
    </svg>
  </div>
</template>

<style module>
.actor {
  position: absolute;
  bottom: -3px;
  width: var(--quibar-ancho, 120px);
  height: var(--quibar-alto, 160px);
  pointer-events: none;
  will-change: left;
}
.actor > svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>
