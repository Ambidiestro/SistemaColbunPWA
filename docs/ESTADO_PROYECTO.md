# Angostura AR — estado y siguiente paso

Actualizado: 16-10-2026. Documento para compartir con la otra IA; describe el código existente, no una certificación de producción.

## Implementado

| Parte | Estado real |
| --- | --- |
| Nuxt 4.6.1 + Nuxt UI | Portada con cuatro estaciones, navegación en español y fuentes del sistema. |
| PWA / Workbox | Manifest, navegación pública offline, caché de recursos R2 y soporte Range. Faltan iconos e instalación validada. |
| Prisma 7 / MySQL | Dependencias, esquema, configuración y cliente generado. Sin conexión ni migración a una BD real. |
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

1. **Primer recorrido funcional:** código conectado. Subir los cuatro targets que ahora devuelven 404 y comprobar descarga → cerrar → modo avión → abrir las cuatro estaciones. Instrucciones en `docs/PRUEBAS_COOLIFY.md`.
2. **Instalación PWA:** iconos 192/512, interfaz de instalación/actualización, HTTPS y pruebas Android/iOS. Evitar actualizaciones durante una experiencia AR.
3. **MySQL y API:** configurar `DATABASE_URL` en `.env`, cliente Nitro con adaptador MariaDB, migración y carga de cuatro estaciones; validación de entradas y límites de peticiones.
4. **Progreso del visitante:** almacenamiento local del pasaporte/trivias y preferencias, reinicio/borrado y UUID local solo si hace falta. El visitante no necesita una sesión autenticada de administrador.
5. **Telemetría:** cola del dispositivo en IndexedDB, envío por lotes con `eventId`, reintentos e idempotencia en servidor. La tabla `ColaTelemetria` de MySQL no sustituye esa cola local. Reintentar al abrir/recuperar conexión; Background Sync no debe ser el único mecanismo.
6. **Demografía y privacidad:** formulario opcional, rangos, separación de progreso/UUID, agregación y supresión de grupos pequeños, retención/borrado y revisión del aviso/base jurídica, incluidos menores. No declarar anonimización irreversible solo por eliminar UUID.
7. **Administración:** autenticación de administradores en servidor, autorización en cada API, CMS/versionado de estaciones y panel de métricas agregadas. Ocultar páginas mediante middleware de cliente no protege una API.
8. **Validación final:** detección y escala de modelos en terreno, ≥30 FPS, reconocimiento <2 s, batería/memoria, contraste al sol, controles ≥44 px, prueba de sincronización/carga del informe y auditoría de red sin imágenes de cámara. Cero defectos críticos antes de entregar.

## Información necesaria para el siguiente paso

- URLs incorporadas: `/ar/pez.glb` compartido y `/ar/target1.mind` a `/ar/target4.mind`. El modelo responde 200 y pasó la validación; los cuatro targets responden 404. Falta subirlos y disponer de las imágenes imprimibles.
- Dominio confirmado: `https://web1.ambidiestro.dev`. HEAD de R2 permite ese origen. Falta la prueba en el navegador publicado.
- Cuando integremos MySQL: servidor y BD disponibles; las credenciales se configuran localmente en `.env`, no en el chat.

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

- 18 pruebas automatizadas: descarga/reutilización sin red, modelo compartido sin duplicados, recuperación parcial, cuota/HTTP inválido, precache incompleto, validación GLB/URL y cierre de cámara con permiso tardío.
- ESLint sin errores. Comprobación TypeScript/Vue sin errores de tipos, con aviso pendiente de resolución del plugin `vue-router/volar/sfc-route-blocks`.
- Build Nuxt correcto con las rutas y el visor integrados; precache de aplicación 622,39 KiB. Motores pesados separados y excluidos de ese precache. La descarga AR completa se mide aparte.
- Se retiró la dependencia de fuentes externas. Permanece un aviso del build Windows sobre `cache-driver.mjs` de Nitro; comprobar también el despliegue en la VM.
- Pendientes: prueba con cámara/target real, CORS real, instalación móvil, recorrido completo en modo avión y conexión MySQL. **No se declara listo para producción.**

Referencia de versiones: [instalación oficial MindAR](https://hiukim.github.io/mind-ar-js-doc/installation/).
