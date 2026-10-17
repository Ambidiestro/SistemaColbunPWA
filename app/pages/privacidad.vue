<script setup lang="ts">
import { avisoPrivacidad } from '~~/shared/privacidad'

useSeoMeta({ title: 'Privacidad | Angostura AR' })
</script>

<template>
  <UContainer class="max-w-2xl space-y-6 py-10">
    <h1 class="text-3xl font-bold">
      Privacidad del recorrido
    </h1>
    <p><strong>Responsable:</strong> {{ avisoPrivacidad.responsable }}</p>
    <p>
      <strong>Contacto:</strong> <a
        :href="`mailto:${avisoPrivacidad.contacto}`"
        class="underline"
      >{{ avisoPrivacidad.contacto }}</a>
    </p>
    <p><strong>Participación demográfica:</strong> es opcional. {{ avisoPrivacidad.finalidad }} Guardamos rango de edad, sexo y comuna seleccionados, junto con el día de recepción. No se añade el UUID del pasaporte ni se vincula la respuesta con eventos de estaciones.</p>
    <p><strong>Conservación:</strong> {{ avisoPrivacidad.conservacion }}</p>
    <p><strong>En este dispositivo:</strong> guardamos descargas, progreso y eventos pendientes. Si eliges guardar el formulario, su borrador queda localmente hasta que lo borres o el envío sea confirmado. Reiniciar el pasaporte no borra ese borrador ni retira registros enviados.</p>
    <p><strong>Cámara:</strong> las imágenes se procesan en el dispositivo para reconocer targets; la aplicación no las envía al servidor.</p>
    <p><strong>Conexiones:</strong> el servidor y los proveedores de alojamiento reciben datos técnicos de conexión, como la dirección IP. El endpoint demográfico no los incorpora a la tabla; las políticas de los registros de infraestructura se revisan por separado.</p>
    <p>Para consultas o solicitudes sobre el tratamiento, utiliza el contacto indicado. No prometemos que una respuesta concreta pueda localizarse únicamente a partir de tu pasaporte, porque no guardamos ese enlace.</p>
    <UButton
      to="/datos"
      color="neutral"
      variant="outline"
      class="min-h-11"
    >
      Volver al formulario
    </UButton>
  </UContainer>
</template>
