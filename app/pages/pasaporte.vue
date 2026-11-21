<script setup lang="ts">
import { desafios } from '~~/shared/desafios'
import { identidadEstaciones as temas, nombreEstacion } from '~~/shared/identidad'

const { t } = useIdioma()

const { estaciones, cargar: cargarCatalogo } = useCatalogo()
onMounted(cargarCatalogo)
const { estacionesVisitadas, respuestasTrivias, secuencia, cargado, error, reiniciarPasaporte, cargar, puedeAcceder } = usePasaporte()
const aviso = useState('progreso-aviso', () => '')
const confirmarReinicio = ref(false)
const reiniciando = ref(false)
const porcentaje = computed(() => secuencia.value.completadas.length * 25)
async function reiniciar() {
  reiniciando.value = true
  await reiniciarPasaporte()
  reiniciando.value = false
  confirmarReinicio.value = false
}
useSeoMeta({ title: () => t('Mi pasaporte de exploración | Angostura AR') })
const completada = (id: number) => secuencia.value.completadas.some(estacion => estacion === id)
</script>

<template>
  <div class="expedition-page space-y-8">
    <header class="space-y-3">
      <p class="brand-kicker">
        {{ t("Tu colección de descubrimientos") }}
      </p><h1 class="expedition-title">
        {{ t("Un recorrido que deja huella.") }}
      </h1><p class="max-w-2xl leading-relaxed text-muted">
        {{ t("Este es tu pasaporte de Angostura. Explora cada estación y responde su desafío para reunir las cuatro insignias.") }}
      </p>
    </header>
    <UAlert
      v-if="aviso"
      color="warning"
      :title="t('Sigue el orden del recorrido')"
      :description="t(aviso)"
    />
    <UAlert
      v-if="error"
      color="warning"
      :description="t(error)"
    />
    <section
      :class="$style.pasaporte"
      :aria-label="t('Resumen de tu pasaporte')"
    >
      <div :class="$style.portada">
        <UIcon
          name="i-lucide-compass"
          :class="$style.rosa"
        /><p>{{ t("ANGOSTURA") }}</p><h2>{{ t("Pasaporte") }}<br>{{ t("de exploración") }}</h2><div :class="$style.numero">
          <span>{{ t(secuencia.completadas.length) }}</span> {{ t("/ 4 insignias") }}
        </div><span :class="$style.local"><UIcon name="i-lucide-smartphone" /> {{ t("Guardado en este dispositivo") }}</span>
      </div>
      <div :class="$style.resumen">
        <p class="brand-kicker">
          {{ t(secuencia.libre ? 'La aventura continúa' : 'Paso a paso, a tu ritmo') }}
        </p>
        <h2 class="mt-2 text-2xl font-bold">
          {{ t(secuencia.libre ? '¡Completaste el recorrido!' : secuencia.completadas.length ? 'Tu colección está creciendo' : 'Tu primera insignia te espera') }}
        </h2>
        <p class="mt-3 text-sm leading-relaxed text-muted">
          {{ t(secuencia.libre ? 'Ahora puedes volver a las cuatro estaciones en el orden que prefieras.' : 'Ver el modelo registra tu visita. Acertar el desafío añade la insignia y habilita la siguiente estación.') }}
        </p>
        <div class="mt-6 flex justify-between text-sm">
          <strong>{{ t("Recorrido completado") }}</strong><span>{{ t(porcentaje) }} %</span>
        </div>
        <UProgress
          :model-value="porcentaje"
          class="mt-3"
          :aria-label="t('Recorrido completado')"
        />
        <div :class="$style.datos">
          <div><strong>{{ t(estacionesVisitadas.length) }}</strong><span>{{ t("estaciones visitadas") }}</span></div><div><strong>{{ t(secuencia.completadas.length) }}</strong><span>{{ t("insignias obtenidas") }}</span></div><div><strong>{{ t(4 - secuencia.completadas.length) }}</strong><span>{{ t("desafíos pendientes") }}</span></div>
        </div>
        <UButton
          v-if="cargado"
          :to="secuencia.siguiente ? `/estacion/${secuencia.siguiente}` : '/'"
          icon="i-lucide-arrow-right"
          class="min-h-12"
        >
          {{ t(secuencia.siguiente ? `Continuar en la estación ${secuencia.siguiente}` : 'Volver a explorar') }}
        </UButton>
        <UButton
          v-else
          color="neutral"
          variant="outline"
          class="min-h-11"
          @click="cargar"
        >
          {{ t("Volver a cargar progreso") }}
        </UButton>
      </div>
    </section>
    <section>
      <div class="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p class="brand-kicker mb-2">
            {{ t("Tu colección") }}
          </p><h2 class="text-2xl font-bold">
            {{ t("Cuatro historias, cuatro insignias") }}
          </h2>
        </div><span class="state-label"><UIcon name="i-lucide-award" />{{ t(secuencia.completadas.length) }} {{ t("de 4 obtenidas") }}</span>
      </div>
      <ol :class="$style.coleccion">
        <li
          v-for="estacion in estaciones"
          :key="estacion.id"
          :class="[$style.insignia, completada(estacion.id) && $style.obtenida]"
          :style="{ '--acento': temas[estacion.id]?.color }"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-muted">{{ t("ESTACIÓN 0") }}{{ t(estacion.id) }}</span><UIcon
              :name="completada(estacion.id) ? 'i-lucide-circle-check' : 'i-lucide-circle-dashed'"
              class="size-5 text-primary"
            />
          </div>
          <div :class="$style.sello">
            <UIcon :name="temas[estacion.id]?.icono" /><span>{{ t(completada(estacion.id) ? 'CONSEGUIDA' : 'POR DESCUBRIR') }}</span>
          </div>
          <h3 class="text-lg leading-tight font-bold">
            {{ t(desafios[estacion.id]?.insignia) }}
          </h3>
          <p class="mt-2 text-sm text-muted">
            {{ t(nombreEstacion(estacion.nombre)) }}
          </p>
          <p :class="$style.estado">
            {{ t(completada(estacion.id) ? secuencia.libre ? 'Desafío superado. Puedes volver a explorar.' : 'Insignia guardada. Podrás volver al completar las cuatro.' : respuestasTrivias[estacion.id] ? 'Puedes volver a intentar el desafío.' : estacionesVisitadas.includes(estacion.id) ? 'Ya exploraste el modelo. Te queda el desafío.' : puedeAcceder(estacion.id) ? 'Tu siguiente descubrimiento empieza aquí.' : `Completa el desafío de la estación ${estacion.id - 1}.`) }}
          </p>
          <UButton
            :to="puedeAcceder(estacion.id) ? `/estacion/${estacion.id}` : undefined"
            :disabled="!puedeAcceder(estacion.id)"
            :variant="puedeAcceder(estacion.id) ? 'outline' : 'soft'"
            :icon="puedeAcceder(estacion.id) ? 'i-lucide-arrow-up-right' : completada(estacion.id) ? 'i-lucide-check' : 'i-lucide-lock-keyhole'"
            class="min-h-11 w-full justify-center"
          >
            {{ t(completada(estacion.id) && secuencia.libre ? 'Volver a explorar' : puedeAcceder(estacion.id) ? 'Ir a la estación' : completada(estacion.id) ? 'Insignia obtenida' : 'Aún bloqueada') }}
          </UButton>
        </li>
      </ol>
    </section>
    <aside :class="$style.nota">
      <UIcon
        name="i-lucide-book-open"
        class="size-6 shrink-0 text-primary"
      /><div>
        <h2 class="font-bold">
          {{ t("Tu pasaporte viaja contigo") }}
        </h2><p class="mt-1 text-sm leading-relaxed text-muted">
          {{ t("No necesitas una cuenta. Las visitas, respuestas e insignias se conservan en este navegador, también sin conexión. Si borras los datos del sitio o cambias de dispositivo, no se trasladan automáticamente.") }}
        </p>
      </div>
    </aside>
    <div class="flex flex-wrap items-center justify-between gap-3 border-t border-default pt-5">
      <p class="text-sm text-muted">
        {{ t("¿Quieres hacer el recorrido desde el principio?") }}
      </p><UButton
        color="neutral"
        variant="ghost"
        icon="i-lucide-rotate-ccw"
        class="min-h-11"
        @click="confirmarReinicio = true"
      >
        {{ t("Reiniciar pasaporte") }}
      </UButton>
    </div>
    <PanelDialogo
      v-model="confirmarReinicio"
      :titulo="t('¿Comenzar un nuevo recorrido?')"
      :etiqueta="t('Tu progreso local')"
    >
      <p>{{ t("Se eliminarán de este pasaporte las visitas, respuestas e insignias guardadas. Los modelos descargados seguirán disponibles.") }}</p><template #acciones>
        <div class="flex flex-wrap justify-end gap-3">
          <UButton
            color="neutral"
            variant="outline"
            :disabled="reiniciando"
            @click="confirmarReinicio = false"
          >
            {{ t("Conservar pasaporte") }}
          </UButton><UButton
            color="error"
            :loading="reiniciando"
            @click="reiniciar"
          >
            {{ t("Sí, reiniciar") }}
          </UButton>
        </div>
      </template>
    </PanelDialogo>
  </div>
</template>

<style module>
.pasaporte { display: grid; grid-template-columns: .85fr 1.4fr; border: 1px solid var(--ui-border); border-radius: 1.25rem; overflow: hidden; background: var(--ui-bg-elevated); box-shadow: 0 10px 35px #00243608; }
.portada { position: relative; display: flex; flex-direction: column; align-items: flex-start; padding: 2rem; background: #073e54; color: white; border-right: 6px double #ffffff30; }
.portada > p { margin: 1rem 0 .65rem; font-size: .7rem; letter-spacing: .2em; color: #83d7ef; }
.portada h2 { font-size: 2rem; line-height: 1.1; font-weight: 700; letter-spacing: -.03em; }
.rosa { width: 48px; height: 48px; color: #8bbb2f; }
.numero { margin-top: auto; padding-top: 1.5rem; font-size: .875rem; color: #c4e2ee; }
.numero span { font-size: 3rem; line-height: 1; font-weight: 700; color: white; }
.local { display: flex; align-items: center; gap: .4rem; margin-top: 1.25rem; font-size: .7rem; color: #c4e2ee; }
.resumen { padding: 2rem; }
.datos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin-block: 1.5rem; }
.datos > div { display: flex; flex-direction: column; gap: .2rem; }
.datos strong { font-size: 1.6rem; font-weight: 700; color: var(--ui-primary); }
.datos span { font-size: .75rem; color: var(--ui-text-muted); }
.coleccion { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; }
.insignia { display: flex; flex-direction: column; align-items: stretch; padding: 1.25rem; border: 1px solid var(--ui-border); border-radius: 1rem; background: var(--ui-bg-elevated); }
.sello { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .4rem; align-self: center; width: 126px; height: 126px; margin: 1.5rem 0; border: 2px dashed var(--ui-border); outline: 1px solid var(--ui-border); outline-offset: 5px; border-radius: 50%; color: var(--ui-text-muted); background: var(--ui-bg-muted); }
.sello > span:first-child { width: 42px; height: 42px; }
.sello > span:last-child { font-size: .55rem; font-weight: 700; letter-spacing: .1em; }
.obtenida { border-top: 3px solid var(--acento); }
.obtenida .sello { border: 2px solid var(--acento); outline-color: var(--acento); background: color-mix(in srgb, var(--acento) 18%, var(--ui-bg-elevated)); color: var(--ui-text); transform: rotate(-6deg); }
.estado { flex: 1; margin-block: 1.25rem; font-size: .75rem; line-height: 1.6; color: var(--ui-text-muted); }
.nota { display: flex; gap: 1rem; padding: 1.5rem; border-left: 3px solid var(--brand-blue); background: var(--ui-bg-elevated); }
@media (max-width: 1000px) { .coleccion { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 639px) { .pasaporte { grid-template-columns: 1fr; } .portada { padding: 1.5rem; border-right: 0; border-bottom: 6px double #ffffff30; } .portada h2 { font-size: 1.6rem; } .rosa { position: absolute; right: 1.5rem; top: 1.5rem; width: 65px; height: 65px; opacity: .5; } .numero { padding-top: 1rem; } .resumen { padding: 1.25rem; } .coleccion { gap: .75rem; } .insignia { padding: 1rem; } .sello { width: 96px; height: 96px; } .insignia h3 { font-size: 1rem; } }
@media (max-width: 359px) { .coleccion { grid-template-columns: 1fr; } }
</style>
