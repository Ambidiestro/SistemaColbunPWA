<script setup lang="ts">
definePageMeta({ middleware: 'admin' })
useSeoMeta({ title: 'Administración | Angostura AR', robots: 'noindex, nofollow' })
const error = ref('')
const saliendo = ref(false)
async function salir() {
  saliendo.value = true
  try {
    await $fetch('/api/auth/logout', { method: 'POST', retry: 0 })
    await navigateTo('/admin/login')
  } catch {
    error.value = 'No se pudo cerrar la sesión. Recupera conexión y vuelve a intentarlo.'
  } finally { saliendo.value = false }
}
</script>

<template>
  <UContainer class="max-w-3xl space-y-6 py-12">
    <h1 class="text-3xl font-bold">
      Administración
    </h1>
    <UAlert
      title="Sesión administrativa iniciada"
      description="El acceso está protegido. La gestión de contenidos y el panel de estadísticas se incorporarán en la siguiente etapa."
    />
    <UAlert
      v-if="error"
      color="error"
      :description="error"
      role="alert"
    />
    <UButton
      :loading="saliendo"
      class="min-h-11"
      color="neutral"
      @click="salir"
    >
      Cerrar sesión
    </UButton>
  </UContainer>
</template>
