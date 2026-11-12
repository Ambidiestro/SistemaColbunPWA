<script setup lang="ts">
const props = defineProps<{ completado: boolean, puedeResponder: boolean, estacion: number }>()
const emit = defineEmits<{ salir: [], desafio: [] }>()
const dialogo = ref<HTMLDialogElement>()
const tituloId = useId()
const textoId = useId()

function solicitar() {
  if (props.completado) emit('salir')
  else if (!dialogo.value?.open) dialogo.value?.showModal()
}
function cerrar() {
  dialogo.value?.close()
}
function responder() {
  if (!props.puedeResponder) return
  cerrar()
  emit('desafio')
}
function salir() {
  cerrar()
  emit('salir')
}
defineExpose({ solicitar })
onBeforeUnmount(cerrar)
</script>

<template>
  <dialog
    ref="dialogo"
    :class="$style.dialogo"
    :aria-labelledby="tituloId"
    :aria-describedby="textoId"
  >
    <div class="space-y-4 p-5">
      <h2
        :id="tituloId"
        class="text-xl font-bold"
      >
        Te queda el desafío
      </h2>
      <p
        :id="textoId"
        class="text-sm leading-relaxed text-slate-200"
      >
        Aún no completas el desafío de esta estación. Al responder correctamente obtendrás su insignia{{ estacion < 4 ? ' y habilitarás la siguiente estación' : ' y completarás el recorrido' }}. Tu progreso guardado se conserva aunque salgas.
      </p>
      <p
        v-if="!puedeResponder"
        class="text-sm text-amber-200"
      >
        Primero escanea el target para habilitar el desafío.
      </p>
      <UButton
        :disabled="!puedeResponder"
        class="min-h-11 w-full justify-center"
        @click="responder"
      >
        Responder desafío
      </UButton>
      <UButton
        color="neutral"
        variant="outline"
        class="min-h-11 w-full justify-center"
        @click="cerrar"
      >
        Seguir explorando
      </UButton>
      <UButton
        color="neutral"
        variant="soft"
        class="min-h-11 w-full justify-center"
        @click="salir"
      >
        Salir de todos modos
      </UButton>
    </div>
  </dialog>
</template>

<style module>
.dialogo { width: min(26rem, calc(100vw - 2rem)); max-width: calc(100vw - 2rem); max-height: 90dvh; margin: auto; padding: 0; overflow-y: auto; border: 1px solid #475569; border-radius: 1.25rem; background: #0f172a; color: #fff; }
.dialogo::backdrop { background: #020617b3; }
</style>
