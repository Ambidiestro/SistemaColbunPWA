# Angostura AR — estado y siguiente paso

Actualizado: 17-10-2026. Documento para compartir con la otra IA; describe el código existente, no una certificación de producción.

## Implementado

| Parte | Estado real |
| --- | --- |
| Nuxt 4.6.1 + Nuxt UI | Portada con cuatro estaciones, navegación en español y fuentes del sistema. |
| PWA / Workbox | Manifest público, iconos 192/512/maskable/Apple, instalación/actualización, navegación offline, caché R2 y Range. Falta validar instalación móvil tras redesplegar. |
| Prisma 7 / MySQL | Cliente Nitro con adaptador MariaDB, migración inicial y API de recepción. Sin conexión ni migración a una BD real. |
| Docker / Coolify | Dockerfile revisado, lockfile congelado, controles de pnpm en YAML, `.dockerignore` y ejecución sin privilegios. Pendiente construir esta revisión en Coolify. |
| Pasaporte | `/pasaporte`, UUID exclusivamente local, visitas y respuestas en IndexedDB. Detectar un target registra la visita sin duplicarla. |
| Telemetría | Cola IndexedDB, escritura atómica con progreso, lotes de 50, reintentos y confirmación antes de borrar. API validada e inserción idempotente por `eventId`. |
| Administrador | Login/logout con scrypt, cookie sellada HttpOnly/Secure/SameSite, expiración y revocación. Middleware Nitro protege `/api/admin/**`. Una cuenta/instancia; configurar secretos. |
| Demografía | `/datos` opcional, borrador local separado, `/privacidad` y endpoint con opciones cerradas. Guarda día chileno sin UUID ni hora; conexión MySQL pendiente. |
| Descarga de estaciones | `/descargas`: estima cuota/tamaños sin duplicar el pez, descarga motores y recursos, solicita persistencia y verifica cachés antes de habilitar el inicio. |
| Catálogo | `app/data/estaciones.ts`, incluido en el bundle offline. Cuatro estaciones, un GLB compartido y cuatro `.mind`. |
| Visor AR | `/estacion/[id]` valida archivos, motor y precache antes de montar `ArViewer.client.vue`; muestra recuperación si falta contenido. |
| Ciclo de vida | Apaga tracks también ante permisos tardíos; pausa al ocultar la página; elimina escena, geometrías, texturas y renderer WebGL. Falta medir memoria/batería en teléfono. |
| Motor offline | `lib/ar/motor.ts`: conectado a descargas; guarda ambos motores en `angostura-ar-runtime-v1`; SW los sirve localmente. |

## Restricciones que debe respetar la integración

- Recursos en `https://assets.ambidiestro.dev/ar/…`, con URLs inmutables por versión. La URL inicial `/modelo.glb` queda fuera del filtro actual.
- Cada estación usa un `.mind` con **un target**, índice `0`. Los IDs de estación son `1–4`.
- GLB 2.0 con texturas/buffers incluidos. Este visor rechaza Draco, KTX2 y Meshopt hasta incorporar sus decodificadores locales. No reproduce animaciones todavía.
- Los motores suman unos 3,15 MB sin compresión. Se excluyen del precache inicial y se descargan al preparar AR. El límite inicial de 3 MB debe medirse en el flujo final.
- “Listo sin conexión” debe verificar: aplicación/SW activos, catálogo local, motores y recursos completos. `paquetes.listo` solo comprueba los archivos del catálogo suministrado.
- Cache Storage puede ser eliminado por el navegador. Revalidar disponibilidad y gestionar cuota/persistencia; ninguna caché garantiza conservación indefinida.
- El visor procesa imágenes localmente y no contiene lógica de subida de cámara. Esto no certifica por sí solo cumplimiento jurídico ni todo el plan de pruebas.
- Mantener las versiones AR fijadas: la limpieza compensa omisiones de MindAR 1.2.5. Revisarla y probarla al actualizar. Los overrides de pnpm sustituyen dependencias Git sin desactivar sus controles.

## Orden de trabajo pendiente

1. **Recorrido:** el usuario confirmó descarga y funcionamiento en modo avión en su teléfono. Completar matriz de cuatro targets, arranque tras cerrar y distintos teléfonos. Instrucciones en `docs/PRUEBAS_COOLIFY.md`.
2. **Instalación PWA:** redesplegar manifiesto/iconos y verificar instalación Android/iOS. El despliegue anterior devolvía 404 para estos recursos; HTTPS sí respondió. Evitar actualizaciones durante una experiencia AR.
3. **MySQL:** configurar `DATABASE_URL`, aplicar migración en BD vacía y comprobar recepción/reenvío de eventos contra MySQL real. Incorporar límites de frecuencia en proxy/API antes de exposición masiva; la API ya limita tamaño, tipo y forma de los datos.
4. **Trivias:** completar preguntas, opciones A–D y pantalla de respuesta. La persistencia está preparada; no hay todavía contenido de trivia ni puntuación. El visitante no necesita una sesión autenticada de administrador.
5. **Métricas:** desarrollar agregación y retención de `ColaTelemetria`. El UUID del visitante no se transmite: estos eventos cuentan acciones, no visitantes únicos ni respuestas finales vinculadas por persona. La sincronización requiere la aplicación abierta/visible; no se promete ejecución con la aplicación cerrada.
6. **Demografía y privacidad:** formulario y endpoint implementados. Pendientes agregación y supresión de grupos pequeños, justificación de conservación sin plazo y revisión institucional/base jurídica, incluidos menores e infraestructura. No declarar anonimización irreversible solo por eliminar UUID.
7. **Administración:** autenticación y protección Nitro implementadas. Configurar secretos y probar en Coolify; después CMS/versionado, métricas agregadas y, si se requiere, múltiples cuentas/roles.
8. **Validación final:** detección y escala de modelos en terreno, ≥30 FPS, reconocimiento <2 s, batería/memoria, contraste al sol, controles ≥44 px, prueba de sincronización/carga del informe y auditoría de red sin imágenes de cámara. Cero defectos críticos antes de entregar.

## Información necesaria para el siguiente paso

- URLs incorporadas: `/ar/pez.glb` compartido y `/ar/target1.mind` a `/ar/target4.mind`. El usuario comunica funcionamiento offline; la observación anterior de targets 404 es histórica. Conservar imágenes imprimibles y verificar las cuatro estaciones.
- Dominio confirmado y desplegado en Coolify: `https://web1.ambidiestro.dev`.
- Falta MySQL accesible desde el contenedor. Configurar credenciales como variables de ejecución, no en el chat; seguir la guía de migración.

## Uso del visor en la ruta

```vue
<ArViewer
  :id-estacion="estacion.id"
  :url-glb="estacion.urlGlb"
  :url-mind="estacion.urlMind"
  @salir="navigateTo('/')"
/>
```

Eventos disponibles: `salir`, `detectado(id)`, `perdido(id)` y `error(mensaje)`.

## Verificación realizada

- 34 pruebas automatizadas: descargas/AR, persistencia, transacciones, duplicados, lotes, manifiesto/iconos y 6 pruebas nuevas de contraseñas, sesiones, límites y demografía.
- ESLint sin errores. Comprobación TypeScript/Vue sin errores de tipos, con aviso pendiente de resolución del plugin `vue-router/volar/sfc-route-blocks`.
- Build Nuxt correcto con autenticación y formulario integrados. Motores pesados separados del precache. La descarga AR completa se mide aparte.
- Prueba HTTP aislada de cookies, 401, origen cruzado, revocación, límites y contrato demográfico; formulario/borrador/redirección revisados en navegador. No se probó escritura en MySQL real.
- Servidor compilado: manifiesto, tres iconos PWA y SW responden 200 con tipos correctos. API: lote inválido/datos extra → 400, cuerpo mayor de 16 KiB → 413, BD sin configurar → 503.
- Se retiró la dependencia de fuentes externas. Permanece un aviso del build Windows sobre `cache-driver.mjs` de Nitro; comprobar también el despliegue en la VM.
- Pendientes: instalación tras redesplegar, matriz completa de pruebas móviles, imagen Docker revisada y conexión/migración MySQL real. **No se declara listo para producción.**

Referencia de versiones: [instalación oficial MindAR](https://hiukim.github.io/mind-ar-js-doc/installation/).

Revisión del tablero, EDT, Figma y configuración de esta entrega: [KANBAN_EDT_Y_SEGURIDAD.md](./KANBAN_EDT_Y_SEGURIDAD.md).
