<script setup lang="ts">
import type { Estacion } from '~~/shared/catalogo'
import { validarEdicion, validarIdEstacion } from '~~/shared/catalogo'

const { t } = useIdioma()

definePageMeta({ middleware: 'admin', key: route => route.fullPath })
useSeoMeta({ title: () => t('Editar estación | Angostura AR'), robots: 'noindex, nofollow' })
let id: number
try {
  id = validarIdEstacion(useRoute().params.id)
} catch { throw createError({ statusCode: 404, message: 'Estación no encontrada.' }) }
const { data, status, error, refresh, clear } = await useFetch<Estacion[]>('/api/admin/estaciones', {
  key: 'admin-estaciones', server: false, cache: 'no-store', retry: 0
})
const original = ref<Estacion>()
const form = reactive({ nombre: '', urlGlb: '', urlMind: '', versionContenido: 1 })
const guardando = ref(false)
const mensaje = ref('')
const fallo = ref('')
function rellenar(estacion: Estacion) {
  original.value = { ...estacion }
  Object.assign(form, { ...estacion, versionContenido: estacion.versionContenido + 1 })
}
watch(data, (filas) => {
  const actual = filas?.find(e => e.id === id)
  if (actual) rellenar(actual)
}, { immediate: true })
watch(error, (e) => {
  if (e?.statusCode === 401) void navigateTo('/admin/login')
}, { immediate: true })
onBeforeUnmount(clear)
async function guardar() {
  if (!original.value || guardando.value) return
  guardando.value = true
  fallo.value = ''
  mensaje.value = ''
  try {
    const body = { nombre: form.nombre, urlGlb: form.urlGlb, urlMind: form.urlMind,
      versionContenido: Number(form.versionContenido), versionActual: original.value.versionContenido }
    validarEdicion(body)
    const publicada = await $fetch<Estacion>(`/api/admin/estaciones/${id}`, { method: 'PATCH', body, retry: 0 })
    rellenar(publicada)
    mensaje.value = `Versión ${publicada.versionContenido} publicada. Los teléfonos la recibirán al preparar el recorrido con conexión.`
  } catch (e) {
    const causa = e as { statusCode?: number, data?: { message?: string }, message?: string }
    if (causa.statusCode === 401) await navigateTo('/admin/login')
    fallo.value = causa.data?.message || causa.message || 'No se pudo guardar la estación.'
  } finally { guardando.value = false }
}
</script>

<template>
  <UContainer class="max-w-3xl space-y-6 py-10">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <h1 class="text-3xl font-bold">
        {{ t("Editar estación") }} {{ t(id) }}
      </h1>
      <UButton
        to="/admin/dashboard"
        color="neutral"
        variant="outline"
      >
        {{ t("Volver al dashboard") }}
      </UButton>
    </div>
    <nav
      class="flex flex-wrap gap-3"
      :aria-label="t('Seleccionar estación')"
    >
      <UButton
        v-for="numero in 4"
        :key="numero"
        :to="`/admin/estaciones/${numero}`"
        :disabled="guardando"
        :variant="id === numero ? 'solid' : 'outline'"
        :aria-current="id === numero ? 'page' : undefined"
        class="min-h-11"
      >
        {{ t("Estación") }} {{ t(numero) }}
      </UButton>
    </nav>
    <UAlert
      v-if="error || fallo"
      color="error"
      :title="t('No se pudo completar la operación')"
      :description="t(fallo || 'No se pudo cargar el catálogo. Revisa MySQL y vuelve a intentar.')"
    />
    <UAlert
      v-if="mensaje"
      color="success"
      :description="t(mensaje)"
      role="status"
    />
    <UButton
      color="neutral"
      variant="outline"
      :loading="status === 'pending'"
      :disabled="guardando"
      @click="refresh()"
    >
      {{ t("Recargar datos publicados") }}
    </UButton>
    <UCard v-if="original && !error">
      <p class="mb-5">
        {{ t("Versión publicada:") }} {{ t(original.versionContenido) }}{{ t(". Cada publicación debe aumentar la versión.") }}
      </p>
      <UForm
        :state="form"
        class="space-y-5"
        @submit="guardar"
      >
        <UFormField
          :label="t('Nombre')"
          name="nombre"
          required
        >
          <UInput
            v-model="form.nombre"
            class="w-full"
            maxlength="120"
            required
            :disabled="guardando"
          />
        </UFormField>
        <UFormField
          :label="t('Nueva versión del contenido')"
          name="versionContenido"
          required
        >
          <UInput
            v-model="form.versionContenido"
            type="number"
            :min="original.versionContenido + 1"
            :max="4294967295"
            step="1"
            required
            :disabled="guardando"
          />
        </UFormField>
        <UFormField
          :label="t('URL del modelo .glb')"
          name="urlGlb"
          required
        >
          <UInput
            v-model="form.urlGlb"
            class="w-full"
            type="url"
            maxlength="2048"
            required
            :disabled="guardando"
          />
        </UFormField>
        <UFormField
          :label="t('URL del target .mind')"
          name="urlMind"
          required
        >
          <UInput
            v-model="form.urlMind"
            class="w-full"
            type="url"
            maxlength="2048"
            required
            :disabled="guardando"
          />
        </UFormField>
        <p class="text-sm">
          {{ t("Sube los recursos a R2 antes de publicar. Para sustituir un archivo usa un nombre nuevo, por ejemplo pez-v2.glb: aumentar la versión no reemplaza un archivo guardado bajo la misma URL. El target debe contener una sola imagen.") }}
        </p>
        <UButton
          type="submit"
          class="min-h-11"
          :loading="guardando"
          :disabled="guardando"
        >
          {{ t("Publicar cambios") }}
        </UButton>
      </UForm>
    </UCard>
  </UContainer>
</template>
