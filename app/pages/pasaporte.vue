<script setup lang="ts">
import { desafios } from '~~/shared/desafios'

const { estaciones, cargar: cargarCatalogo } = useCatalogo()
onMounted(cargarCatalogo)

const { estacionesVisitadas, respuestasTrivias, insignias, secuencia, cargado, error, reiniciarPasaporte, cargar } = usePasaporte()
const aviso = useState('progreso-aviso', () => '')
useSeoMeta({ title: 'Mi pasaporte | Angostura AR' })
</script>

<template>
  <UContainer class="max-w-2xl space-y-6 py-10">
    <h1 class="text-3xl font-bold">
      Mi pasaporte
    </h1>
    <p>{{ estacionesVisitadas.length }} de 4 estaciones visitadas. Tu progreso se guarda en este dispositivo.</p>
    <p>{{ secuencia.completadas.length }} de 4 insignias obtenidas al resolver los desafíos.</p>
    <UAlert
      v-if="aviso"
      color="warning"
      title="Sigue el orden del recorrido"
      :description="aviso"
      role="alert"
    />
    <UAlert
      v-if="cargado && secuencia.libre"
      color="success"
      title="Recorrido completado"
      description="Ya puedes visitar cualquier estación en el orden que prefieras."
    />
    <UAlert
      v-if="error"
      color="warning"
      :description="error"
    />
    <UButton
      v-if="!cargado"
      color="neutral"
      variant="outline"
      @click="cargar"
    >
      Volver a cargar progreso
    </UButton>
    <UButton
      v-else
      :to="secuencia.siguiente ? `/estacion/${secuencia.siguiente}` : '/'"
      class="min-h-11"
    >
      {{ secuencia.siguiente ? `Continuar en la estación ${secuencia.siguiente}` : 'Elegir estación' }}
    </UButton>
    <ul class="space-y-3">
      <li
        v-for="estacion in estaciones"
        :key="estacion.id"
        class="rounded-xl border border-default p-4"
      >
        <p class="font-semibold">
          {{ estacion.nombre }} · {{ estacionesVisitadas.includes(estacion.id) ? 'Visitada' : 'Pendiente' }}
        </p>
        <p
          v-if="insignias[estacion.id]"
          class="mt-2 font-semibold text-primary"
        >
          Insignia: {{ desafios[estacion.id]?.insignia || 'Desafío completado' }}
        </p>
        <p v-else-if="respuestasTrivias[estacion.id]">
          Trivia respondida · insignia pendiente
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
