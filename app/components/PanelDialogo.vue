<script setup lang="ts">
const { t } = useIdioma()
defineProps<{ titulo: string, etiqueta?: string }>()
const abierto = defineModel<boolean>({ required: true })
const dialogo = ref<HTMLDialogElement>()
const tituloId = useId()
function cerrar() {
  abierto.value = false
}
watch([abierto, dialogo], () => {
  if (abierto.value && !dialogo.value?.open) dialogo.value?.showModal()
  else if (!abierto.value && dialogo.value?.open) dialogo.value.close()
}, { flush: 'post' })
onBeforeUnmount(() => dialogo.value?.close())
</script>

<template>
  <Teleport to="body">
    <dialog
      ref="dialogo"
      :class="$style.dialogo"
      :aria-labelledby="tituloId"
      @cancel.prevent="cerrar"
      @close="cerrar"
    >
      <div :class="$style.contenido">
        <header :class="$style.cabecera">
          <div class="min-w-0">
            <p
              v-if="etiqueta"
              class="brand-kicker mb-2"
            >
              {{ t(etiqueta) }}
            </p>
            <h2
              :id="tituloId"
              class="text-xl leading-snug font-bold"
            >
              {{ t(titulo) }}
            </h2>
          </div>
          <button
            type="button"
            class="ar-button shrink-0"
            :aria-label="t('Cerrar ventana')"
            autofocus
            @click="cerrar"
          >
            <UIcon
              name="i-lucide-x"
              class="size-5"
            />
          </button>
        </header>
        <div
          :class="$style.cuerpo"
          tabindex="0"
        >
          <slot />
        </div>
        <footer
          v-if="$slots.acciones"
          :class="$style.acciones"
        >
          <slot name="acciones" />
        </footer>
      </div>
    </dialog>
  </Teleport>
</template>

<style module>
.dialogo { width: min(36rem, calc(100vw - 2rem)); max-width: calc(100vw - 2rem); max-height: calc(100dvh - 2rem); margin: auto; padding: 0; border: 1px solid var(--ui-border); border-radius: 1.25rem; background: var(--ui-bg-elevated); color: var(--ui-text); box-shadow: 0 24px 90px #001f3f55; overflow: hidden; }
.dialogo::backdrop { background: #051c2c99; backdrop-filter: blur(5px); }
.contenido { display: flex; flex-direction: column; max-height: calc(100dvh - 2rem); }
.cabecera { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; padding: 1.25rem; border-bottom: 1px solid var(--ui-border); }
.cuerpo { min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 1.25rem; line-height: 1.7; }
.acciones { padding: 1rem 1.25rem; border-top: 1px solid var(--ui-border); }
@media (max-height: 450px) { .cabecera, .cuerpo, .acciones { padding: .75rem 1rem; } }
</style>
