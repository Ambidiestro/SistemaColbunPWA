<script setup lang="ts">
const { t } = useIdioma()
const { $pwa } = useNuxtApp()
const ayuda = ref(false)
const instalada = ref(false)
const instalando = ref(false)
let pantalla: MediaQueryList | undefined
function comprobar() {
  instalada.value = !!pantalla?.matches || !!(navigator as Navigator & { standalone?: boolean }).standalone
}
function confirmarInstalacion() {
  instalada.value = true
}
async function instalar() {
  if (!$pwa?.showInstallPrompt) {
    ayuda.value = true
    return
  }
  instalando.value = true
  try {
    await $pwa.install()
  } catch {
    ayuda.value = true
  } finally {
    instalando.value = false
  }
}
onMounted(() => {
  pantalla = matchMedia('(display-mode: standalone)')
  comprobar()
  pantalla.addEventListener('change', comprobar)
  window.addEventListener('appinstalled', confirmarInstalacion)
})
onBeforeUnmount(() => {
  pantalla?.removeEventListener('change', comprobar)
  window.removeEventListener('appinstalled', confirmarInstalacion)
})
</script>

<template>
  <section
    class="brand-surface flex flex-wrap items-center justify-between gap-4 border-l-4 border-l-primary p-5"
    :aria-label="t('Instalar Angostura AR')"
  >
    <div class="max-w-xl">
      <p class="brand-kicker mb-1">
        {{ t('Acceso desde tu teléfono') }}
      </p>
      <h2 class="text-xl font-bold">
        {{ t(instalada ? 'Aplicación instalada' : 'Instala Angostura AR') }}
      </h2>
      <p class="mt-2 text-sm leading-relaxed text-muted">
        {{ t('Instalar es opcional. Para usarla sin señal, prepara también el recorrido de abajo.') }}
      </p>
    </div>
    <div class="flex flex-wrap gap-2">
      <UButton
        v-if="!instalada"
        icon="i-lucide-smartphone"
        class="min-h-12"
        :loading="instalando"
        @click="instalar"
      >
        {{ t($pwa?.showInstallPrompt ? 'Instalar aplicación' : 'Cómo instalar') }}
      </UButton>
      <UButton
        v-if="$pwa?.needRefresh"
        icon="i-lucide-refresh-cw"
        class="min-h-12"
        color="neutral"
        @click="$pwa.updateServiceWorker(true)"
      >
        {{ t('Actualizar aplicación') }}
      </UButton>
    </div>
    <PanelDialogo
      v-model="ayuda"
      :titulo="t('Instala Angostura AR')"
    >
      <div class="space-y-5">
        <div>
          <h3 class="font-bold">
            {{ t('En Android') }}
          </h3><p class="mt-2 text-sm">
            {{ t('Abre el menú del navegador y busca Instalar aplicación o Añadir a la pantalla de inicio. La opción depende del navegador.') }}
          </p>
        </div>
        <div>
          <h3 class="font-bold">
            {{ t('En iPhone') }}
          </h3><p class="mt-2 text-sm">
            {{ t('Abre esta página en Safari, toca Compartir y elige Añadir a la pantalla de inicio. Si aparece Abrir como app web, actívalo.') }}
          </p>
        </div>
        <p class="text-sm text-muted">
          {{ t('Si no aparece la opción, puedes hacer el recorrido desde el navegador. Instalar no descarga los modelos: vuelve aquí y prepara el recorrido.') }}
        </p>
      </div>
    </PanelDialogo>
  </section>
</template>
