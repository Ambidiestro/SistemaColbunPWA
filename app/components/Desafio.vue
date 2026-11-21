<script setup lang="ts">
import { desafios } from '~~/shared/desafios'
import { tieneInsignia } from '~~/shared/progreso'

const { t } = useIdioma()

defineOptions({ name: 'DesafioEstacion' })

const props = defineProps<{ idEstacion: number }>()
const emit = defineEmits<{ volver: [] }>()
const { responderDesafio, insignias, estacionesVisitadas, secuencia, puedeAcceder, error } = usePasaporte()
const desafio = computed(() => desafios[props.idEstacion])
const completado = computed(() => tieneInsignia(props.idEstacion, desafio.value?.id, insignias.value))
const opcion = ref('')
const guardando = ref(false)
const incorrecta = ref(false)
watch(() => props.idEstacion, () => {
  opcion.value = ''
  incorrecta.value = false
})
async function responder() {
  if (!opcion.value || guardando.value || completado.value) return
  guardando.value = true
  incorrecta.value = false
  try {
    incorrecta.value = await responderDesafio(props.idEstacion, opcion.value) === false
  } finally { guardando.value = false }
}
</script>

<template>
  <UContainer class="max-w-2xl space-y-6 py-10">
    <template v-if="desafio">
      <UBadge
        v-if="desafio.provisional"
        color="warning"
        variant="soft"
      >
        {{ t("Trivia de demostración · contenido provisional") }}
      </UBadge>
      <h1 class="text-3xl font-bold">
        {{ t("Desafío de la estación") }} {{ t(idEstacion) }}
      </h1>
      <p class="text-lg">
        {{ t(desafio.pregunta) }}
      </p>
      <UAlert
        v-if="error"
        color="error"
        :description="t(error)"
        role="alert"
      />
      <UAlert
        v-if="completado"
        color="success"
        :title="t(`Insignia obtenida: ${desafio.insignia}`)"
        :description="t(desafio.explicacion)"
        role="status"
      />
      <form
        v-else
        class="space-y-5"
        @submit.prevent="responder"
      >
        <fieldset
          class="space-y-3"
          :disabled="guardando || !estacionesVisitadas.includes(idEstacion)"
        >
          <legend class="mb-3 font-semibold">
            {{ t("Selecciona una respuesta") }}
          </legend>
          <label
            v-for="alternativa in desafio.opciones"
            :key="alternativa.id"
            class="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border border-default p-4"
          >
            <input
              v-model="opcion"
              type="radio"
              :name="`desafio-${idEstacion}`"
              :value="alternativa.id"
              class="size-5 accent-emerald-600"
              required
            >
            <span>{{ t(alternativa.id) }}. {{ t(alternativa.texto) }}</span>
          </label>
        </fieldset>
        <UAlert
          v-if="incorrecta"
          color="warning"
          :title="t('Aún no es correcta')"
          :description="t('Puedes elegir otra opción y volver a intentar.')"
          role="status"
        />
        <p v-if="!estacionesVisitadas.includes(idEstacion)">
          {{ t("Primero escanea el target de esta estación.") }}
        </p>
        <UButton
          type="submit"
          class="min-h-11"
          :loading="guardando"
          :disabled="!opcion || guardando || !estacionesVisitadas.includes(idEstacion)"
        >
          {{ t("Comprobar respuesta") }}
        </UButton>
      </form>
      <div class="flex flex-wrap gap-3">
        <UButton
          v-if="puedeAcceder(idEstacion)"
          color="neutral"
          variant="outline"
          class="min-h-11"
          :disabled="guardando"
          @click="emit('volver')"
        >
          {{ t("Volver al visor") }}
        </UButton>
        <UButton
          v-if="completado && secuencia.siguiente"
          :to="`/estacion/${secuencia.siguiente}`"
          class="min-h-11"
          :disabled="guardando"
        >
          {{ t("Continuar en la estación") }} {{ t(secuencia.siguiente) }}
        </UButton>
        <UButton
          to="/pasaporte"
          class="min-h-11"
          :disabled="guardando"
        >
          {{ t("Ver mi pasaporte") }}
        </UButton>
      </div>
    </template>
  </UContainer>
</template>
