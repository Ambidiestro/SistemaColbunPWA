<script setup lang="ts">
const { estaciones, cargar } = useCatalogo()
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
    <div class="grid gap-4 sm:grid-cols-2">
      <UCard
        v-for="estacion in estaciones"
        :key="estacion.id"
      >
        <h2 class="mb-4 text-xl font-semibold">
          {{ estacion.nombre }}
        </h2>
        <UButton
          :to="`/estacion/${estacion.id}`"
          variant="outline"
          class="min-h-11"
        >
          Abrir estación {{ estacion.id }}
        </UButton>
      </UCard>
    </div>
  </UContainer>
</template>
