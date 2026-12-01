# Recorrido libre y modelos revisados

> Antecedente de implementación del 27/11. El presentador SVG descrito aquí fue reemplazado el 30/11 por el atlas de cuerpo completo `quibar-completo-v4.png`. Para el estado de entrega, consultar el README y `docs/entrega/Informe_Final_Angostura_AR.pdf`.

## Uso

En Inicio, «Comenzar a explorar» o «Explorar» en cualquier tarjeta abre la elección de recorrido. Guiado conserva la secuencia, los desafíos y el pasaporte. Libre abre `/explorar`: se preparan los cuatro paquetes y se inicia una sola cámara. Al encuadrar otro QR cambia la estación, sin otorgar visitas ni insignias del recorrido guiado. Reencontrar el mismo QR conserva su etapa. Salir detiene la cámara.

Los cuatro `.mind` individuales se combinan en memoria con el Compiler de MindAR 1.2.5. No hay que subir un quinto archivo `.mind`. Solo hay un controlador de reconocimiento, un vídeo y un modelo activo. El cambio espera una detección sostenida de 250 ms, cancela cargas anteriores y libera el modelo sustituido. Continúan disponibles «Fijo en pantalla» y «Seguir QR».

## Modelos inspeccionados

Se descargaron los GLB publicados en R2, se inspeccionaron nodos, claves de animación y metadatos, y se revisaron las escenas en el visor. E2: 19.000.244 bytes, clip «Historia de la vida», duración 100 s. E3: 28.971.548 bytes, clip «Pez_Nado_Continuo», duración 240 s.

| Etapa visible | E2: segundo / figura | E3: segundo / contenido |
|---|---|---|
| 1 | 0 / Trilobite | 0 / Pez solo |
| 2 | 10 / Vertebrado marino primitivo | 30 / Rostro |
| 3 | 20 / Pez | 60 / Ojos |
| 4 | 30 / Tetrápodo temprano | 90 / Branquias |
| 5 | 40 / Dimetrodon | 120 / Aletas |
| 6 | 50 / Cuadrúpedo terrestre | 150 / Sistema digestivo |
| 7 | 60 / Pterosaurio | 180 / Sistema óseo |
| 8 | 70 / Tricerátops | 210 / Repaso del pez |
| 9 | 80 / Estegosaurio | — |
| 10 | 90 / Humano moderno | — |

En E2 las transformaciones ocupan aproximadamente los dos últimos segundos de cada bloque. Si la voz continúa, se espera antes de la transformación y se repite el movimiento de la figura. E3 permite repetir tramos de movimiento dentro de la etapa sin saltar la narración. Pausa y flechas siguen controlando ambos relojes.

El GLB muestra Tricerátops antes de Estegosaurio. Su orden no es una cronología estricta ni una cadena de antepasados: las fichas lo explican. No se modificaron los archivos GLB ni se inventó una identificación científica para el «Cuadrúpedo terrestre».

## Quibar

Quibar está de pie sobre el borde de la barra, dentro de una franja reservada del visor. El vídeo mantiene su tamaño y los controles permanecen estables. El encuadre fijo y las etiquetas dejan libre esa franja; en seguimiento QR se conserva el anclaje físico.

El cuerpo está articulado en SVG: ambas piernas alternan apoyo y elevación, las rodillas se flexionan y los brazos acompañan en sentido opuesto. La fase depende de la distancia recorrida, con entrada y salida suaves. En cada etapa cambia de posición antes de explicar. En relatos de más de 24 segundos puede desplazarse una vez durante un silencio medido, sin cortar una palabra. Mientras camina, el audio y el reloj 3D quedan en pausa interna; al llegar, ambos continúan. La pausa del usuario detiene también la caminata, sin reanudaciones tardías.

La boca usa la amplitud de los ocho MP3 reales, analizada localmente a 20 muestras por segundo en `shared/quibar-voz.json`. Sigue `audio.currentTime`, incluidos los tramos de inglés, los saltos y las pausas. Es animación por energía sonora, no sincronización fonética. Para un MP3 nuevo, regenerar ese archivo con `scripts/analizar-voz-quibar.cjs` indicando la carpeta de audios y la ruta a Playwright. Los tramos sin audio conservan la boca cerrada. «Animar a Quibar» y la preferencia de movimiento reducido desactivan las caminatas.

Se utilizó imagegen para las expresiones del rostro, conservando el zorro explorador original (sombrero marrón, ojos turquesa, chaleco verde y cámara). Recurso vigente: `public/images/quibar-presentador-v3.png`, 1254 × 1254, RGBA transparente. Prompt: atlas 4 × 3 con rostros de boca cerrada/abierta, parpadeo, señalar, saludar y pasos. El componente utiliza solo los rostros: los pasos ilustrados se sustituyeron por articulaciones para que participen las dos piernas. El atlas v2 ya no se incluye en la precarga offline.

## Antes de publicar

Verificación local del presentador: 99 pruebas automatizadas aprobadas, lint y comprobación de tipos sin errores (el comprobador avisa de un complemento opcional de Vue Router ausente), compilación de producción correcta. En Edge con cámara simulada y los GLB/MP3 reales se comprobaron ambas piernas, parada y reanudación durante un paseo, pausa del audio y del mixer en un silencio real, cambios rápidos de etapa e idioma, las cuatro estaciones, movimiento reducido y vistas de 320, 393, 800 y 1366 píxeles. Queda la comprobación en teléfonos físicos.

1. Revisar y subir los cambios de código; no se ha hecho commit ni despliegue desde esta tarea.
2. Después de desplegar, actualizar la PWA y preparar el recorrido nuevamente. Las rutas base de R2 siguen iguales; los GLB E2/E3 se solicitan con `?v=20261127` para separarlos de los bytes antiguos en Cache Storage y caché HTTP. Audios y QR existentes se reutilizan.
3. Generar los cuatro relatos nuevos de E2 por idioma: etapas visibles 2, 3, 6 y 8. Los TXT de `docs/quibar-estacion2-nueva/` coinciden con la transcripción salvo las etiquetas expresivas de ElevenLabs. Los seis segmentos compatibles siguen publicados; los cuatro nuevos se indican como texto disponible, sin solicitar MP3 inexistentes.
4. En Android e iPhone reales: conceder cámara, probar QR 1 → 3 → 2 → 4, cambiar anclaje, pausar/reanudar, volver del segundo plano y comprobar la salida. Preparar primero los archivos y repetir sin conexión. La cámara simulada de las comprobaciones de escritorio permite verificar el flujo, no medir la detección ni el jitter de los QR impresos.

## Fuentes para las fichas nuevas

Natural History Museum: [Stegosaurus](https://www.nhm.ac.uk/discover/dino-directory/Stegosaurus.html) y [Cretaceous Period](https://www.nhm.ac.uk/discover/the-cretaceous-period.html). El contenido observacional restante se refiere a las figuras y sus metadatos, sin asignar especies o periodos no identificados en el GLB.
