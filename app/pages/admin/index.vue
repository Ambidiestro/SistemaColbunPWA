<script setup lang="ts">
const { t } = useIdioma()
definePageMeta({ middleware: 'admin' })
useSeoMeta({ title: () => t('Administración | Angostura AR'), robots: 'noindex, nofollow' })
await navigateTo('/admin/dashboard', { replace: true })
</script>

<template>
  <p role="status">
    {{ t("Abriendo estadísticas…") }}
  </p>
</template>
