<script setup lang="ts">
const { t } = useIdioma()
const tema = useColorMode()
const oscuro = computed(() => tema.value === 'dark')
</script>

<template>
  <button
    type="button"
    class="ar-button shrink-0"
    :aria-label="t(oscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro')"
    :title="t(oscuro ? 'Tema claro' : 'Tema oscuro')"
    @click="tema.preference = oscuro ? 'light' : 'dark'"
  >
    <UIcon
      :name="oscuro ? 'i-lucide-sun' : 'i-lucide-moon'"
      class="size-5"
    />
    <span class="sr-only">{{ t(oscuro ? 'Tema claro' : 'Tema oscuro') }}</span>
  </button>
</template>
