<script setup lang="ts">
const { estaciones, cargar } = useCatalogo()
const { secuencia, cargado, puedeAcceder, error } = usePasaporte()
onMounted(cargar)

useSeoMeta({ title: 'Angostura AR | Explora el recorrido' })
</script>

<template>
  <UContainer class="max-w-3xl space-y-8 py-12">
    <div class="space-y-4">
      <p class="font-semibold text-primary">
        Parque Angostura
      </p>
      <h1 class="text-4xl font-bold tracking-tight">
        Cuatro estaciones para descubrir
      </h1>
      <p class="text-lg">
        Prepara el recorrido con conexión. En cada estación, apunta la cámara a su imagen para explorar la realidad aumentada.
      </p>
      <UButton
        to="/descargas"
        size="lg"
        class="min-h-11"
      >
        Preparar recorrido
      </UButton>
      <p>
        <NuxtLink
          to="/datos"
          class="inline-flex min-h-11 items-center underline"
        >Participar en la encuesta opcional</NuxtLink>
      </p>
    </div>
    <p
      v-if="!cargado && !error"
      role="status"
    >
      Cargando tu progreso…
    </p>
    <UAlert
      v-if="error"
      color="warning"
      :description="error"
    />
    <UAlert
      v-else-if="cargado"
      :color="secuencia.libre ? 'success' : 'info'"
      :title="secuencia.libre ? 'Recorrido completado: navegación libre' : `Continúa en la estación ${secuencia.siguiente}`"
      :description="secuencia.libre ? 'Puedes volver a escanear cualquier estación.' : 'Acierta cada desafío para avanzar. Al completar los cuatro podrás volver a cualquiera.'"
    />
    <div class="grid gap-4 sm:grid-cols-2">
      <UCard
        v-for="estacion in estaciones"
        :key="estacion.id"
      >
        <h2 class="mb-4 text-xl font-semibold">
          {{ estacion.nombre }}
        </h2>
        <UButton
          :to="puedeAcceder(estacion.id) ? `/estacion/${estacion.id}` : undefined"
          :disabled="!puedeAcceder(estacion.id)"
          :class="{ 'opacity-50': !puedeAcceder(estacion.id) }"
          variant="outline"
          class="min-h-11"
        >
          {{ puedeAcceder(estacion.id) ? 'Abrir' : 'Bloqueada' }} estación {{ estacion.id }}
        </UButton>
      </UCard>
    </div>
  </UContainer>
</template>
