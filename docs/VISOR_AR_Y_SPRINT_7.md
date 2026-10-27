# Visor y cierre de sprints — 26-10-2026

## Integración

- Se conservan los cuatro registros independientes y congelados del catálogo aportado, con sus nombres y `targets_estacion1.mind`…`targets_estacion4.mind`.
- La estación 3 utiliza el pez definitivo disponible. Las estaciones 1, 2 y 4 comparten temporalmente ese GLB y muestran «Modelo de prueba». No se inventaron URLs para modelos inexistentes.
- `presentaciones` en `shared/estaciones.ts` define anclaje, rotación X/Y/Z en grados, escala relativa, hitos en segundos y selección opcional de clips. Estos campos no se escriben en MySQL.
- El visor valida el ID de la ruta contra su prop; las URLs siguen viniendo del catálogo offline activo. No se sustituye el catálogo publicado por el archivo estático durante la visita.
- Se mantiene la exploración del compañero: reconocer el A4, mostrar el modelo frente a la cámara y permitir giro/zoom. Tras reconocerlo se detiene el procesamiento de MindAR; la cámara permanece encendida como fondo hasta salir, abrir el desafío u ocultar la página.
- Para una estación que deba seguir físicamente el impreso, configurar `anclaje: 'marcador'`. En ese modo se sigue rastreando y se oculta el modelo al perder el target. No confundir ambos comportamientos durante la evaluación.
- Tamaño y centro se calculan para cualquier GLB, incluso estático. Rotación inicial `[0, 0, 0]` conserva el pez probado; los modelos futuros necesitan calibración propia. En modo marcador, una unidad equivale al ancho de la imagen compilada, no necesariamente al ancho total del papel A4. Un GLB con eje Y vertical puede necesitar X=90° si el impreso se usa horizontalmente; verificarlo con el recurso real.
- El visor usa el primer clip disponible sin exigir el nombre del pez. Para reproducir conjuntamente clips complementarios, declararlos en `clips`. No mezclar automáticamente animaciones alternativas.
- Cabecera real del GLB consultada en R2: 2.984.700 bytes, un clip `Secuencia_educativa_30s`, duración **240 segundos**. Se mantienen los hitos 15/45/75/105/135/165/195/225 s. Son segundos de Three.js, no números de fotograma de Blender.
- Los hitos fuera de duración muestran un aviso y se deshabilitan. Para modelos estáticos, dejar `etapas: []`; para los nuevos modelos, definir sus propios textos y tiempos.
- Controles de etapas, zoom, reinicio y trivia comparten el panel inferior. La limpieza libera acciones del mixer, cachés de animación, cámara y WebGL; los gestos funcionan sin exigir animaciones.

## Suavizado y pruebas

`filterMinCF: 0.001` y `filterBeta: 1000` están explícitos. Ya eran los valores predeterminados de MindAR 1.2.5; no representan por sí solos una mejora medida. La estabilidad del modo cámara proviene de dejar de seguir la pose del target después de reconocerlo. Para el modo marcador, medir y ajustar el filtro con iluminación, distancia y teléfono reales. [Configuración oficial](https://hiukim.github.io/mind-ar-js-doc/quick-start/tracking-config/).

Se añadieron pruebas con la misma implementación Three r158 de A-Frame: seek hacia adelante/atrás incluso tras terminar un clip, distintos nombres/duraciones, modelos estáticos, encuadre con target oculto, límites de zoom, limpieza de acciones y cancelación de gestos. Esto no sustituye las pruebas de cámara en terreno.

Verificación local: **55 pruebas aprobadas**, ESLint limpio y build de producción terminado. Typecheck terminó sin errores de tipos, manteniendo el aviso previo del plugin `vue-router/volar/sfc-route-blocks`. El build conserva los avisos previos de dependencias/Nitro en Windows. No se probaron cámara ni FPS reales desde este entorno.

## Publicación sin romper el modo offline

1. Si MySQL ya tiene estaciones, el seed no modifica ninguna. Publicar nombres/URLs desde el CMS con `versionContenido` mayor a la almacenada. El `1` del catálogo es solo la versión inicial.
2. No sobrescribir archivos existentes en R2: usar nombres nuevos por revisión, por ejemplo `pez-secuencia-v2.glb`. Subir el número sin cambiar la URL no invalida una respuesta `CacheFirst`.
3. Tras desplegar, actualizar la PWA fuera del visor y ejecutar **Preparar todo el recorrido** para activar el catálogo completo nuevo. No hace falta borrar el pasaporte.
4. Probar reinicio del teléfono, modo avión, secuencia 1→4, ocho hitos del pez en ambos sentidos, giro/zoom, orientación de pantalla y cámara apagada al salir/abrir trivia/bloquear pantalla. Repetir las cuatro estaciones al incorporar sus modelos.

## Tablero: lo terminado y lo pendiente

Las pruebas de escritorio y celular reportadas por el usuario respaldan los flujos funcionales anteriores. La captura del tablero no acredita todavía todas las pruebas finales.

| Sprint | Pendiente para cerrarlo |
| --- | --- |
| 3 — contenidos AR | Modelos propios 1, 2 y 4; revisar escala/orientación, hitos, textos, contraste y peso de los cuatro recursos. Los cuatro targets A4 están preparados según el usuario. |
| 5 — desafíos | Reemplazar las cuatro trivias provisionales por contenido aprobado y coherente con los temas actuales. Secuencia e insignias ya probadas por el usuario. |
| 6 — administración/privacidad | CMS de nombre/versión/URLs funcional; edición de preguntas y otras funciones del EDT aún no implementadas. «Anonimización avanzada» requiere revisión: se conservan filas demográficas individuales. Quitar UUID no prueba irreversibilidad; faltan política de grupos pequeños, conservación y validación institucional. |
| 7 — validación | Sí corresponde trabajar aquí, en paralelo al contenido pendiente. Registrar dispositivos/navegadores, FPS, tiempo de reconocimiento, memoria/batería, contraste al sol, pruebas de fallos/sincronización y auditoría de red. No marcar «Validación en terreno» como hecha por pruebas en casa. |
| 1/7 — despliegue | Coolify funciona según el usuario. Mantener pruebas de actualización de PWA, respaldos y restauración; no confundir despliegue funcional con aceptación final. |

No se realizaron cambios remotos en MySQL, R2 ni Coolify. Esta revisión no certifica ausencia de errores en terreno ni cumplimiento legal completo.
