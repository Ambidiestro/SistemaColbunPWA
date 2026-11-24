<script setup lang="ts">
import { identidadEstaciones as temas, nombreEstacion } from '~~/shared/identidad'

const { t } = useIdioma()

const { estaciones, cargar } = useCatalogo()
const { secuencia, cargado, puedeAcceder, error, estacionesVisitadas } = usePasaporte()
onMounted(cargar)
useSeoMeta({ title: () => t('Explora Angostura | Angostura AR') })
const completada = (id: number) => secuencia.value.completadas.some(estacion => estacion === id)
</script>

<template>
  <div class="expedition-page space-y-8 sm:space-y-12">
    <section :class="$style.portada">
      <div :class="$style.introduccion">
        <p class="brand-kicker">
          {{ t("Parque Angostura · Recorrido interactivo") }}
        </p>
        <h1 :class="$style.titulo">
          {{ t("Mira de cerca.") }}<br><span>{{ t("Descubre Angostura.") }}</span>
        </h1>
        <p class="max-w-md text-base leading-relaxed text-muted">
          {{ t("El agua, la vida y los peces del Biobío, desde otra perspectiva. Quibar te acompaña en un recorrido de cuatro estaciones en realidad aumentada.") }}
        </p>
        <div class="flex flex-wrap gap-3">
          <UButton
            :to="cargado ? `/estacion/${secuencia.siguiente || 1}` : '/descargas'"
            size="lg"
            icon="i-lucide-arrow-up-right"
            class="min-h-12 font-semibold"
          >
            {{ t(secuencia.libre ? 'Volver a explorar' : 'Comenzar a explorar') }}
          </UButton>
          <UButton
            to="/descargas"
            size="lg"
            color="neutral"
            variant="outline"
            icon="i-lucide-download"
            class="min-h-12"
          >
            {{ t("Preparar sin conexión") }}
          </UButton>
        </div>
        <p class="flex items-center gap-2 text-xs text-muted">
          <UIcon
            name="i-lucide-smartphone"
            class="size-4"
          />{{ t("Sin registro. Tu progreso se queda en este dispositivo.") }}
        </p>
      </div>
      <figure :class="$style.paisaje">
        <PaisajeAngostura /><figcaption><span>01 — 04</span> {{ t("Sigue el agua. Encuentra tu próxima historia.") }}</figcaption>
      </figure>
    </section>
    <section
      :class="$style.ruta"
      :aria-label="t('Tu avance en el recorrido')"
    >
      <div>
        <p class="brand-kicker mb-1">
          {{ t("Tu recorrido") }}
        </p><h2 class="text-lg font-bold">
          {{ t(secuencia.libre ? '¡Las cuatro insignias son tuyas!' : 'Cada estación, un descubrimiento') }}
        </h2>
      </div>
      <div
        :class="$style.pasos"
        :aria-label="t('Estaciones completadas')"
      >
        <span
          v-for="id in 4"
          :key="id"
          :class="[$style.paso, completada(id) && $style.completo, secuencia.siguiente === id && $style.siguiente]"
          :aria-label="t(`Estación ${id}: ${completada(id) ? 'completada' : 'pendiente'}`)"
        ><UIcon
          v-if="completada(id)"
          name="i-lucide-check"
        /> <template v-else>{{ t(id) }}</template></span>
      </div>
      <NuxtLink
        to="/pasaporte"
        class="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary"
      >{{ t(secuencia.completadas.length) }}{{ t("/4 insignias") }} <UIcon name="i-lucide-arrow-right" /></NuxtLink>
    </section>
    <section>
      <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="brand-kicker mb-2">
            {{ t("Elige tu siguiente descubrimiento") }}
          </p><h2 class="text-2xl font-bold tracking-tight sm:text-3xl">
            {{ t("Explora las cuatro estaciones") }}
          </h2>
        </div>
        <p class="max-w-xs text-sm leading-relaxed text-muted">
          {{ t("Escanea, explora y responde el desafío para abrir la siguiente estación.") }}
        </p>
      </div>
      <UAlert
        v-if="error"
        class="mb-4"
        color="warning"
        :description="t(error)"
      />
      <div :class="$style.estaciones">
        <article
          v-for="estacion in estaciones"
          :key="estacion.id"
          :class="$style.tarjeta"
          :style="{ '--acento': temas[estacion.id]?.color }"
        >
          <div :class="$style.ilustracion">
            <UIcon :name="temas[estacion.id]?.icono" /><span>0{{ t(estacion.id) }}</span>
          </div>
          <div :class="$style.detalle">
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p class="brand-kicker">
                {{ t("Estación 0") }}{{ t(estacion.id) }}
              </p><span class="state-label"><UIcon :name="completada(estacion.id) ? 'i-lucide-circle-check' : puedeAcceder(estacion.id) ? 'i-lucide-circle-dot' : 'i-lucide-lock-keyhole'" />{{ t(completada(estacion.id) ? 'Completada' : estacionesVisitadas.includes(estacion.id) ? 'Desafío pendiente' : puedeAcceder(estacion.id) ? 'Tu siguiente parada' : 'Por descubrir') }}</span>
            </div>
            <h3 class="text-xl leading-tight font-bold">
              {{ t(nombreEstacion(estacion.nombre)) }}
            </h3>
            <p class="mt-3 text-sm leading-relaxed text-muted">
              {{ t(temas[estacion.id]?.descripcion) }}
            </p>
            <div class="mt-5 flex items-center justify-between gap-3 border-t border-default pt-4">
              <span class="text-xs text-muted">{{ t("Modelo 3D · Guía de Quibar") }}</span>
              <UButton
                :to="puedeAcceder(estacion.id) ? `/estacion/${estacion.id}` : undefined"
                :disabled="!puedeAcceder(estacion.id)"
                :icon="puedeAcceder(estacion.id) ? 'i-lucide-arrow-up-right' : 'i-lucide-lock-keyhole'"
                :variant="puedeAcceder(estacion.id) ? 'solid' : 'soft'"
                class="min-h-11 shrink-0"
              >
                {{ t(puedeAcceder(estacion.id) ? 'Explorar' : completada(estacion.id) ? 'Completada' : 'Bloqueada') }}
              </UButton>
            </div>
          </div>
        </article>
      </div>
    </section>
    <section :class="$style.guia">
      <div>
        <p class="brand-kicker mb-2">
          {{ t("Tu primera visita") }}
        </p><h2 class="text-2xl font-bold">
          {{ t("Así empieza la aventura") }}
        </h2><p class="mt-2 text-sm text-muted">
          {{ t("Solo necesitas tu teléfono y curiosidad.") }}
        </p>
      </div>
      <ol class="grid gap-5 sm:grid-cols-3">
        <li>
          <UIcon
            name="i-lucide-download"
            class="mb-2 size-6 text-primary"
          /><strong class="block text-sm">{{ t("01. Prepara") }}</strong><p class="mt-1 text-sm text-muted">
            {{ t("Guarda el recorrido con conexión antes de salir.") }}
          </p>
        </li>
        <li>
          <UIcon
            name="i-lucide-scan-line"
            class="mb-2 size-6 text-primary"
          /><strong class="block text-sm">{{ t("02. Explora") }}</strong><p class="mt-1 text-sm text-muted">
            {{ t("Apunta a la imagen de la estación y escucha a Quibar.") }}
          </p>
        </li>
        <li>
          <UIcon
            name="i-lucide-award"
            class="mb-2 size-6 text-primary"
          /><strong class="block text-sm">{{ t("03. Colecciona") }}</strong><p class="mt-1 text-sm text-muted">
            {{ t("Resuelve el desafío y consigue tu insignia.") }}
          </p>
        </li>
      </ol>
    </section>
    <NuxtLink
      to="/datos"
      class="flex min-h-12 flex-wrap items-center justify-between gap-2 text-sm text-primary"
    ><span>{{ t("Tu visita también nos enseña. Participa en la encuesta opcional.") }}</span><UIcon
      name="i-lucide-arrow-right"
      class="size-5"
    /></NuxtLink>
  </div>
</template>

<style module>
.portada { display: grid; grid-template-columns: 1.05fr 1fr; align-items: center; gap: 2rem; padding: clamp(1.25rem, 3vw, 2.5rem); border-radius: 1.5rem; background: linear-gradient(130deg, color-mix(in srgb, var(--brand-blue) 13%, var(--ui-bg-elevated)), var(--ui-bg-elevated) 65%); border: 1px solid color-mix(in srgb, var(--brand-blue) 35%, var(--ui-border)); border-top: 5px solid var(--brand-blue); }
.introduccion { display: grid; gap: 1.35rem; }
.titulo { font-size: clamp(2rem, 4.2vw, 3.5rem); line-height: 1.07; font-weight: 750; letter-spacing: -.045em; text-wrap: balance; }
.titulo span { color: var(--ui-primary); }
.paisaje { position: relative; padding: .7rem; border: 1px solid var(--ui-border); border-radius: 1.25rem; background: var(--ui-bg-elevated); }
.paisaje svg { width: 100%; height: auto; border-radius: .75rem; }
.paisaje figcaption { display: flex; gap: .75rem; padding: .85rem .2rem .2rem; font-size: .7rem; color: var(--ui-text-muted); }
.paisaje figcaption span { font-weight: 700; color: var(--ui-primary); }
.ruta { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; padding: 1.25rem 1.5rem; border: 1px solid var(--ui-border); border-left: 4px solid var(--brand-green); border-radius: 1rem; background: color-mix(in srgb, var(--brand-green) 8%, var(--ui-bg-elevated)); }
.pasos { display: flex; gap: 1rem; }
.paso { display: grid; place-items: center; position: relative; width: 34px; height: 34px; border: 1px solid var(--ui-border); border-radius: 50%; background: var(--ui-bg-elevated); font-size: .8rem; font-weight: 700; }
.paso:not(:last-child)::after { content: ''; width: 1rem; height: 1px; background: var(--ui-border); position: absolute; left: 100%; }
.completo { background: var(--ui-primary); color: var(--ui-bg); }
.siguiente { outline: 2px solid var(--ui-primary); outline-offset: 3px; }
.estaciones { display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; }
.tarjeta { display: flex; overflow: hidden; border: 1px solid var(--ui-border); border-top: 4px solid var(--acento); border-radius: 1rem; background: var(--ui-bg-elevated); box-shadow: 0 4px 14px #073e5405; }
.ilustracion { position: relative; display: flex; flex-direction: column; justify-content: space-between; align-items: center; width: 100px; flex-shrink: 0; padding: 1.5rem .75rem; background: color-mix(in srgb, var(--acento) 25%, var(--ui-bg-elevated)); }
.ilustracion > span:first-child { width: 3rem; height: 3rem; color: var(--ui-text); }
.ilustracion > span:last-child { font-size: 2.5rem; font-weight: 750; color: color-mix(in srgb, var(--acento) 60%, var(--ui-text)); opacity: .65; }
.detalle { display: flex; flex-direction: column; padding: 1.5rem; min-width: 0; flex: 1; }
.detalle > div:last-child { margin-top: auto; }
.detalle > p { margin-bottom: 1.25rem; }
.guia { display: grid; grid-template-columns: 1fr 2fr; gap: 2rem; padding: 1.75rem; background: var(--ui-bg-elevated); border-radius: 1rem; border: 1px solid var(--ui-border); }
@media (max-width: 900px) { .portada { gap: 1.5rem; } .ilustracion { width: 68px; } .detalle { padding: 1rem; } .guia { grid-template-columns: 1fr; } }
@media (max-width: 639px) { .portada, .estaciones { grid-template-columns: 1fr; } .paisaje { margin-top: .25rem; transform: none; } .paisaje svg { max-height: 200px; object-fit: cover; } .ruta { padding: 1.25rem 1rem; } .ruta > div:first-child { width: 100%; } .guia { padding: 1.25rem; } }
</style>
