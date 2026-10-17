<script setup lang="ts">
const { $pwa } = useNuxtApp()
const route = useRoute()
</script>

<template>
  <div
    v-if="$pwa && !route.path.startsWith('/estacion/')"
    class="flex flex-wrap gap-2"
  >
    <UButton
      v-if="$pwa.showInstallPrompt"
      class="min-h-11"
      @click="$pwa.install()"
    >
      Instalar aplicación
    </UButton>
    <UButton
      v-if="$pwa.needRefresh"
      class="min-h-11"
      color="neutral"
      @click="$pwa.updateServiceWorker(true)"
    >
      Actualizar aplicación
    </UButton>
  </div>
</template>
