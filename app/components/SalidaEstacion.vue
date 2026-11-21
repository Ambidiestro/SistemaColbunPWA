<script setup lang="ts">
const { t } = useIdioma()
const props = defineProps<{ completado: boolean, puedeResponder: boolean, estacion: number }>()
const emit = defineEmits<{ salir: [], desafio: [] }>()
const abierto = ref(false)
function solicitar() {
  if (props.completado) emit('salir')
  else abierto.value = true
}
function responder() {
  if (!props.puedeResponder) return
  abierto.value = false
  emit('desafio')
}
function salir() {
  abierto.value = false
  emit('salir')
}
defineExpose({ solicitar })
</script>

<template>
  <PanelDialogo
    v-model="abierto"
    :titulo="t('Te queda un descubrimiento')"
    :etiqueta="t(`Desafío de la estación ${estacion}`)"
  >
    <div class="mb-4 flex items-center gap-3">
      <span class="station-symbol"><UIcon
        name="i-lucide-award"
        class="size-7"
      /></span><strong>{{ t("Tu próxima insignia está cerca") }}</strong>
    </div>
    <p>{{ t("Al responder correctamente el desafío obtendrás tu insignia") }}{{ t(estacion < 4 ? ' y habilitarás la siguiente estación' : ' y completarás el recorrido') }}{{ t(". Tu progreso guardado se conserva aunque salgas.") }}</p>
    <p
      v-if="!puedeResponder"
      class="mt-4 text-sm text-muted"
    >
      {{ t("Primero escanea la imagen de esta estación para habilitar el desafío.") }}
    </p>
    <template #acciones>
      <div class="space-y-2">
        <UButton
          :disabled="!puedeResponder"
          icon="i-lucide-award"
          class="min-h-12 w-full justify-center"
          @click="responder"
        >
          {{ t("Responder desafío") }}
        </UButton><div class="grid grid-cols-2 gap-2">
          <UButton
            color="neutral"
            variant="outline"
            class="min-h-11 justify-center"
            @click="abierto = false"
          >
            {{ t("Seguir explorando") }}
          </UButton><UButton
            color="neutral"
            variant="ghost"
            class="min-h-11 justify-center"
            @click="salir"
          >
            {{ t("Salir de todos modos") }}
          </UButton>
        </div>
      </div>
    </template>
  </PanelDialogo>
</template>
