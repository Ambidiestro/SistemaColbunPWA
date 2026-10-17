<script setup lang="ts">
const password = ref('')
const cargando = ref(false)
const error = ref('')
useSeoMeta({ title: 'Acceso administrativo | Angostura AR', robots: 'noindex, nofollow' })
async function entrar() {
  if (cargando.value) return
  cargando.value = true
  error.value = ''
  try {
    await $fetch('/api/auth/login', { method: 'POST', body: { password: password.value }, retry: 0 })
    await navigateTo('/admin/dashboard')
  } catch (cause) {
    const status = (cause as { statusCode?: number }).statusCode
    error.value = status === 401
      ? 'Contraseña incorrecta.'
      : status === 429
        ? 'Demasiados intentos. Espera 15 minutos antes de volver a intentar.'
        : 'No se pudo iniciar sesión. Comprueba la conexión y la configuración del servidor.'
  } finally {
    password.value = ''
    cargando.value = false
  }
}
</script>

<template>
  <UContainer class="max-w-lg space-y-6 py-12">
    <p class="font-semibold text-primary">
      Acceso restringido
    </p>
    <h1 class="text-3xl font-bold">
      Administración Angostura AR
    </h1>
    <p>Ingresa la contraseña de administración. Esta sesión es independiente del recorrido del visitante.</p>
    <form
      class="space-y-5"
      @submit.prevent="entrar"
    >
      <UFormField
        label="Contraseña"
        name="password"
      >
        <UInput
          id="password"
          v-model="password"
          type="password"
          autocomplete="current-password"
          required
          :disabled="cargando"
          class="w-full"
          size="lg"
        />
      </UFormField>
      <UAlert
        v-if="error"
        color="error"
        :description="error"
        role="alert"
      />
      <UButton
        type="submit"
        :loading="cargando"
        class="min-h-11"
      >
        Iniciar sesión
      </UButton>
    </form>
    <p class="text-sm">
      La sesión caduca en una hora y requiere conexión.
    </p>
  </UContainer>
</template>
