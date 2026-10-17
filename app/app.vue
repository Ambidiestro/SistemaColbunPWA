<script setup lang="ts">
useHead({ htmlAttrs: { lang: 'es-CL' } })
useSeoMeta({ description: 'Explora las cuatro estaciones de realidad aumentada del Parque Angostura.' })
</script>

<template>
  <UApp>
    <header class="border-b border-default">
      <UContainer class="flex min-h-16 flex-wrap items-center justify-between gap-3 py-2">
        <NuxtLink
          to="/"
          class="inline-flex min-h-11 items-center text-lg font-bold"
        >Angostura AR</NuxtLink>
        <nav
          class="flex gap-2"
          aria-label="Navegación principal"
        >
          <UButton
            to="/"
            color="neutral"
            variant="ghost"
            class="min-h-11"
          >
            Estaciones
          </UButton>
          <UButton
            to="/descargas"
            color="neutral"
            variant="ghost"
            class="min-h-11"
          >
            Descargas
          </UButton>
          <UButton
            to="/pasaporte"
            color="neutral"
            variant="ghost"
            class="min-h-11"
          >
            Pasaporte
          </UButton>
        </nav>
        <PwaActions />
      </UContainer>
    </header>
    <main><NuxtPage /></main>
  </UApp>
</template>
