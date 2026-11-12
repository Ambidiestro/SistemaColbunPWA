# Angostura AR — estado y siguiente paso

Actualizado: 10-11-2026. Documento para compartir con la otra IA; describe el código existente, no una certificación de producción.

Revisión para la evaluación: [preparación, MySQL, capturas y guion para Manus](./evaluacion/PREPARACION_EVALUACION.md). Se retiraron siete narraciones duplicadas que impedían validar el catálogo; la suite pasó de 61/63 a 63/63 y la compilación local terminó correctamente. El informe recibido mantiene abierta la pantalla en blanco en iOS. Infraestructura confirmada: VirtualBox, Ubuntu 22.04.5 LTS y MySQL desplegado mediante Coolify; phpMyAdmin como herramienta de administración. No se accedió al servidor.

Nueva iteración tras visita a Colbún: [feedback de Román](./QUIBAR_Y_VISITA.md). Android e iPhone requeridos; no equivale a compatibilidad validada en ambos. Desplazamiento táctil y soporte offline de MP3 preparados. Esta entrega añade [Quibar con teleprompter plano, volumen y controles móviles compactos](./QUIBAR_UI_Y_AUDIO.md). Los hitos de estación 3 tienen textos provisionales y reutilizan el MP3 de introducción; faltan relatos y guiones definitivos. El anclaje real al suelo no está implementado.

## Implementado

| Parte | Estado real |
| --- | --- |
| Nuxt 4.6.1 + Nuxt UI | Portada con cuatro estaciones, navegación en español y fuentes del sistema. |
| PWA / Workbox | Manifest público, iconos 192/512/maskable/Apple, instalación/actualización, navegación offline, caché R2 y Range. El usuario reporta pruebas correctas en celular, incluido reinicio y modo avión; falta matriz de dispositivos/terreno. |
| Prisma 7 / MySQL | Cliente Nitro y API. Las capturas del usuario muestran seis eventos y dos respuestas recibidas en MySQL; el agente no accedió directamente a esa BD. |
| Docker / Coolify | Desplegado y probado por el usuario. Dockerfile, lockfile, controles de pnpm y ejecución sin privilegios. El nuevo visor requiere otro despliegue. |
| Pasaporte | UUID local, visitas, respuestas e insignias en IndexedDB. Recorrido 1 → 2 → 3 → 4; solo la siguiente pendiente, navegación libre al obtener las cuatro insignias. Conserva progreso anterior. |
| Telemetría | Cola IndexedDB, escritura atómica con progreso, lotes de 50, reintentos y confirmación antes de borrar. API validada e inserción idempotente por `eventId`. |
| Administrador | Login/logout con scrypt, cookie sellada HttpOnly/Secure/SameSite, expiración y revocación. Middleware Nitro protege `/api/admin/**`. Una cuenta/instancia; configurar secretos. |
| Demografía | `/datos` opcional, borrador separado, `/privacidad` y endpoint validado. Capturas confirman recepción de opciones y fecha sin hora. |
| Dashboard | `/admin/dashboard`, resúmenes, visitas y filas paginadas; el usuario reporta métricas desde MySQL tras desplegar. |
| Estaciones MySQL | Seed al iniciar solo si la tabla está vacía; conserva cualquier catálogo existente. Misma fuente inicial que la PWA offline. |
| Descarga de estaciones | `/descargas`: estima cuota/tamaños sin duplicar el pez, descarga motores y recursos, solicita persistencia y verifica cachés antes de habilitar el inicio. |
| Catálogo / CMS | Editor administrativo de nombre, versión y URLs con control de concurrencia. Catálogo público MySQL; actualización local completa desde Descargas, conservando la anterior ante fallos. |
| Trivias | Cuatro preguntas provisionales autorizadas, validación local, reintentos e insignias. Al abrir el desafío se desmonta la cámara. |
| Visor AR | Validación offline; encuadre, rotación, zoom, desplazamiento con uno/dos dedos, hitos mediante AnimationMixer y configuración por estación. Conserva exploración fija ante la cámara; puede configurarse seguimiento del marcador. |
| Quibar | Personaje 2D con gestos, burbuja lateral plana, teleprompter blanco de altura fija, autoplay por etapa con alternativa Escuchar y control de volumen. Introducciones de estaciones 1, 2 y 3; hitos provisionales en estación 3 que reutilizan el audio de introducción. Faltan relatos específicos definitivos. Salir avisa si falta la insignia del desafío actual. |
| Ciclo de vida | Apaga tracks también ante permisos tardíos; pausa al ocultar la página; elimina escena, geometrías, texturas y renderer WebGL. Falta medir memoria/batería en teléfono. |
| Motor offline | `lib/ar/motor.ts`: conectado a descargas; guarda ambos motores en `angostura-ar-runtime-v1`; SW los sirve localmente. |

## Restricciones que debe respetar la integración

- Recursos en `https://assets.ambidiestro.dev/ar/…`, con URLs inmutables por versión. La URL inicial `/modelo.glb` queda fuera del filtro actual.
- Cada estación usa un `.mind` con **un target**, índice `0`. Los IDs de estación son `1–4`.
- GLB 2.0 con texturas/buffers incluidos. Este visor rechaza Draco, KTX2 y Meshopt hasta incorporar sus decodificadores locales. Explora poses de animación con `setTime()`; no necesita reproducción continua.
- Los motores suman unos 3,15 MB sin compresión. Se excluyen del precache inicial y se descargan al preparar AR. El límite inicial de 3 MB debe medirse en el flujo final.
- “Listo sin conexión” debe verificar: aplicación/SW activos, catálogo local, motores y recursos completos. `paquetes.listo` solo comprueba los archivos del catálogo suministrado.
- Cache Storage puede ser eliminado por el navegador. Revalidar disponibilidad y gestionar cuota/persistencia; ninguna caché garantiza conservación indefinida.
- El visor procesa imágenes localmente y no contiene lógica de subida de cámara. Esto no certifica por sí solo cumplimiento jurídico ni todo el plan de pruebas.
- Mantener las versiones AR fijadas: la limpieza compensa omisiones de MindAR 1.2.5. Revisarla y probarla al actualizar. Los overrides de pnpm sustituyen dependencias Git sin desactivar sus controles.

## Orden de trabajo pendiente

1. **Recorrido:** el usuario confirmó pruebas tras reiniciar el celular y en modo avión. Registrar navegador/modelo y completar matriz de distintos teléfonos; repetir para esta integración CMS/trivias. Instrucciones en `docs/PRUEBAS_COOLIFY.md`.
2. **Instalación PWA:** el tablero la marca corregida y el usuario comunica pruebas satisfactorias. Completar matriz Android/iOS y probar actualización de esta revisión fuera de una experiencia AR.
3. **MySQL:** recepción demostrada por el usuario. Validar seed, consultas nuevas y reenvío idempotente bajo fallos. Incorporar límites de frecuencia en proxy/API antes de exposición masiva; la API ya limita tamaño, tipo y forma de los datos.
4. **Trivias:** el usuario reporta pruebas correctas de CMS y recorrido secuencial en celular y computador. Acertar habilita la siguiente; cuatro insignias permiten navegación libre. Reemplazar preguntas provisionales por contenido aprobado coherente con los temas definitivos.
5. **Métricas:** dashboard con agregación de lectura implementado. Faltan agregados persistentes/retención de `ColaTelemetria` y política de grupos pequeños. Los eventos cuentan acciones, no visitantes únicos; sincronización con aplicación abierta/visible.
6. **Demografía y privacidad:** formulario y endpoint implementados. Pendientes agregación y supresión de grupos pequeños, justificación de conservación sin plazo y revisión institucional/base jurídica, incluidos menores e infraestructura. No declarar anonimización irreversible solo por eliminar UUID.
7. **Administración:** autenticación, dashboard y CMS básico/versionado implementados; publicación probada por el usuario. Pendientes edición de preguntas/textos, disponibilidad, carga R2 y, si se requiere, múltiples cuentas/roles.
8. **Validación final:** detección y escala de modelos en terreno, ≥30 FPS, reconocimiento <2 s, batería/memoria, contraste al sol, controles ≥44 px, prueba de sincronización/carga del informe y auditoría de red sin imágenes de cámara. Cero defectos críticos antes de entregar.

## Información necesaria para el siguiente paso

- Catálogo inicial actual: `/ar/estacion2_evolucion.glb` para la estación 2; `/ar/pez_secuencia_educativa.glb` en las otras tres. Estaciones 1 y 4 siguen con modelo provisional. La revisión de modelos y contenido educativo continúa tras la visita. Los targets publicados siguen siendo `targets_estacion1.mind` a `targets_estacion4.mind`; faltan los archivos de los nuevos QR para revisarlos. MySQL y el catálogo offline requieren publicación/descarga explícita.
- Dominio confirmado y desplegado en Coolify: `https://web2.ambidiestro.dev`.
- MySQL ya recibe registros desde el despliegue según las capturas. Mantener secretos solo en ejecución; no volver a aplicar la migración inicial a esas tablas por esta entrega.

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

- 63 pruebas automatizadas aprobadas: descargas/AR, persistencia, transacciones, duplicados, lotes, instalación, seguridad, métricas/seed, CMS, catálogo, insignias, secuencia, encuadre, animación, desplazamiento, paquetes de audio, gestos/lectura de Quibar, selección exacta de hito y desafío pendiente al salir. Servicios de BD probados con cliente simulado; no sustituyen cámara ni audio reales.
- Interfaz revisada a 390×844 y 320×568: burbuja sobre el personaje, gestos/pausa, lectura fija, Menú, cambio de etapa y Escape. Aviso de salida probado con desafío pendiente, cancelación, respuesta, salida voluntaria y salida directa al completar. Sin target, responder permanece deshabilitado. Vista aislada sin cámara/BD, retirada tras verificarla. Capturas en `docs/evidencia/`; [detalles](./QUIBAR_GESTOS_Y_SALIDA.md).
- ESLint sin errores. Comprobación TypeScript/Vue sin errores de tipos, con aviso pendiente de resolución del plugin `vue-router/volar/sfc-route-blocks`.
- Build Nuxt correcto con autenticación, formulario, dashboard y seed integrados. Motores pesados separados del precache. La descarga AR completa se mide aparte.
- Prueba HTTP aislada de cookies, 401, origen cruzado, revocación, límites, contrato demográfico y paginación inválida; formulario/borrador/redirección revisados en navegador. El usuario aportó evidencia de escritura MySQL; esta verificación local no se conectó a su BD.
- Dashboard revisado en navegador con datos sintéticos: 23 respuestas, páginas de 20 y 3 filas, totales constantes, seis visitas, cierre de sesión y bloqueo del acceso posterior. Las consultas nuevas sobre MySQL real siguen pendientes de aceptación tras desplegar.
- Servidor compilado: manifiesto, tres iconos PWA y SW responden 200 con tipos correctos. API: lote inválido/datos extra → 400, cuerpo mayor de 16 KiB → 413, BD sin configurar → 503.
- Se retiró la dependencia de fuentes externas. Permanece un aviso del build Windows sobre `cache-driver.mjs` de Nitro; comprobar también el despliegue en la VM.
- El usuario confirmó dashboard/CMS y recorrido en dispositivos. Pendientes: aceptación del nuevo visor, modelos restantes, matriz móvil/terreno, seguridad/privacidad final y respaldos. **No se declara listo para producción.**

Referencia de versiones: [instalación oficial MindAR](https://hiukim.github.io/mind-ar-js-doc/installation/).

Revisión del tablero, EDT, Figma y configuración de esta entrega: [KANBAN_EDT_Y_SEGURIDAD.md](./KANBAN_EDT_Y_SEGURIDAD.md).

Entrega posterior y evidencia de las capturas: [DASHBOARD_Y_PRUEBAS_MYSQL.md](./DASHBOARD_Y_PRUEBAS_MYSQL.md).

Entrega 18-10-2026: [CMS, catálogo offline y desafíos](./CMS_Y_DESAFIOS.md).

Regla posterior: [recorrido secuencial y pruebas](./RECORRIDO_SECUENCIAL.md).

Entrega 26-10-2026: [visor genérico, publicación y pendientes por sprint](./VISOR_AR_Y_SPRINT_7.md).
