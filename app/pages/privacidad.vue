<script setup lang="ts">
import { avisoPrivacidad } from '~~/shared/privacidad'

const { t } = useIdioma()
useSeoMeta({ title: () => t('Privacidad | Angostura AR') })
const apartados = [
  { icono: 'i-lucide-camera', titulo: 'Tu cámara se queda en tu dispositivo', texto: 'La imagen se utiliza para reconocer el QR y mostrar el modelo. La aplicación no envía ni guarda fotografías o vídeos de la cámara, y no solicita acceso al micrófono.' },
  { icono: 'i-lucide-smartphone', titulo: 'Lo que se guarda en tu teléfono', texto: 'Los archivos del recorrido, el pasaporte, las preferencias de idioma y tema, y los eventos pendientes se guardan en este navegador. El formulario opcional puede conservar un borrador si eliges guardarlo.' },
  { icono: 'i-lucide-chart-no-axes-combined', titulo: 'Visitas y desafíos', texto: 'Con conexión se envían la estación visitada y la opción elegida en el desafío. Cada evento lleva un identificador para evitar duplicados. No se envía el identificador del pasaporte; el servidor añade la fecha de recepción.' },
  { icono: 'i-lucide-clipboard-list', titulo: 'El formulario es opcional', texto: 'Puedes elegir rango de edad, sexo y comuna, omitir campos o continuar sin responder. Se guardan las opciones y el día de recepción para conocer al público del recorrido. No se pide nombre ni contacto, ni se vincula la respuesta con tu pasaporte.' },
  { icono: 'i-lucide-globe', titulo: 'Conexiones y alojamiento', texto: 'La web y Cloudflare sirven modelos, QR y audios. Los proveedores y el servidor pueden recibir datos técnicos, como la dirección IP, en sus registros de conexión. Esa información no se incorpora a las tablas de visitas o del formulario.' },
  { icono: 'i-lucide-folder-lock', titulo: 'Conservación y control', texto: 'No hay borrado automático de los registros enviados en esta versión. Reiniciar el pasaporte solo cambia tu progreso local. Borrar el borrador del formulario o los datos del navegador no elimina información que ya se envió al servidor.' }
]
</script>

<template>
  <div class="expedition-page space-y-8">
    <header class="page-intro max-w-2xl space-y-3">
      <h1 class="expedition-title">
        {{ t('Privacidad del recorrido') }}
      </h1>
      <p class="text-lg leading-relaxed text-muted">
        {{ t('Qué utiliza la aplicación, qué se guarda y qué puedes controlar.') }}
      </p>
    </header>
    <div :class="$style.resumen">
      <UIcon
        name="i-lucide-shield-check"
        class="size-7 shrink-0"
      /><p>{{ t('Puedes explorar sin crear una cuenta. La cámara se procesa localmente y el formulario demográfico es opcional.') }}</p>
    </div>
    <div :class="$style.apartados">
      <section
        v-for="apartado in apartados"
        :key="apartado.titulo"
        class="brand-surface p-6"
      >
        <UIcon
          :name="apartado.icono"
          class="mb-4 size-6 text-primary"
        />
        <h2 class="text-lg font-bold">
          {{ t(apartado.titulo) }}
        </h2>
        <p class="mt-3 leading-relaxed text-muted">
          {{ t(apartado.texto) }}
        </p>
      </section>
    </div>
    <section class="brand-surface space-y-3 p-6">
      <h2 class="text-lg font-bold">
        {{ t('Sobre este proyecto') }}
      </h2>
      <p class="text-sm leading-relaxed text-muted">
        {{ t(avisoPrivacidad.responsable) }}
      </p>
      <p class="text-sm">
        <span>{{ t('Contacto:') }} </span><a
          :href="`mailto:${avisoPrivacidad.contacto}`"
          class="underline"
        >{{ avisoPrivacidad.contacto }}</a>
      </p>
      <p class="text-sm text-muted">
        {{ t('Reiniciar el pasaporte no permite identificar ni retirar una respuesta ya enviada, porque no guardamos ese vínculo.') }}
      </p>
      <div class="flex flex-wrap gap-3 pt-2">
        <UButton
          to="/datos"
          color="neutral"
          variant="outline"
          class="min-h-12"
        >
          {{ t('Revisar mi formulario') }}
        </UButton>
        <UButton
          to="/pasaporte"
          color="neutral"
          variant="ghost"
          class="min-h-12"
        >
          {{ t('Ver mi pasaporte') }}
        </UButton>
      </div>
    </section>
  </div>
</template>

<style module>
.resumen { display: flex; align-items: center; gap: 1rem; padding: 1.5rem; border-radius: 1rem; background: color-mix(in srgb, var(--brand-green) 12%, var(--ui-bg-elevated)); border-left: 4px solid var(--brand-green); line-height: 1.7; }
.apartados { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
@media (max-width: 639px) { .apartados { grid-template-columns: 1fr; } }
</style>
