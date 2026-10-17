<script setup lang="ts">
import { estaciones } from '~/data/estaciones'

definePageMeta({ key: route => route.fullPath })
const route = useRoute()
const estacion = estaciones.find(e => String(e.id) === route.params.id)
if (!estacion) throw createError({ statusCode: 404, statusMessage: 'Estación no encontrada' })
const { ocupado, listo, error, verificar } = useRecorridoOffline([estacion])
const comprobado = ref(false)
const sinConexion = ref(false)
const eventos = new AbortController()
const { guardarProgreso, error: errorProgreso } = usePasaporte()
const marcarVisita = (id: number) => {
  void guardarProgreso(id)
}
async function revisar() {
  sinConexion.value = !navigator.onLine
  await verificar()
  comprobado.value = true
}
onMounted(() => {
  void revisar()
  // Revalidar al volver desde otra pestaña: la caché podría haber sido eliminada.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void revisar()
  }, { signal: eventos.signal })
})
onBeforeUnmount(() => eventos.abort())
useSeoMeta({ title: `${estacion.nombre} | Angostura AR` })
</script>

<template>
  <div>
    <ArViewer
      v-if="listo && !ocupado"
      :id-estacion="estacion.id"
      :url-glb="estacion.urlGlb"
      :url-mind="estacion.urlMind"
      @detectado="marcarVisita"
      @salir="navigateTo('/')"
    />
    <UContainer
      v-else
      class="max-w-xl space-y-6 py-16"
    >
      <h1 class="text-3xl font-bold">
        {{ estacion.nombre }}
      </h1>
      <p
        v-if="ocupado || !comprobado"
        role="status"
      >
        Comprobando los archivos guardados…
      </p>
      <template v-else>
        <UAlert
          color="warning"
          :title="sinConexion ? 'Estación no disponible sin conexión' : 'Prepara esta estación antes de comenzar'"
          :description="error"
        />
        <p>Ve a Descargas con conexión para guardar el recorrido. Después podrás volver sin señal.</p>
        <div class="flex flex-wrap gap-3">
          <UButton
            class="min-h-11"
            to="/descargas"
          >
            Ir a Descargas
          </UButton>
          <UButton
            class="min-h-11"
            color="neutral"
            variant="outline"
            @click="revisar"
          >
            Volver a comprobar
          </UButton>
        </div>
      </template>
    </UContainer>
    <p
      v-if="errorProgreso"
      role="alert"
      class="fixed inset-x-4 top-28 z-[60] rounded-lg bg-red-950 p-3 text-center text-white"
    >
      {{ errorProgreso }}
    </p>
  </div>
</template>
