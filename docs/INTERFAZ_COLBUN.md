# Interfaz Colbún y lectura de modelos

## Identidad visual

Referencia: Manual de marca Colbún 2023 entregado con el proyecto, páginas 9, 14–18 y 20–23. El logo de `public/brand/colbun.png` procede de la versión para espacios pequeños de la página 15, sin redibujarlo ni deformarlo. Se presenta junto al título Angostura AR, sobre blanco con espacio alrededor, también en tema oscuro.

La paleta usa azul `#00B2E6`, verde `#8BBB2F`, naranja `#FF8031` y gris `#706F6F`. Los botones con texto blanco usan una variante azul más oscura para mejorar el contraste; los acentos conservan los colores del manual. Arial es la alternativa de sistema contemplada por el manual y evita descargar fuentes para el recorrido offline. La preferencia claro/oscuro se guarda mediante el sistema de temas de Nuxt.

## Flujo del visor

1. Al reconocer el target, continúa el recorrido con modelo y voz sincronizados.
2. Quibar habla y gesticula sin abrir la transcripción. **Texto** permite leerla y cerrarla sin cortar el audio. El volumen sigue disponible.
3. El punto **i** sigue una parte del modelo correspondiente a la etapa activa. Se actualiza al girar, mover, acercar o animar el objeto. Se oculta cuando esa parte no está visible o queda fuera de la pantalla; **Info** ofrece el mismo acceso desde los controles.
4. Abrir información pausa modelo y voz. La ficha es un modal centrado, con contenido desplazable, cierre con Escape y foco de teclado contenido. **Continuar exploración** reanuda ambos; cerrar conserva la pausa. El tamaño del área AR no cambia.
5. Las flechas cambian de etapa, cierran la ficha anterior y mantienen el funcionamiento de la secuencia. La espera al final de cada etapa por una voz más larga sigue vigente.

Los controles ocupan una franja estable debajo de la cámara. En notebook y horizontal se distribuyen en una fila; en móvil, en dos filas compactas. Información, transcripción, volumen y opciones abren modales independientes: ninguno se inserta en la franja ni reduce la ventana AR. Se mantiene la confirmación de salida y el acceso al desafío. El control VR de A-Frame está desactivado mediante `xr-mode-ui`, correspondiente a la versión instalada.

## Modelos y contenido

Se ocultan solo los grupos de carteles identificados en los cuatro GLB suministrados. Los nodos, las pistas de animación y los archivos almacenados en R2 no se eliminan ni se reescriben. Los modelos desconocidos conservan sus textos y disponen de la ficha mediante **Info**; sus puntos requieren configurar los nombres de los nodos correspondientes en `lib/ar/informacion.ts`.

Las fichas usan los textos revisados de `contenido/quibar/guiones-v3.json`, sin etiquetas de emoción. Son independientes del catálogo de audio: esta modificación no declara MP3 nuevos ni impide las descargas por audios todavía no publicados.

El logo y el contenido se empaquetan con la aplicación. No se añaden peticiones de cámara a servicios externos.

## Comprobación antes de la entrega en terreno

- Actualizar la PWA después del despliegue y preparar el recorrido.
- Probar claro/oscuro, orientación vertical/horizontal y letra ampliada.
- Comprobar las cuatro estaciones: punto en el modelo, ficha de la etapa, pausa y continuación, flechas y desafío.
- Probar **Texto** con voz activa y confirmar que cerrarlo no detenga la narración.
- Repetir sin conexión en Android y en iPhone. Las pruebas automatizadas con cámara simulada no certifican el seguimiento de los marcadores ni el comportamiento real de audio en Safari.

## Rediseño del 15 de noviembre de 2026

Se revisaron fotogramas de `inicio.mp4` y `visor.mp4` proporcionados por el usuario. Se observó expansión del panel inferior al abrir fichas y transcripciones, doble desplazamiento y una reducción importante del modelo visible. La nueva distribución mantiene estable el área AR en estas acciones.

- Inicio: ilustración propia de una cuenca (esquemática, no mapa del parque), ruta de cuatro pasos y tarjetas con estado real.
- Cabecera: logo Colbún contiguo al nombre y cambio de tema. En móvil, navegación inferior entre Explorar, Descargas y Mi pasaporte.
- Descargas: estado por estación y por archivos, espacio estimado solo cuando lo informa el navegador y acceso condicionado a la verificación existente. No se inventan velocidades, tamaños ni capacidad.
- Pasaporte: portada, porcentaje real, visitas, sellos obtenidos y pendientes. Reiniciar requiere confirmar. No añade puntos, títulos oficiales, certificados ni identificadores públicos.
- Las insignias mantienen los nombres y las preguntas provisionales de `shared/desafios.ts`; este rediseño no modifica las reglas ni presenta contenido provisional como validado por el parque.

La validación de interfaz usa una cámara simulada y el GLB real, con audio de prueba. Se comprueba la estabilidad del tamaño de la cámara al abrir modales, pausa/continuación, navegación de etapas, volumen, foco, Escape y salida con desafío pendiente. Las comprobaciones físicas en Android/iPhone siguen siendo necesarias tras desplegar.

Validación final: 63 pruebas automatizadas aprobadas; revisión de interfaz en 320, 393, 800 y 1366 píxeles sin errores de aplicación. El paquete de producción se generó en una carpeta temporal porque Windows bloqueó la carpeta .output habitual. Los 72 iconos de la interfaz se incluyen en el paquete local mediante el escaneo de app y shared, para evitar depender de la API de iconos sin conexión.

## Ajustes para los QR del 24 de noviembre de 2026

- Después del primer reconocimiento, **Fijo en pantalla / Seguir QR** permite cambiar de anclaje conservando la etapa, el tiempo de animación y la pausa. Fijo en pantalla permite apartar la cámara; no representa un anclaje al suelo mediante SLAM.
- El seguimiento usa `filterMinCF: 0.001`, `filterBeta: 100`, `warmupTolerance: 3` y `missTolerance: 8`, además de interpolación de posición y rotación. Conserva la última pose durante 1,2 segundos de pérdida y después pausa hasta recuperar el QR. Esa retención no calcula una posición real cuando el QR deja de verse. Los valores se deben confirmar con los impresos y teléfonos reales.
- El catálogo usa `targets_estacion1_qr.mind` a `targets_estacion4_qr.mind`, versión de contenido 2. Se migran solo las cuatro URLs antiguas conocidas al leer catálogos locales o publicados; las URLs personalizadas del CMS se conservan. No se modifica MySQL.
- El QR de instalación debe dirigir a **https://web2.ambidiestro.dev/descargas**. La tarjeta inicial explica cómo instalar en Android/iPhone y recuerda preparar el recorrido. Los cuatro QR de estación mantienen las rutas `/estacion/1` a `/estacion/4`.
- Inicio: jerarquía y acentos de color consistentes. Privacidad: descripción de cámara, almacenamiento local, telemetría y formulario opcional ajustada al funcionamiento implementado, en español e inglés. El correo existente se conserva por indicación del usuario, pero su autorización aún no está confirmada.

Antes de presentar: desplegar los cambios, actualizar la PWA y pulsar **Preparar todo el recorrido** con conexión para guardar los nuevos targets. Comprobar en cada QR impreso la detección, los dos anclajes, la pérdida breve y la recuperación; después repetir en modo avión. La revisión automatizada con cámara simulada no valida la calidad de reconocimiento ni el jitter en terreno.

Referencia de ajustes: [configuración oficial de MindAR](https://hiukim.github.io/mind-ar-js-doc/quick-start/tracking-config/).

## Detalles interactivos y continuidad de narración

La etiqueta de cada etapa se coloca fuera de la silueta del modelo y se conecta mediante una línea y un punto pequeño. Si no hay espacio libre, se conserva únicamente el acceso de información en la cabecera. Tocar la parte activa abre su ficha; arrastrar, cancelar y pellizcar no abren fichas. Cada etapa ofrece una invitación de observación en español/inglés y permite señalar su parte mediante un cambio temporal de color, reversible y sin alterar los materiales originales del GLB.

Las pistas de gotas, granizo, flujos y huesos de los peces tienen un reproductor independiente, que continúa mientras la narración mantiene el reloj educativo en la etapa actual. Ambos respetan la pausa maestra, los saltos, la salida y la pérdida del QR. No se repiten las transiciones de aparición ni se reinicia el audio. Granizo y aporte subterráneo esperan antes del fotograma que los oculta. Evolución y anatomía conservan las revelaciones que contienen sus GLB y añaden interacciones de observación; no se inventan animaciones anatómicas ausentes.

El seguimiento reduce `filterBeta` a 50 y aplica una zona de tolerancia para variaciones pequeñas de posición/rotación. El suavizado se adapta al movimiento para reducir el retraso al desplazar el teléfono. Esto necesita comprobación en los QR impresos y no elimina las limitaciones del seguimiento por imagen.

Validación de esta revisión: 80 pruebas aprobadas, comprobación de tipos y compilación de producción completadas. Los cuatro GLB se revisaron en navegador con cámara simulada a 320, 393 y 800 píxeles, incluyendo fichas, resaltado y español/inglés. Con los GLB reales de agua y peces se verificó que sus pistas de movimiento seguían cambiando tras 35 segundos de espera sin avanzar a otra etapa. Las pruebas físicas de jitter quedan pendientes.
