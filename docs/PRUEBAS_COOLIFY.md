# Despliegue Docker, instalación y telemetría

Actualizado: 17-10-2026. Aplicación: **https://web2.ambidiestro.dev**. Recursos AR: **https://assets.ambidiestro.dev**.

## Instalación PWA

La comprobación remota respondió correctamente por HTTPS, pero `/manifest.webmanifest`, `/icons/pwa-192.png` y `/icons/pwa-512.png` devolvieron **404**. El funcionamiento offline comunicado por el usuario no prueba la instalación. Se incorporaron manifiesto público, PNG de 192/512 px, variante maskable, icono Apple y botón de instalación cuando el navegador lo permite.

1. Subir los cambios al repositorio y **reconstruir/desplegar** en Coolify; reiniciar el contenedor antiguo no incorpora archivos nuevos.
2. Mantener Build Pack **Dockerfile**, archivo `/Dockerfile`, etapa final `runner` (o destino vacío), puerto interno **3000** y dominio HTTPS anterior. Retirar comandos heredados de Nixpacks.
3. Verificar que `/manifest.webmanifest` devuelve JSON y que `/icons/pwa-192.png`, `/icons/pwa-512.png` y `/icons/pwa-maskable-512.png` muestran imágenes. Deben responder 200, no HTML.
4. Cerrar pestañas antiguas, abrir con conexión y aceptar **Actualizar aplicación** si aparece. En Android/Chrome usar **Instalar aplicación** o el menú. En Safari/iPhone: Compartir → Añadir a pantalla de inicio.
5. Preparar nuevamente el recorrido: una actualización puede cambiar los nombres de los motores. Probar modo avión desde el icono instalado y las cuatro estaciones. Evitar navegación privada. No borrar datos del sitio como primer intento: elimina descargas y progreso.

Si persiste el rechazo, revisar Application → Manifest/Service Workers en DevTools para obtener la causa exacta. La instalación en teléfono queda pendiente tras redesplegar.

## Dockerfile y pnpm

- Se conservan `pnpm-workspace.yaml`, los overrides de A-Frame y el lockfile congelado. Las opciones de pnpm están en YAML; `.npmrc` queda para configuración del registro. [Migración oficial de pnpm 11](https://pnpm.io/blog/releases/11.0).
- La instalación omite scripts hasta copiar las fuentes; después ejecuta explícitamente Prisma y `nuxt prepare`. Mantiene los controles sobre dependencias Git y scripts desconocidos.
- `.dockerignore` excluye dependencias Windows, artefactos previos y `.env`. Prisma se genera dentro de Linux usando una URL ficticia solo durante ese comando, sin conectarse a MySQL.
- La etapa final ejecuta Node sin privilegios y contiene solo `.output`. El build comprueba manifiesto e iconos.
- No se construyó la imagen localmente: no hay Docker disponible. Coolify debe validar esta revisión en Linux.

## Activar MySQL

Para configurar los nuevos secretos del administrador y probar el formulario, seguir [KANBAN_EDT_Y_SEGURIDAD.md](./KANBAN_EDT_Y_SEGURIDAD.md). El login no necesita MySQL; demografía y recepción de eventos sí.

Configurar variables de **ejecución** en Coolify:

```dotenv
APP_ORIGIN=https://web2.ambidiestro.dev
DATABASE_URL=mysql://USUARIO:CLAVE_CODIFICADA@HOST_MYSQL:3306/angostura
```

Usar un hostname accesible desde la red del contenedor; `localhost` no sirve si MySQL está en otro contenedor. Codificar caracteres especiales de la contraseña en la URL. No enviar credenciales por chat ni incluirlas en variables públicas de Nuxt.

La migración inicial está en `prisma/migrations/20261017000000_initial`. Para una **BD nueva vacía**, ejecutarla una vez desde el proyecto completo con `DATABASE_URL` configurada:

```sh
pnpm db:migrate
```

El contenedor `runner` no incluye pnpm ni Prisma CLI. Como alternativa, construir la etapa `migrations` del Dockerfile y ejecutarla como trabajo puntual con la variable real y acceso a la red de MySQL. Su comando ya es `prisma migrate deploy`. Si la BD contiene estas tablas, revisar su estado y establecer la línea base antes de aplicar la migración inicial; no borrar tablas.

Sin BD configurada, la API devuelve 503 y los eventos permanecen en el teléfono para reintentar. El recorrido y el pasaporte funcionan sin MySQL.

## Probar progreso y sincronización

1. Preparar el recorrido. En modo avión detectar un target: la estación debe aparecer visitada en `/pasaporte`, incluso después de cerrar y abrir.
2. En DevTools → IndexedDB → `angostura-visitante-v1`, revisar `pasaporte` y `telemetria`. Progreso y evento se guardan en una transacción. Detectar nuevamente el mismo target no duplica la visita.
3. Recuperar conexión con MySQL disponible: se envían lotes de hasta 50 a **`/api/telemetry/sync`**. Solo se eliminan eventos confirmados. Reintenta al abrir, recuperar conexión y mientras la página está visible; no exige Background Sync.
4. Comprobar `ColaTelemetria` en MySQL. `eventId` impide duplicar un evento. Fallos de red/503 conservan la cola. `procesado=false` espera al futuro agregador de métricas.
5. El UUID del visitante permanece en IndexedDB. Solo se envían UUID independiente por evento, tipo, estación y opción A–D cuando corresponda. No se transmiten imágenes, UUID de visitante, demografía ni texto libre. Esto no certifica anonimato ni cumplimiento legal completo.

API de trivia preparada: `guardarProgreso(1, { opcionId: 'A' })`. Faltan preguntas y pantalla. Cambiar una respuesta genera otro evento; el panel deberá distinguir acciones de respuestas finales y no inferir visitantes únicos. Reiniciar el pasaporte borra progreso y renueva su UUID en la siguiente interacción; conserva eventos pendientes y no retira métricas ya enviadas.

## Prueba local

```sh
pnpm db:generate
pnpm build
pnpm start
```

Generar requiere `DATABASE_URL` en `.env`, aunque no conecte a la BD. Abrir `http://localhost:3000`; `pnpm dev` no activa el SW. En un teléfono usar HTTPS: una IP local con HTTP no sustituye el contexto seguro. La VM debe estar encendida y accesible para descargar o sincronizar; la experiencia descargada funciona sin ella.

Publicar URLs nuevas al sustituir GLB/targets y actualizar `app/data/estaciones.ts`: CacheFirst conserva archivos con la misma URL. El navegador puede desalojar la caché; revalidar antes de iniciar AR.
