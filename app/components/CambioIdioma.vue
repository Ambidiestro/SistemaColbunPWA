<script setup lang="ts">
const { idioma, cambiarIdioma } = useIdioma()
</script>

<template>
  <select
    :value="idioma"
    aria-label="Idioma / Language"
    class="min-h-11 w-16 shrink-0 rounded-lg border border-default bg-default px-2 text-sm font-semibold"
    @change="cambiarIdioma(($event.target as HTMLSelectElement).value)"
  >
    <option
      value="es"
      lang="es"
    >
      ES
    </option>
    <option
      value="en"
      lang="en"
    >
      EN
    </option>
  </select>
</template>
