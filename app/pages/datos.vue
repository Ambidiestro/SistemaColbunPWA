<script setup lang="ts">
import { rangosEdad, sexos, comunas, demografiaVacia, validarDemografia } from '~~/shared/demografia'
import type { Demografia } from '~~/shared/demografia'
import { avisoPrivacidad } from '~~/shared/privacidad'

const { t } = useIdioma()

const formulario = ref<Demografia>(demografiaVacia())
const acepta = ref(false)
const conectado = ref(true)
const enviando = ref(false)
const enviado = ref(false)
const incierto = ref(false)
const mensaje = ref('')
const clave = 'angostura-demografia-borrador-v1'
const señal = new AbortController()
useSeoMeta({ title: () => t('Participación opcional | Angostura AR') })
onMounted(() => {
  const actualizar = () => {
    conectado.value = navigator.onLine
  }
  actualizar()
  window.addEventListener('online', actualizar, { signal: señal.signal })
  window.addEventListener('offline', actualizar, { signal: señal.signal })
  try {
    enviado.value = localStorage.getItem('angostura-demografia-enviada') === '1'
    const borrador = localStorage.getItem(clave)
    if (borrador) formulario.value = validarDemografia(JSON.parse(borrador))
  } catch {
    mensaje.value = 'No se pudo recuperar el borrador local.'
  }
})
onBeforeUnmount(() => señal.abort())
function guardarBorrador() {
  try {
    localStorage.setItem(clave, JSON.stringify(formulario.value))
    mensaje.value = 'Borrador guardado solo en este dispositivo. Envíalo cuando tengas conexión.'
  } catch { mensaje.value = 'El navegador no permite guardar el borrador.' }
}
function borrarBorrador() {
  formulario.value = demografiaVacia()
  acepta.value = false
  try {
    localStorage.removeItem(clave)
    mensaje.value = 'Borrador eliminado.'
  } catch { mensaje.value = 'No se pudo eliminar el borrador.' }
}
async function enviar() {
  if (!acepta.value || enviando.value || enviado.value || incierto.value || !conectado.value) return
  enviando.value = true
  mensaje.value = ''
  try {
    const response = await fetch('/api/telemetry/demografia', {
      method: 'POST', credentials: 'omit', cache: 'no-store', redirect: 'error',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(validarDemografia(formulario.value)), signal: AbortSignal.timeout(15_000)
    })
    if (!response.ok) {
      if (response.status >= 500) incierto.value = true
      mensaje.value = 'No se pudo confirmar el envío. Puedes continuar el recorrido sin responder.'
      return
    }
    enviado.value = true
    formulario.value = demografiaVacia()
    try {
      localStorage.removeItem(clave)
      localStorage.setItem('angostura-demografia-enviada', '1')
    } catch { /* El envío ya fue confirmado. */ }
  } catch {
    incierto.value = true
    mensaje.value = 'Se perdió la confirmación. No repetiremos el envío automáticamente para evitar duplicados.'
  } finally { enviando.value = false }
}
</script>

<template>
  <UContainer class="max-w-xl space-y-6 py-10">
    <p class="font-semibold text-primary">
      {{ t("Participación opcional") }}
    </p>
    <h1 class="text-3xl font-bold">
      {{ t("Ayúdanos a conocer nuestras visitas") }}
    </h1>
    <p>{{ t(avisoPrivacidad.finalidad) }} {{ t("Puedes omitir cualquier campo o continuar sin responder.") }}</p>
    <UAlert
      v-if="enviado"
      :title="t('Gracias por participar')"
      :description="t('Tu envío fue confirmado. El recorrido sigue disponible.')"
    />
    <form
      v-else
      class="space-y-5"
      @submit.prevent="enviar"
    >
      <div>
        <label
          for="rangoEdad"
          class="mb-2 block font-medium"
        >{{ t("Rango de edad") }}</label>
        <select
          id="rangoEdad"
          v-model="formulario.rangoEdad"
          class="min-h-11 w-full rounded-lg border border-default bg-default px-3"
        >
          <option
            v-for="item in rangosEdad"
            :key="item.value"
            :value="item.value"
          >
            {{ t(item.label) }}
          </option>
        </select>
      </div>
      <div>
        <label
          for="sexo"
          class="mb-2 block font-medium"
        >{{ t("Sexo") }}</label>
        <select
          id="sexo"
          v-model="formulario.sexo"
          class="min-h-11 w-full rounded-lg border border-default bg-default px-3"
        >
          <option
            v-for="item in sexos"
            :key="item.value"
            :value="item.value || null"
          >
            {{ t(item.label) }}
          </option>
        </select>
      </div>
      <div>
        <label
          for="comuna"
          class="mb-2 block font-medium"
        >{{ t("Comuna") }}</label>
        <select
          id="comuna"
          v-model="formulario.comuna"
          class="min-h-11 w-full rounded-lg border border-default bg-default px-3"
        >
          <option
            v-for="item in comunas"
            :key="item.value"
            :value="item.value || null"
          >
            {{ t(item.label) }}
          </option>
        </select>
      </div>
      <div class="space-y-3 rounded-xl border border-default p-4 text-sm">
        <p>{{ t("Responsable:") }} {{ t(avisoPrivacidad.responsable) }}</p>
        <p>{{ t("Se guardan las opciones seleccionadas y el día, sin asociarlas a tu pasaporte. No solicitamos nombre ni datos de contacto.") }}</p>
        <p>{{ t(avisoPrivacidad.conservacion) }}</p>
        <NuxtLink
          to="/privacidad"
          class="inline-flex min-h-11 items-center underline"
        >{{ t("Leer aviso de privacidad") }}</NuxtLink>
      </div>
      <UCheckbox
        v-model="acepta"
        :label="t('He leído el aviso y deseo enviar voluntariamente estas respuestas para estadísticas.')"
      />
      <p
        v-if="!conectado"
        role="status"
      >
        {{ t("Estás sin conexión. Puedes guardar un borrador y continuar el recorrido.") }}
      </p>
      <UAlert
        v-if="mensaje"
        color="warning"
        :description="t(mensaje)"
        role="status"
      />
      <div class="flex flex-wrap gap-3">
        <UButton
          type="submit"
          :loading="enviando"
          :disabled="!acepta || !conectado || incierto"
          class="min-h-11"
        >
          {{ t("Enviar respuestas") }}
        </UButton>
        <UButton
          type="button"
          color="neutral"
          variant="outline"
          :disabled="enviando"
          class="min-h-11"
          @click="guardarBorrador"
        >
          {{ t("Guardar borrador") }}
        </UButton>
        <UButton
          type="button"
          color="neutral"
          variant="ghost"
          :disabled="enviando"
          class="min-h-11"
          @click="borrarBorrador"
        >
          {{ t("Borrar borrador") }}
        </UButton>
      </div>
    </form>
    <UButton
      to="/descargas"
      color="neutral"
      variant="outline"
      class="min-h-11"
    >
      {{ t(enviado ? 'Continuar el recorrido' : 'Continuar sin responder') }}
    </UButton>
  </UContainer>
</template>
