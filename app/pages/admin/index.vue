<script setup lang="ts">
definePageMeta({ middleware: 'admin' })
useSeoMeta({ title: 'Administración | Angostura AR', robots: 'noindex, nofollow' })
await navigateTo('/admin/dashboard', { replace: true })
</script>

<template>
  <p role="status">
    Abriendo estadísticas…
  </p>
</template>
