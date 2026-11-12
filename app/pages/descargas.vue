<script setup lang="ts">
import { obtenerCatalogoPublicado } from '~~/lib/offline/catalogo'
import type { Estacion } from '~~/shared/catalogo'
import { estaciones as estacionesEstaticas } from '~~/shared/estaciones'

useSeoMeta({ title: 'Preparar recorrido | Angostura AR' })
const { estaciones, cargar, activar, error: errorCatalogo } = useCatalogo()
const { secuencia, cargado } = usePasaporte()
const candidato = ref<Estacion[]>()
const consultando = ref(false)
const aviso = ref('')
const seleccionado = computed(() => candidato.value ?? estaciones.value)
const { archivos, progreso, ocupado, listo, error, fase, espacio, persistente, verificar, preparar } = useRecorridoOffline(seleccionado)
const trabajando = computed(() => consultando.value || ocupado.value)
const filas = computed(() => seleccionado.value.map((estacion) => {
  const recursos = archivos.value.filter(a => a.estacionId === estacion.id)
  const guardada = recursos.length > 0 && recursos.every(a => ['guardado', 'existente'].includes(a.estado))
  return {
    ...estacion,
    estado: recursos.some(a => a.estado === 'descargando')
      ? 'Descargando'
      : guardada ? 'Descargada' : 'Pendiente',
    error: recursos.find(a => a.error)?.error
  }
}))
const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`
async function revisar() {
  if (trabajando.value) return
  aviso.value = ''
  candidato.value = undefined
  await cargar()
  if (await verificar()) return
  // Un catálogo previamente publicado puede apuntar a recursos que ya cambiaron.
  // Verifica el estático sin consultar MySQL y úsalo también al abrir el visor.
  if (JSON.stringify(estaciones.value) === JSON.stringify(estacionesEstaticas)) return
  candidato.value = estacionesEstaticas.map(estacion => ({ ...estacion }))
  if (await verificar()) {
    try {
      await activar(candidato.value)
      candidato.value = undefined
    } catch (causa) {
      aviso.value = causa instanceof Error ? causa.message : 'No se pudo activar el recorrido local.'
    }
  }
}
async function actualizar() {
  if (trabajando.value) return
  consultando.value = true
  aviso.value = ''
  try {
    candidato.value = await obtenerCatalogoPublicado()
    // Una descarga ya guardada no necesita HEAD, GET ni MySQL para validarse.
    if (await verificar() || await preparar()) {
      await activar(candidato.value)
      candidato.value = undefined
    }
  } catch (causa) {
    aviso.value = causa instanceof Error ? causa.message : 'No se pudo actualizar el recorrido.'
  } finally { consultando.value = false }
}
onMounted(revisar)
</script>

<template>
  <UContainer class="max-w-2xl space-y-6 py-10">
    <div class="space-y-2">
      <h1 class="text-3xl font-bold">
        Prepara tu recorrido
      </h1>
      <p>Descarga las cuatro estaciones con conexión antes de visitar el parque.</p>
      <p class="text-sm text-muted">
        Las descargas se comprueban en este dispositivo. Si el servidor no responde, se usa el catálogo incluido en la aplicación.
      </p>
    </div>
    <UAlert
      v-if="error || aviso || errorCatalogo"
      color="warning"
      title="Recorrido pendiente"
      :description="error || aviso || errorCatalogo"
    />
    <UAlert
      v-if="listo && !trabajando"
      color="success"
      title="Todo listo"
      description="Aplicación, motor AR y las cuatro estaciones comprobados en este dispositivo."
    />
    <ul
      class="space-y-3"
      aria-label="Estado de las estaciones"
    >
      <li
        v-for="estacion in filas"
        :key="estacion.id"
        class="rounded-xl border border-default bg-elevated p-4"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="font-semibold">
            {{ estacion.nombre }}
            <span class="text-sm font-normal">· v{{ estacion.versionContenido }}</span>
          </h2>
          <UBadge
            :color="estacion.estado === 'Descargada' ? 'success' : 'neutral'"
            variant="soft"
          >
            {{ estacion.estado }}
          </UBadge>
        </div>
        <p
          v-if="estacion.error"
          class="mt-2 text-sm text-error"
        >
          {{ estacion.error }}
        </p>
      </li>
    </ul>
    <div
      class="space-y-3"
      aria-live="polite"
    >
      <p role="status">
        {{ fase }}
      </p>
      <UProgress
        :model-value="progreso"
        aria-label="Archivos de estaciones guardados"
      />
      <p
        v-if="espacio"
        class="text-sm text-muted"
      >
        Espacio libre estimado: {{ espacio.disponible === null ? 'no informado por el navegador' : mb(espacio.disponible) }}.
        Descarga con margen: {{ espacio.necesario === null ? 'tamaño total no informado' : mb(espacio.necesario) }}.
      </p>
      <p
        v-if="persistente === false"
        class="text-sm text-muted"
      >
        El navegador puede liberar estos archivos. Comprueba el recorrido antes de salir.
      </p>
    </div>
    <div class="flex flex-wrap gap-3">
      <UButton
        class="min-h-11"
        :loading="trabajando"
        :disabled="trabajando"
        @click="actualizar"
      >
        Preparar todo el recorrido
      </UButton>
      <UButton
        class="min-h-11"
        color="neutral"
        variant="outline"
        :disabled="trabajando"
        @click="revisar"
      >
        Comprobar descargas
      </UButton>
      <UButton
        class="min-h-11"
        :to="secuencia.siguiente ? `/estacion/${secuencia.siguiente}` : '/'"
        :disabled="!listo || ocupado || !!candidato || !cargado"
      >
        {{ secuencia.siguiente ? `Continuar en la estación ${secuencia.siguiente}` : 'Elegir estación' }}
      </UButton>
    </div>
  </UContainer>
</template>
