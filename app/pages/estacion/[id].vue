<script setup lang="ts">
import type { Estacion } from '~~/shared/catalogo'
import { desafios } from '~~/shared/desafios'
import { tieneInsignia } from '~~/shared/progreso'

const { t } = useIdioma()

definePageMeta({ key: route => route.fullPath })
const route = useRoute()
const { estaciones, cargar: cargarCatalogo } = useCatalogo()
const inicial = estaciones.value.find(e => String(e.id) === route.params.id)
if (!inicial) throw createError({ statusCode: 404, statusMessage: 'Estación no encontrada' })
// La estación se mantiene fija durante el visor aunque se prepare otro catálogo en otra pestaña.
const estacion = ref<Estacion>({ ...inicial })
const { ocupado, listo, error, verificar } = useRecorridoOffline(() => [estacion.value])
const comprobado = ref(false)
const sinConexion = ref(false)
const eventos = new AbortController()
const { guardarProgreso, insignias, estacionesVisitadas, error: errorProgreso } = usePasaporte()
const salida = ref<{ solicitar: () => void }>()
const completado = computed(() => tieneInsignia(estacion.value.id, desafios[estacion.value.id]?.id, insignias.value))
const detectada = ref(false)
const mostrandoDesafio = ref(false)
let registrando = false
const marcarVisita = async (id: number) => {
  if (registrando || detectada.value) return
  registrando = true
  try {
    detectada.value = await guardarProgreso(id)
  } finally { registrando = false }
}
async function revisar() {
  sinConexion.value = !navigator.onLine
  await verificar()
  comprobado.value = true
}
onMounted(async () => {
  await cargarCatalogo()
  estacion.value = { ...estaciones.value.find(e => e.id === inicial.id)! }
  void revisar()
  // Revalidar al volver desde otra pestaña: la caché podría haber sido eliminada.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void revisar()
  }, { signal: eventos.signal })
})
onBeforeUnmount(() => eventos.abort())
useSeoMeta({ title: () => `${estacion.value.nombre} | Angostura AR` })
</script>

<template>
  <div>
    <ArViewer
      v-if="listo && !ocupado && !mostrandoDesafio"
      :id-estacion="estacion.id"
      :url-glb="estacion.urlGlb"
      :url-mind="estacion.urlMind"
      @detectado="marcarVisita"
      @explorado="marcarVisita"
      @salir="salida?.solicitar()"
    >
      <template #acciones>
        <UButton
          v-if="detectada"
          class="min-h-11 w-full justify-center"
          @click="mostrandoDesafio = true"
        >
          {{ t("Responder desafío") }}
        </UButton>
      </template>
      <template #avisos>
        <p
          v-if="errorProgreso"
          role="alert"
          class="rounded-lg bg-red-950 p-3 text-center text-white"
        >
          {{ t(errorProgreso) }}
        </p>
      </template>
    </ArViewer>
    <Desafio
      v-else-if="mostrandoDesafio"
      :id-estacion="estacion.id"
      @volver="mostrandoDesafio = false"
    />
    <UContainer
      v-else
      class="max-w-xl space-y-6 py-16"
    >
      <h1 class="text-3xl font-bold">
        {{ t(estacion.nombre) }}
      </h1>
      <p
        v-if="ocupado || !comprobado"
        role="status"
      >
        {{ t("Comprobando los archivos guardados…") }}
      </p>
      <template v-else>
        <UAlert
          color="warning"
          :title="t(sinConexion ? 'Estación no disponible sin conexión' : 'Prepara esta estación antes de comenzar')"
          :description="t(error)"
        />
        <p>{{ t("Ve a Descargas con conexión para guardar el recorrido. Después podrás volver sin señal.") }}</p>
        <div class="flex flex-wrap gap-3">
          <UButton
            class="min-h-11"
            to="/descargas"
          >
            {{ t("Ir a Descargas") }}
          </UButton>
          <UButton
            class="min-h-11"
            color="neutral"
            variant="outline"
            @click="revisar"
          >
            {{ t("Volver a comprobar") }}
          </UButton>
        </div>
      </template>
    </UContainer>
    <SalidaEstacion
      ref="salida"
      :completado="completado"
      :puede-responder="estacionesVisitadas.includes(estacion.id)"
      :estacion="estacion.id"
      @desafio="mostrandoDesafio = true"
      @salir="navigateTo('/')"
    />
  </div>
</template>
