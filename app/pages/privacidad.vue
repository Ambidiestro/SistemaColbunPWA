<script setup lang="ts">
import { avisoPrivacidad } from '~~/shared/privacidad'

const { t } = useIdioma()

useSeoMeta({ title: () => t('Privacidad | Angostura AR') })
</script>

<template>
  <UContainer class="max-w-2xl space-y-6 py-10">
    <h1 class="text-3xl font-bold">
      {{ t("Privacidad del recorrido") }}
    </h1>
    <p><strong>{{ t("Responsable:") }}</strong> {{ t(avisoPrivacidad.responsable) }}</p>
    <p>
      <strong>{{ t("Contacto:") }}</strong> <a
        :href="`mailto:${avisoPrivacidad.contacto}`"
        class="underline"
      >{{ t(avisoPrivacidad.contacto) }}</a>
    </p>
    <p><strong>{{ t("Participación demográfica:") }}</strong> {{ t("es opcional.") }} {{ t(avisoPrivacidad.finalidad) }} {{ t("Guardamos rango de edad, sexo y comuna seleccionados, junto con el día de recepción. No se añade el UUID del pasaporte ni se vincula la respuesta con eventos de estaciones.") }}</p>
    <p><strong>{{ t("Conservación:") }}</strong> {{ t(avisoPrivacidad.conservacion) }}</p>
    <p><strong>{{ t("En este dispositivo:") }}</strong> {{ t("guardamos descargas, progreso y eventos pendientes. Si eliges guardar el formulario, su borrador queda localmente hasta que lo borres o el envío sea confirmado. Reiniciar el pasaporte no borra ese borrador ni retira registros enviados.") }}</p>
    <p><strong>{{ t("Cámara:") }}</strong> {{ t("las imágenes se procesan en el dispositivo para reconocer targets; la aplicación no las envía al servidor.") }}</p>
    <p><strong>{{ t("Conexiones:") }}</strong> {{ t("el servidor y los proveedores de alojamiento reciben datos técnicos de conexión, como la dirección IP. El endpoint demográfico no los incorpora a la tabla; las políticas de los registros de infraestructura se revisan por separado.") }}</p>
    <p>{{ t("Para consultas o solicitudes sobre el tratamiento, utiliza el contacto indicado. No prometemos que una respuesta concreta pueda localizarse únicamente a partir de tu pasaporte, porque no guardamos ese enlace.") }}</p>
    <UButton
      to="/datos"
      color="neutral"
      variant="outline"
      class="min-h-11"
    >
      {{ t("Volver al formulario") }}
    </UButton>
  </UContainer>
</template>
