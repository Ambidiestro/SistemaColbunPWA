<script setup lang="ts">
import { identidadEstaciones as temas, nombreEstacion } from '~~/shared/identidad'
import { obtenerCatalogoPublicado } from '~~/lib/offline/catalogo'
import type { Estacion } from '~~/shared/catalogo'
import { estaciones as estacionesEstaticas } from '~~/shared/estaciones'

const { t } = useIdioma()

useSeoMeta({ title: () => t('Preparar recorrido | Angostura AR') })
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
    guardados: recursos.filter(a => ['guardado', 'existente'].includes(a.estado)).length,
    total: recursos.length,
    estado: recursos.some(a => a.estado === 'descargando')
      ? 'Descargando'
      : guardada ? 'Descargada' : 'Pendiente',
    error: recursos.find(a => a.error)?.error
  }
}))
const descargadas = computed(() => filas.value.filter(e => e.estado === 'Descargada').length)
const problema = computed(() => error.value || aviso.value || errorCatalogo.value)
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
  <div class="expedition-page space-y-8">
    <header class="max-w-2xl space-y-3">
      <p class="brand-kicker">
        {{ t("Prepara hoy. Explora a tu ritmo.") }}
      </p><h1 class="expedition-title">
        {{ t("Lleva Angostura contigo.") }}
      </h1><p class="leading-relaxed text-muted">
        {{ t("Guarda los modelos, las imágenes de reconocimiento y las voces disponibles de Quibar. Después, el recorrido te acompaña aunque no tengas señal.") }}
      </p>
    </header>
    <section
      :class="$style.paquete"
      :aria-label="t('Preparación del recorrido')"
    >
      <div :class="$style.resumen">
        <div class="flex items-start gap-4">
          <span :class="$style.simbolo"><UIcon
            :name="listo ? 'i-lucide-circle-check' : 'i-lucide-download'"
            class="size-7"
          /></span><div>
            <p class="brand-kicker mb-1">
              {{ t("El recorrido completo") }}
            </p><h2 class="text-2xl font-bold">
              {{ t(listo ? 'Todo listo para explorar' : 'Cuatro estaciones en tu bolsillo') }}
            </h2><p class="mt-2 text-sm text-muted">
              {{ t(listo ? 'Los archivos se comprobaron en este dispositivo.' : 'La preparación guarda lo necesario para abrir la experiencia sin conexión.') }}
            </p>
          </div>
        </div>
        <div class="mt-6 flex items-center justify-between gap-3 text-sm">
          <span
            role="status"
            aria-live="polite"
          >{{ t(trabajando ? fase : listo ? 'Disponible sin conexión' : 'Prepara o comprueba tu recorrido') }}</span><strong>{{ t(progreso) }} %</strong>
        </div>
        <UProgress
          :model-value="progreso"
          class="mt-3"
          :aria-label="t('Porcentaje de archivos guardados')"
        />
        <p class="mt-2 text-xs text-muted">
          {{ t("Progreso por archivos guardados ·") }} {{ t(descargadas) }} {{ t("de 4 estaciones") }}
        </p>
        <div class="mt-6 flex flex-wrap gap-3">
          <UButton
            icon="i-lucide-download"
            size="lg"
            class="min-h-12"
            :loading="trabajando"
            :disabled="trabajando"
            @click="actualizar"
          >
            {{ t(listo ? 'Buscar actualizaciones' : 'Preparar todo el recorrido') }}
          </UButton><UButton
            icon="i-lucide-refresh-cw"
            color="neutral"
            variant="outline"
            class="min-h-12"
            :disabled="trabajando"
            @click="revisar"
          >
            {{ t("Comprobar descargas") }}
          </UButton>
        </div>
      </div>
      <aside :class="$style.almacenamiento">
        <UIcon
          name="i-lucide-hard-drive"
          class="mb-3 size-6 text-primary"
        /><h3 class="font-bold">
          {{ t("Espacio del dispositivo") }}
        </h3><p class="mt-2 text-sm leading-relaxed text-muted">
          {{ t(espacio?.disponible != null ? `${mb(espacio.disponible)} disponibles, según el navegador.` : 'El espacio se comprueba antes de descargar.') }}
        </p><p
          v-if="espacio"
          class="mt-3 text-sm"
        >
          {{ t(espacio.necesario === null ? 'El servidor no informa el tamaño completo.' : `Reserva estimada: ${mb(espacio.necesario)}.`) }}
        </p><p class="mt-4 border-t border-default pt-4 text-xs leading-relaxed text-muted">
          {{ t(persistente === false ? 'El navegador puede liberar archivos. Compruébalos antes de tu visita.' : 'Los archivos se guardan en este navegador. Cambiar de dispositivo requiere otra descarga.') }}
        </p>
      </aside>
    </section>
    <div
      v-if="problema"
      :class="$style.problema"
      role="status"
    >
      <UIcon
        name="i-lucide-circle-alert"
        class="size-5 shrink-0"
      /><div>
        <strong>{{ t("Hay contenido pendiente") }}</strong><p class="mt-1 text-sm">
          {{ t(problema.startsWith('Faltan ') ? 'Algunos archivos aún no están guardados. Prepara el recorrido con conexión y vuelve a comprobarlo.' : problema) }}
        </p><details
          v-if="problema.startsWith('Faltan ')"
          class="mt-2 text-xs"
        >
          <summary class="inline-flex min-h-11 cursor-pointer items-center underline">
            {{ t("Ver archivos pendientes") }}
          </summary><p class="wrap-anywhere leading-relaxed">
            {{ t(problema) }}
          </p>
        </details>
      </div>
    </div>
    <section>
      <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-2xl font-bold">
          {{ t("Tu equipaje de exploración") }}
        </h2><span class="state-label"><UIcon name="i-lucide-layers" />{{ t(descargadas) }} {{ t("/ 4 estaciones guardadas") }}</span>
      </div>
      <ul
        :class="$style.estaciones"
        :aria-label="t('Estado de las estaciones')"
      >
        <li
          v-for="estacion in filas"
          :key="estacion.id"
          :class="$style.estacion"
          :style="{ '--acento': temas[estacion.id]?.color }"
        >
          <div class="flex items-center gap-3">
            <span class="station-symbol"><UIcon
              :name="temas[estacion.id]?.icono"
              class="size-6"
            /></span><div class="min-w-0">
              <p class="brand-kicker mb-1">
                {{ t("Estación 0") }}{{ t(estacion.id) }}
              </p><h3 class="font-bold">
                {{ t(nombreEstacion(estacion.nombre)) }}
              </h3>
            </div>
          </div><p class="my-4 text-sm leading-relaxed text-muted">
            {{ t(temas[estacion.id]?.descripcion) }}
          </p><div class="flex items-center justify-between gap-3 border-t border-default pt-3">
            <span class="state-label"><UIcon :name="estacion.estado === 'Descargada' ? 'i-lucide-circle-check' : estacion.estado === 'Descargando' ? 'i-lucide-download' : 'i-lucide-circle-dashed'" />{{ t(estacion.estado) }}</span><span class="text-xs text-muted">{{ t(estacion.total ? `${estacion.guardados} / ${estacion.total} archivos` : 'Sin comprobar') }}</span>
          </div><p
            v-if="estacion.error"
            class="mt-3 text-sm wrap-anywhere text-error"
          >
            {{ t(estacion.error) }}
          </p>
        </li>
      </ul>
    </section>
    <section :class="$style.consejos">
      <div>
        <UIcon
          name="i-lucide-wifi"
          class="size-5 text-primary"
        /><h3 class="mt-2 font-bold">
          {{ t("Antes de salir") }}
        </h3><p class="mt-1 text-sm text-muted">
          {{ t("Prepara el recorrido con una conexión estable y espera la confirmación.") }}
        </p>
      </div><div>
        <UIcon
          name="i-lucide-scan-line"
          class="size-5 text-primary"
        /><h3 class="mt-2 font-bold">
          {{ t("En cada estación") }}
        </h3><p class="mt-1 text-sm text-muted">
          {{ t("Permite la cámara y apunta a su imagen para reconocer el modelo.") }}
        </p>
      </div><div>
        <UIcon
          name="i-lucide-headphones"
          class="size-5 text-primary"
        /><h3 class="mt-2 font-bold">
          {{ t("Escucha o lee") }}
        </h3><p class="mt-1 text-sm text-muted">
          {{ t("Quibar te acompaña con su voz. El botón Texto abre la transcripción.") }}
        </p>
      </div>
    </section>
    <div :class="$style.continuar">
      <div>
        <h2 class="text-lg font-bold">
          {{ t(listo ? 'Tu próxima parada te espera' : 'Un último paso antes de explorar') }}
        </h2><p class="mt-1 text-sm text-muted">
          {{ t(listo ? 'Abre la estación que te corresponde y comienza.' : 'El acceso se habilita cuando el recorrido queda comprobado.') }}
        </p>
      </div><UButton
        :to="secuencia.siguiente ? `/estacion/${secuencia.siguiente}` : '/'"
        :disabled="!listo || ocupado || !!candidato || !cargado"
        icon="i-lucide-arrow-right"
        class="min-h-12 shrink-0"
      >
        {{ t(secuencia.siguiente ? `Continuar en la estación ${secuencia.siguiente}` : 'Elegir estación') }}
      </UButton>
    </div>
  </div>
</template>

<style module>
.paquete { display: grid; grid-template-columns: 2fr 1fr; border: 1px solid var(--ui-border); border-radius: 1rem; background: var(--ui-bg-elevated); overflow: hidden; }
.resumen { padding: 2rem; }
.simbolo { display: grid; place-items: center; width: 54px; height: 54px; flex-shrink: 0; border-radius: 1rem; color: var(--ui-primary); background: color-mix(in srgb, var(--brand-blue) 15%, var(--ui-bg-elevated)); }
.almacenamiento { padding: 2rem; border-left: 1px solid var(--ui-border); background: color-mix(in srgb, var(--ui-primary) 4%, var(--ui-bg-elevated)); }
.estaciones { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
.estacion { padding: 1.25rem; border: 1px solid var(--ui-border); border-left: 4px solid var(--acento); border-radius: .8rem; background: var(--ui-bg-elevated); }
.problema { display: flex; align-items: flex-start; gap: .75rem; padding: 1rem; border: 1px solid #ff803170; border-radius: .8rem; background: color-mix(in srgb, #ff8031 10%, var(--ui-bg-elevated)); }
.consejos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2rem; padding-block: 1rem; }
.continuar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1.25rem; padding: 1.5rem; border: 1px solid var(--ui-border); border-radius: 1rem; background: var(--ui-bg-elevated); }
@media (max-width: 639px) { .paquete, .estaciones, .consejos { grid-template-columns: 1fr; } .resumen, .almacenamiento { padding: 1.25rem; } .almacenamiento { border-left: 0; border-top: 1px solid var(--ui-border); } .consejos { gap: 1.25rem; } }
</style>
