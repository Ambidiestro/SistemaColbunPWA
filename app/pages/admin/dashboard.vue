<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { FilaDemografica, ResumenMetricas } from '~~/shared/metricas'
import { rangosEdad, sexos, comunas } from '~~/shared/demografia'

definePageMeta({ middleware: 'admin' })
useSeoMeta({ title: 'Estadísticas | Angostura AR', robots: 'noindex, nofollow' })
const pagina = ref(1)
const saliendo = ref(false)
const errorSalida = ref('')
const { data, status, error, refresh, clear } = await useFetch<ResumenMetricas>('/api/admin/metricas', {
  key: 'admin-metricas', query: { pagina, tamanoPagina: 20 }, server: false, cache: 'no-store', retry: 0
})
const etiqueta = (valor: string | null, lista: ReadonlyArray<{ value: string, label: string }>) =>
  lista.find(e => e.value === (valor ?? ''))?.label ?? 'Sin clasificar'
const columnas: TableColumn<FilaDemografica>[] = [
  { accessorKey: 'id', header: 'Registro' },
  { accessorKey: 'fecha', header: 'Día recibido' },
  { accessorKey: 'rangoEdad', header: 'Rango de edad', cell: ({ row }) => etiqueta(row.original.rangoEdad, rangosEdad) },
  { accessorKey: 'sexo', header: 'Sexo', cell: ({ row }) => etiqueta(row.original.sexo, sexos) },
  { accessorKey: 'comuna', header: 'Comuna', cell: ({ row }) => etiqueta(row.original.comuna, comunas) }
]
const desgloses = computed(() => data.value
  ? [
      { titulo: 'Rangos de edad', grupos: data.value.porRangoEdad },
      { titulo: 'Sexo', grupos: data.value.porSexo },
      { titulo: 'Top 5 comunas declaradas', grupos: data.value.topComunas }
    ]
  : [])
watch(error, (value) => {
  if (value?.statusCode === 401) {
    clear()
    void navigateTo('/admin/login')
  }
}, { immediate: true })
onBeforeUnmount(clear)
async function salir() {
  saliendo.value = true
  errorSalida.value = ''
  try {
    await $fetch('/api/auth/logout', { method: 'POST', retry: 0 })
    clear()
    await navigateTo('/admin/login')
  } catch {
    errorSalida.value = 'No se pudo cerrar la sesión. Recupera conexión y vuelve a intentar.'
  } finally { saliendo.value = false }
}
</script>

<template>
  <UContainer class="space-y-8 py-10">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <p class="font-semibold text-primary">
          Administración
        </p>
        <h1 class="text-3xl font-bold">
          Estadísticas del recorrido
        </h1>
      </div>
      <div class="flex gap-3">
        <UButton
          to="/admin/estaciones/1"
          class="min-h-11"
          :disabled="saliendo"
        >
          Gestionar estaciones
        </UButton>
        <UButton
          class="min-h-11"
          color="neutral"
          variant="outline"
          :loading="status === 'pending'"
          :disabled="saliendo"
          @click="refresh()"
        >
          Actualizar
        </UButton>
        <UButton
          class="min-h-11"
          color="neutral"
          :loading="saliendo"
          @click="salir"
        >
          Cerrar sesión
        </UButton>
      </div>
    </div>
    <p>Acumulado de registros recibidos. Las respuestas y los eventos de visita no equivalen a personas únicas; la demografía no está vinculada al pasaporte.</p>
    <UAlert
      v-if="errorSalida"
      color="error"
      :description="errorSalida"
      role="alert"
    />
    <UAlert
      v-if="error"
      color="error"
      title="No se pudieron cargar las métricas"
      description="Comprueba la conexión y MySQL. Puedes volver a intentar con Actualizar."
      role="alert"
    />
    <p
      v-else-if="status === 'pending' || !data"
      role="status"
    >
      Cargando estadísticas…
    </p>
    <template v-else>
      <div class="grid gap-4 md:grid-cols-3">
        <UCard>
          <h2 class="font-medium">
            Respuestas demográficas
          </h2>
          <p class="mt-3 text-4xl font-bold tabular-nums">
            {{ data.totalRespuestas }}
          </p>
        </UCard>
        <UCard>
          <h2 class="font-medium">
            Visitas registradas a estaciones
          </h2>
          <p class="mt-3 text-4xl font-bold tabular-nums">
            {{ data.totalVisitasEstaciones }}
          </p>
        </UCard>
        <UCard>
          <h2 class="font-medium">
            {{ data.estacionesMasVisitadas.length > 1 ? 'Estaciones más visitadas · empate' : 'Estación más visitada' }}
          </h2>
          <p class="mt-3 text-2xl font-bold">
            {{ data.estacionesMasVisitadas.map(e => e.nombre).join(', ') || 'Sin visitas todavía' }}
          </p>
          <p v-if="data.estacionesMasVisitadas.length">
            {{ data.estacionesMasVisitadas[0]?.total }} eventos por estación
          </p>
        </UCard>
      </div>
      <div class="grid gap-4 lg:grid-cols-3">
        <UCard
          v-for="desglose in desgloses"
          :key="desglose.titulo"
        >
          <h2 class="mb-5 text-xl font-semibold">
            {{ desglose.titulo }}
          </h2>
          <p v-if="!desglose.grupos.length">
            Todavía no hay respuestas.
          </p>
          <ul
            v-else
            class="space-y-4"
          >
            <li
              v-for="grupo in desglose.grupos"
              :key="grupo.valor ?? 'sin-respuesta'"
              class="space-y-2"
            >
              <div class="flex justify-between gap-2">
                <span>{{ grupo.etiqueta }}</span><span class="font-semibold tabular-nums">{{ grupo.total }}</span>
              </div>
              <UProgress
                :model-value="grupo.total"
                :max="Math.max(1, data.totalRespuestas)"
                :aria-label="`${desglose.titulo}: ${grupo.etiqueta}, ${grupo.total} de ${data.totalRespuestas}`"
              />
            </li>
          </ul>
        </UCard>
      </div>
      <UCard>
        <h2 class="mb-4 text-xl font-semibold">
          Últimas respuestas demográficas
        </h2>
        <p class="mb-4 text-sm">
          Detalle restringido a administración. Estas filas individuales no constituyen una publicación anonimizada.
        </p>
        <UTable
          :data="data.filas"
          :columns="columnas"
          empty="Aún no hay respuestas demográficas."
        />
        <div class="mt-5 flex flex-wrap items-center justify-between gap-4">
          <p>Página {{ data.pagina }} de {{ data.totalPaginas }} · {{ data.totalRespuestas }} registros</p>
          <UPagination
            v-if="data.totalRespuestas > data.tamanoPagina"
            :page="data.pagina"
            :total="data.totalRespuestas"
            :items-per-page="data.tamanoPagina"
            size="lg"
            aria-label="Páginas de respuestas"
            @update:page="pagina = $event"
          />
        </div>
      </UCard>
    </template>
  </UContainer>
</template>
