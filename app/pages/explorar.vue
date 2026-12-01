<script setup lang="ts">
import type { Estacion } from '~~/shared/catalogo'

const { t } = useIdioma()
const { estaciones, cargar } = useCatalogo()
const catalogo = ref<Estacion[]>(estaciones.value.map(e => ({ ...e })))
const { listo, ocupado, error, verificar, preparar, progreso } = useRecorridoOffline(catalogo)
const comprobado = ref(false)
onMounted(async () => {
  await cargar()
  catalogo.value = estaciones.value.map(e => ({ ...e }))
  await verificar()
  comprobado.value = true
})
useSeoMeta({ title: () => t('Modo libre · Angostura AR') })
</script>

<template>
  <ArViewer
    v-if="listo"
    :id-estacion="catalogo[0]!.id"
    :url-glb="catalogo[0]!.urlGlb"
    :url-mind="catalogo[0]!.urlMind"
    :catalogo-libre="catalogo"
    @salir="navigateTo('/')"
  />
  <UContainer
    v-else
    class="max-w-xl space-y-5 py-12"
  >
    <p class="brand-kicker">
      {{ t('Modo libre') }}
    </p>
    <h1 class="text-3xl font-bold">
      {{ t('Cuatro estaciones, una cámara') }}
    </h1>
    <p>{{ t('Prepara las cuatro estaciones para poder cambiar de QR incluso sin conexión.') }}</p>
    <p
      v-if="ocupado || !comprobado"
      role="status"
    >
      {{ t('Comprobando los archivos guardados…') }} {{ progreso }} %
    </p>
    <template v-else>
      <UAlert
        v-if="error"
        color="warning"
        :title="t('Prepara el recorrido antes de comenzar')"
        :description="t(error)"
      />
      <UButton
        class="min-h-12"
        icon="i-lucide-download"
        @click="preparar"
      >
        {{ t('Preparar todo el recorrido') }}
      </UButton>
      <UButton
        class="ml-3 min-h-12"
        color="neutral"
        variant="outline"
        @click="verificar"
      >
        {{ t('Volver a comprobar') }}
      </UButton>
    </template>
    <NuxtLink
      to="/"
      class="block py-3 text-primary"
    >{{ t('Volver a estaciones') }}</NuxtLink>
  </UContainer>
</template>
