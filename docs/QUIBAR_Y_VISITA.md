# Retroalimentación de Román — 04-11-2026

El usuario reporta una visita a Colbún: falta profundidad educativa, exploración espacial, Quibar y señalética más pequeña. Público objetivo confirmado: **Android e iPhone**. Esto abre una iteración de mejora del Sprint 7 y trabajo de contenido del Sprint 3.

## Implementado en esta revisión

- Un dedo gira; el botón **Mover** permite desplazar con un dedo. Dos dedos desplazan por su punto medio y el pellizco cambia el zoom. En computador: arrastrar, Shift+arrastrar para mover y rueda para zoom.
- El desplazamiento es independiente del giro/zoom, conserva su proporción al cambiar la pantalla y tiene límites. **Restablecer vista** recupera posición, giro y zoom.
- Preparación de la guía sonora: `shared/narraciones.ts`, `GuiaQuibar.vue` y descarga/verificación de MP3 junto al paquete de cada estación. Workbox admite rangos de los audios previamente guardados completos.
- La guía se ofrece dentro del visor después de detectar el target. Audio voluntario con controles nativos y transcripción; se detiene al cambiar de etapa, cerrar la guía, ocultar la app, salir o abrir la trivia.
- No hay peticiones a ElevenLabs desde la PWA ni claves nuevas. Los audios se generan previamente y se publican en R2.
- Se conserva la configuración de evolución de la estación 2. Se corrigieron dos comentarios que describían anclaje al marcador/rotación Y=180° mientras el código usaba cámara/Y=0°.

**Actualización 06-11:** se incorporó el avatar 2D y el panel con texto en perspectiva; ver [Quibar y visor móvil](./QUIBAR_UI_Y_AUDIO.md). El registro de narraciones sigue vacío hasta incorporar MP3 reales; mientras tanto se muestra una guía de uso solo con texto. No se editaron los archivos de `Colbun Models` ni se publicaron recursos remotos.

Verificación: 57 pruebas aprobadas, ESLint limpio y build de producción correcto. Typecheck terminó sin errores de tipos con el aviso previo del plugin Volar. Se mantienen avisos previos de Nitro/dependencias en Windows. No se verificaron gestos en teléfonos físicos, reproducción de una voz real ni los nuevos QR en esta revisión.

## Suelo real: decisión técnica

MindAR mantiene una pose respecto a una imagen mientras consigue rastrearla. El modo cámara del prototipo reconoce una vez y permite explorar el objeto frente a la pantalla; mover físicamente el teléfono no equivale a caminar alrededor de un objeto colocado en el suelo.

Para esa experiencia se necesita seguimiento del mundo: una modalidad WebXR `immersive-ar`, detección de superficies (`hit-test`), colocación y gestión de pérdida de seguimiento/recolocación. En Android requiere dispositivo compatible, servicios ARCore y navegador adecuado. Safari en iPhone no ofrece la misma disponibilidad de WebXR según los datos actuales de MDN. Por ello el modo táctil es la base común; **no se ha implementado ni validado SLAM en esta entrega**. Una futura modalidad de suelo debe comprobar soporte en tiempo de ejecución y conservar esta alternativa. Detener MindAR no crea un anclaje espacial.

Fuentes: [requisitos ARCore/WebXR](https://developers.google.com/ar/develop/webxr/requirements), [compatibilidad MDN de XRSystem](https://github.com/mdn/browser-compat-data/blob/main/api/XRSystem.json), [detección de soporte](https://developer.mozilla.org/en-US/docs/Web/API/XRSystem/isSessionSupported).

## Quibar: voz, presencia y archivos

Recomendación: guía contextual por estación, con introducción breve y explicaciones por etapa. Una representación 2D limpia puede acompañar el panel sin ocupar el espacio del modelo; la versión 3D requiere un GLB propio y pruebas de rendimiento. Evitar un personaje flotante permanente en todas las pantallas y no tapar el contenido ni iniciar sonido automáticamente.

Prompt para **Voice Design** (describe la voz; no es el guion que debe recitar):

> Español nativo de Chile, con pronunciación clara y comprensible para toda Latinoamérica. Voz masculina de adulto joven, entre 25 y 35 años. Calidad de estudio. Personaje: Quibar, un zorro explorador y guía de naturaleza para familias. Personalidad cálida, curiosa y cercana; entusiasmo tranquilo. Timbre medio, amable y ligeramente juguetón, con dicción precisa. Ritmo moderado, pausas breves para observar y énfasis natural en palabras importantes. Debe sonar como un guía que conversa con el visitante, sin caricaturizar el habla chilena ni exagerar el tono infantil.

Texto de prueba:

> ¡Hola! Soy Quibar y voy a acompañarte por Angostura. En este recorrido exploraremos el agua, la vida y los peces de la cuenca del Biobío. Puedes girar el modelo, acercarlo y moverlo para descubrir sus detalles. ¿Comenzamos? Mira con atención: cada estación tiene algo nuevo para observar.

Elegir una voz, guardarla y reutilizarla para todas las piezas. Comparar el resultado real: el prompt no garantiza el dialecto. Generar clips de aproximadamente 20–35 segundos, uno por idea o etapa, con el mismo texto escrito en la interfaz. Exportar MP3 sin música de fondo que dificulte comprender la explicación. Revisar pronunciación de Quibar, Angostura y Biobío con Román antes de producir toda la serie. [Guía oficial de Voice Design](https://elevenlabs.io/docs/eleven-creative/voices/voice-design).

### Activación cuando estén listos

1. Revisar el guion con Román y generar el MP3. Publicarlo con nombre inmutable en R2, por ejemplo `/ar/audio/quibar-e2-intro-v1.mp3`. Es un ejemplo de nombre, **no un archivo que ya exista**. Servir como `audio/mpeg`, permitir GET/HEAD y Range desde la PWA.
2. Añadir su entrada en `narracionesQuibar` dentro de `shared/narraciones.ts`. La URL de GLB debe coincidir exactamente con el catálogo publicado que verá el usuario. Ejemplo para completar después de subir el archivo:

```ts
Object.freeze({
  id: 'e2-intro-v1',
  estacionId: 2,
  urlGlb: 'https://assets.ambidiestro.dev/ar/estacion2_evolucion.glb',
  titulo: 'Agua, origen de la vida',
  transcripcion: 'Sustituir por el guion aprobado, idéntico al audio.',
  urlAudio: 'https://assets.ambidiestro.dev/ar/audio/quibar-e2-intro-v1.mp3'
})
```

3. Para una explicación de un hito, añadir `etapa: 0` para el primero, `1` para el segundo, etc. Una pieza específica sustituye la introducción en ese hito. No registrar dos piezas para la misma etapa. Un modelo diferente no hereda automáticamente guiones del anterior.
4. Redesplegar, aceptar la actualización fuera del visor y usar **Preparar todo el recorrido**. La estimación de espacio incluye los audios; no se marca completo el paquete si falta alguno de los MP3 configurados. El CMS actual solo edita nombre/versión/GLB/MIND; las narraciones se publican con el código, sin migración de MySQL en esta entrega.
5. En modo avión, reproducir, pausar y avanzar dentro del audio. Probar cambio de etapa, trivia, bloqueo del teléfono y regreso. Verificar que nunca quedan dos audios sonando. Una visita inicial sin descargas previas sigue necesitando conexión.

## Modelos: qué mejorar antes de añadir más geometría

Se revisó `estacion2/salida_8_etapas/revision.png`: la composición contiene varias figuras estilizadas y rótulos que compiten en una pantalla pequeña. El registro de validación de ese recurso informa 240 s y 3.682.840 bytes; eso no acredita comprensión educativa ni rendimiento móvil.

- Para cada etapa: una idea central, una figura/detalle resaltado, una explicación de Quibar y una pregunta de observación. El texto extenso debe estar en HTML accesible y legible, no depender de letras pequeñas dentro del GLB.
- Mantener las siluetas reconocibles, mejorar los detalles que explican el tema y probar la iluminación/contraste reales. Más polígonos por sí solos no solucionan la falta de información.
- Revisar el contenido científico antes de grabar: el título «Primeros Reptiles (Dimetrodon)» necesita revisión; Dimetrodon es un sinápsido no mamífero. El GLB también contiene rótulos, por lo que corregir solo el catálogo dejaría incoherencias. [Museo de Historia Natural de Harvard](https://whatsinaname.hmnh.harvard.edu/dimetrodon).
- Aprobar primero un guion y una etapa visual con Román, después extender el criterio a las demás. La revisión de modelos/guiones sigue pendiente; el avatar 2D se incorporó el 06-11.

## QR y targets de 10 × 10 cm

Abrir una URL con un QR y reconocer una imagen para AR son funciones distintas. **El visor actual usa MindAR; no decodifica el contenido del QR.** Un QR puede ensayarse como imagen-target, pero no basta con que abra correctamente la web para demostrar reconocimiento AR estable.

- Si solo reduces la misma imagen conservando proporciones, el tamaño físico no obliga por sí solo a recompilar el `.mind`. Si cambias el dibujo por un QR o un diseño nuevo, compilar esa imagen nueva; cada estación sigue necesitando su propio `.mind` con un target, índice 0.
- Preferencia para probar: tarjeta de 10 × 10 cm con QR legible, margen blanco y una ilustración asimétrica distintiva por estación. No invadir la zona de silencio del QR: al menos cuatro módulos por lado. El conjunto puede servir como imagen para MindAR.
- Si se quiere **solo QR**, una alternativa es un lector QR local que verifique la URL y active el visor. Sería otro flujo de detección y habría que incluir su motor offline. Tampoco proporcionaría SLAM ni anclaje al suelo.
- Abrir la URL desde la cámara del teléfono no concede automáticamente permiso de cámara a la web. Con el flujo actual se abre la página y luego se reconoce el target dentro del visor. La ruta directa conserva el bloqueo secuencial del pasaporte.
- Probar los cuatro impresos en Android e iPhone, con luz solar/sombra, diferentes ángulos y distancias; medir tiempos y falsos positivos entre estaciones. Usar soporte mate y no deformar la imagen para hacerla cuadrada.
- No sustituir aún las URLs MIND: faltan los cuatro archivos gráficos nuevos para comprobarlos y compilarlos. Publicar posteriormente nombres nuevos y aumentar `versionContenido` en el CMS; después descargar el recorrido actualizado.

Fuentes: [compilación MindAR](https://hiukim.github.io/mind-ar-js-doc/quick-start/compile/), [márgenes del QR — DENSO WAVE](https://www.qrcode.com/en/howto/code.html).
