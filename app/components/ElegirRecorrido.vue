<script setup lang="ts">
const abierto = defineModel<boolean>({ required: true })
const props = defineProps<{ estacion: number }>()
const { t } = useIdioma()
const { puedeAcceder, secuencia } = usePasaporte()
const destino = computed(() => puedeAcceder(props.estacion) ? props.estacion : secuencia.value.siguiente || 1)
</script>

<template>
  <PanelDialogo
    v-model="abierto"
    :titulo="t('¿Cómo quieres explorar?')"
    :etiqueta="t('Tu recorrido, a tu ritmo')"
  >
    <div class="grid gap-4 sm:grid-cols-2">
      <NuxtLink
        :to="`/estacion/${destino}`"
        class="flex flex-col gap-3 rounded-2xl border border-default p-5 hover:border-primary"
        @click="abierto = false"
      >
        <UIcon
          name="i-lucide-route"
          class="size-8 text-primary"
        />
        <strong class="text-lg">{{ t('Modo guiado') }}</strong>
        <p class="text-sm text-muted">{{ t('Sigue el orden, responde los desafíos y completa tu pasaporte.') }}</p>
        <span class="mt-auto text-sm font-bold text-primary">{{ t('Estación') }} {{ destino }} →</span>
      </NuxtLink>
      <NuxtLink
        to="/explorar"
        class="flex flex-col gap-3 rounded-2xl border border-primary/40 bg-primary/5 p-5 hover:border-primary"
        @click="abierto = false"
      >
        <UIcon
          name="i-lucide-scan-line"
          class="size-8 text-primary"
        />
        <strong class="text-lg">{{ t('Modo libre') }}</strong>
        <p class="text-sm text-muted">{{ t('Una sola cámara: escanea cualquier estación y cambia de QR sin salir. Sin desafíos obligatorios.') }}</p>
        <span class="mt-auto text-sm font-bold text-primary">{{ t('Explorar sin orden') }} →</span>
      </NuxtLink>
    </div>
    <p class="mt-4 text-sm text-muted">
      {{ t('El modo libre no modifica tu pasaporte. Puedes volver al modo guiado cuando quieras.') }}
    </p>
  </PanelDialogo>
</template>
