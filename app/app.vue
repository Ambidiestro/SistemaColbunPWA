<script setup lang="ts">
import { es, en } from '@nuxt/ui/locale'

const { t, idioma } = useIdioma()
useHead({ htmlAttrs: { lang: () => idioma.value === 'en' ? 'en' : 'es-CL' } })
useSeoMeta({ description: () => t('Explora las cuatro estaciones de realidad aumentada del Parque Angostura.') })
const tema = useColorMode()
const route = useRoute()
const enlaces = [
  { ruta: '/', texto: 'Explorar', icono: 'i-lucide-compass' },
  { ruta: '/descargas', texto: 'Descargas', icono: 'i-lucide-download' },
  { ruta: '/pasaporte', texto: 'Mi pasaporte', icono: 'i-lucide-book-open' }
]
useHead({ meta: [{ name: 'theme-color', content: () => tema.value === 'dark' ? '#0c1922' : '#f7f8f4' }] })
</script>

<template>
  <UApp :locale="idioma === 'en' ? en : es">
    <div :class="$style.aplicacion">
      <a
        href="#contenido"
        class="sr-only focus:not-sr-only focus:block focus:p-3"
      >{{ t("Saltar al contenido") }}</a>
      <header :class="$style.cabecera">
        <div :class="$style.barra">
          <NuxtLink
            to="/"
            :class="$style.marca"
            :aria-label="t('Angostura AR, inicio')"
          >
            <img
              src="/brand/colbun.png"
              :alt="t('Colbún')"
              width="630"
              height="210"
              :class="$style.logo"
            >
            <span :class="$style.nombre"><strong>{{ t("Angostura") }} <span>{{ t("AR") }}</span></strong><small>{{ t("Parque Angostura") }}</small></span>
          </NuxtLink>
          <nav
            :class="$style.navegacion"
            :aria-label="t('Navegación principal')"
          >
            <NuxtLink
              v-for="enlace in enlaces"
              :key="enlace.ruta"
              :to="enlace.ruta"
              :class="[$style.enlace, route.path === enlace.ruta && $style.actual]"
            >
              <UIcon
                :name="enlace.icono"
                class="size-5"
              /><span>{{ t(enlace.texto) }}</span>
            </NuxtLink>
          </nav>
          <CambioIdioma /><CambioTema />
        </div>
      </header>
      <main
        id="contenido"
        tabindex="-1"
        class="min-h-[70dvh]"
      >
        <NuxtPage />
      </main>
      <footer :class="$style.pie">
        <div>
          <strong>{{ t("Parque Angostura") }}</strong><p class="mt-1 text-sm text-muted">
            {{ t("Cuatro estaciones. Un mundo por descubrir.") }}
          </p>
        </div>
        <div class="flex flex-wrap gap-5 text-sm">
          <NuxtLink
            to="/privacidad"
            class="inline-flex min-h-11 items-center underline"
          >{{ t("Privacidad") }}</NuxtLink><NuxtLink
            to="/admin/login"
            class="inline-flex min-h-11 items-center underline"
          >{{ t("Administración") }}</NuxtLink>
        </div>
        <PwaActions />
      </footer>
    </div>
  </UApp>
</template>

<style module>
.aplicacion { min-height: 100dvh; }
.cabecera { border-bottom: 1px solid var(--ui-border); background: var(--ui-bg-elevated); }
.barra { width: min(1180px, calc(100% - 3rem)); min-height: 84px; margin: auto; display: flex; align-items: center; gap: 1.25rem; }
.marca { display: flex; align-items: center; gap: .8rem; min-width: 0; margin-right: auto; }
.logo { width: 104px; height: auto; padding: 8px; background: white; border-radius: .5rem; }
.nombre { display: flex; flex-direction: column; gap: .15rem; border-left: 1px solid var(--ui-border); padding-left: .8rem; white-space: nowrap; }
.nombre strong { font-size: 1.1rem; letter-spacing: -.025em; }
.nombre strong span { color: var(--ui-primary); }
.nombre small { font-size: .7rem; color: var(--ui-text-muted); }
.navegacion { display: flex; align-items: center; gap: .25rem; }
.enlace { display: inline-flex; align-items: center; justify-content: center; gap: .5rem; min-height: 44px; padding: .5rem 1rem; border-radius: .7rem; font-size: .875rem; font-weight: 600; }
.actual { color: var(--ui-primary); background: color-mix(in srgb, var(--ui-primary) 10%, transparent); }
.pie { width: min(1180px, calc(100% - 3rem)); margin: auto; padding: 1.5rem 0; border-top: 1px solid var(--ui-border); display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; }
@media (max-width: 760px) {
 .aplicacion { padding-bottom: calc(76px + env(safe-area-inset-bottom)); }
 .barra { width: calc(100% - 2rem); min-height: 72px; gap: .5rem; }
 .logo { width: 86px; padding: 6px; }
 .marca { gap: .6rem; }
 .nombre { padding-left: .6rem; }
 .nombre strong { font-size: 1rem; }
 .navegacion { position: fixed; z-index: 30; bottom: 0; left: 0; right: 0; display: grid; grid-template-columns: repeat(3, 1fr); padding: .4rem .75rem calc(.4rem + env(safe-area-inset-bottom)); background: var(--ui-bg-elevated); border-top: 1px solid var(--ui-border); box-shadow: 0 -4px 24px #001e3310; }
 .enlace { flex-direction: column; gap: .25rem; padding: .5rem .25rem; font-size: .7rem; }
 .pie { width: calc(100% - 2rem); }
}
@media (max-width: 390px) {
 .barra { width: calc(100% - 1rem); gap: .25rem; }
 .logo { width: 65px; padding: 4px; }
 .marca { gap: .35rem; }
 .nombre { padding-left: .35rem; }
 .nombre strong { font-size: .85rem; }
 .nombre small { font-size: .6rem; }
}
</style>
