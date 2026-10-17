<script setup lang="ts">
import { estaciones } from '~/data/estaciones'

const { estacionesVisitadas, respuestasTrivias, error, reiniciarPasaporte, cargar } = usePasaporte()
const eventos = new AbortController()
onMounted(() => document.addEventListener('visibilitychange', () => {
  if (!document.hidden) void cargar()
}, { signal: eventos.signal }))
onBeforeUnmount(() => eventos.abort())
useSeoMeta({ title: 'Mi pasaporte | Angostura AR' })
</script>

<template>
  <UContainer class="max-w-2xl space-y-6 py-10">
    <h1 class="text-3xl font-bold">
      Mi pasaporte
    </h1>
    <p>{{ estacionesVisitadas.length }} de 4 estaciones visitadas. Tu progreso se guarda en este dispositivo.</p>
    <UAlert
      v-if="error"
      color="warning"
      :description="error"
    />
    <ul class="space-y-3">
      <li
        v-for="estacion in estaciones"
        :key="estacion.id"
        class="rounded-xl border border-default p-4"
      >
        <p class="font-semibold">
          {{ estacion.nombre }} · {{ estacionesVisitadas.includes(estacion.id) ? 'Visitada' : 'Pendiente' }}
        </p>
        <p v-if="respuestasTrivias[estacion.id]">
          Trivia respondida
        </p>
      </li>
    </ul>
    <UButton
      class="min-h-11"
      color="neutral"
      variant="outline"
      @click="reiniciarPasaporte"
    >
      Reiniciar mi pasaporte
    </UButton>
  </UContainer>
</template>
