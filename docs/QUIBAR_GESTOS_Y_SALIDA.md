# Quibar con gestos y salida guiada · 06-11-2026

Actualización 07-11-2026: la interfaz de esta entrega inicial fue sustituida por la [burbuja lateral plana con teleprompter, autoplay por etapa y volumen](./QUIBAR_UI_Y_AUDIO.md). Las capturas de esta página documentan la versión anterior. La lógica de salida guiada se mantiene.

## Comportamiento

- Quibar se coloca sobre la barra inferior. Tocar al personaje o el botón Quibar abre una burbuja encima, sin oscurecer ni bloquear toda la cámara.
- Cuatro poses: reposo, boca abierta, gesto expresivo y parpadeo. Se alternan con el reloj del relato; el cuerpo acompaña con un movimiento pequeño. No es sincronización de fonemas ni análisis del micrófono. No requiere vídeo, otra librería o un servicio remoto.
- El audio real dirige texto y gestos mediante su `currentTime`. Pausa, espera de datos, búsqueda y fin detienen los gestos. Cerrar, Menú, cambiar etapa o salir detiene y reinicia el relato. Sin MP3, **Animar** permite probar el efecto con instrucciones de uso.
- La preferencia de movimiento reducido inicia la guía fija; activar Perspectiva permite expresamente el efecto. La burbuja conserva Texto fijo y controles accesibles.
- **Salir** consulta la insignia correspondiente al desafío actual: si existe, sale directamente. Si falta, ofrece Responder desafío, Seguir explorando y Salir de todos modos. Una respuesta incorrecta no completa el desafío.
- Seguir explorando/Escape conserva el visor. La cámara se libera al salir realmente o abrir la trivia, mediante el desmontaje existente. Si todavía no se escaneó el target, se explica el requisito y no se permite responder.

## Archivos

`GuiaQuibar.vue` integra la burbuja y el atlas; `ControlesAr.vue` coordina Menú y salida; `SalidaEstacion.vue` presenta el aviso. La ruta lee el pasaporte y `shared/progreso.ts` comparte la comprobación de insignia con Desafio.vue.

Asset final: `public/images/quibar-gestos-v1.png`, PNG RGBA 1024×1536, atlas 2×2. Transparencia comprobada (55 % de píxeles totalmente transparentes), tamaño 1.927.342 bytes. La imagen estática anterior se conserva pero ya no ocupa espacio del precache.

El usuario añadió durante esta revisión la introducción de estación 1 en narraciones.ts; se conserva su entrada. Está asociada a `pez_secuencia_educativa.glb`: debe coincidir con la URL del catálogo activo para reproducirse. Falta validar el MP3 real y completar las demás estaciones siguiendo [la guía de audio](./QUIBAR_UI_Y_AUDIO.md). La prueba de activación de catálogo ahora prepara también los audios configurados. No hay cambios de API, MySQL ni R2 en esta entrega.

## Verificación

61 pruebas unitarias/integración aprobadas; lint y tipos sin errores. Navegador en 390×844 y 320×568 con los componentes reales y datos simulados, sin cámara ni BD. Se comprobaron las alternativas de salida, bloqueo de trivia sin visita, gestos, pausa, Menú, Escape y cambio de etapa. Capturas: `docs/evidencia/quibar-burbuja.jpg` y `salida-desafio-pendiente.jpg`. Falta probar la voz real en Android/iPhone tras desplegar.

Eventos de audio: [playing](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/playing_event) reanuda tras una pausa/espera; [waiting](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/waiting_event) suspende el movimiento cuando falta información para reproducir.

## Generación de poses

Herramienta integrada de imágenes, sin CLI ni claves del usuario. Referencia: `public/images/quibar-v1.png`. Originales conservados; copia final en el proyecto.

Prompt inicial:

> Use case: illustration-story, production 2D animation sprite atlas. Use the reference image as the exact identity/style reference for Quibar, the orange explorer fox mascot. Create ONE transparent PNG SPRITE SHEET, portrait 1024x1536, with an EXACT 2-column by 2-row uniform grid (each cell 512x768), no gutters, no labels, no borders. Four full-body animation frames of the SAME character, same hat, eyes, green vest, camera, navy shorts, boots, tail, identical scale, head position and fixed feet baseline in each cell. Each character stays entirely within its own cell, centered at x=256 within its cell, boots baseline y=730 within its cell, hat top y=45; leave transparent breathing room around edges. Top left: relaxed welcoming pose, mouth CLOSED small smile, hand slightly raised palm up. Top right: explaining with mouth SMALL OPEN visibly dark inside, hand held palm up. Bottom left: explaining enthusiastically with mouth WIDER OPEN, eyebrows slightly raised, same hand raised a little higher as a presenting gesture. Bottom right: same relaxed pose as top left, eyes CLOSED in a brief friendly blink, mouth closed smile. The mouth changes must be unmistakable even at 110px sprite height. Preserve identity and consistent size in all four cells; no drifting face/outfit/feet. All frames front-facing, clean soft 2D cel shading, the same warm illustrated style as reference. This is a technical sprite atlas, not a storyboard or poster. Truly transparent alpha backdrop, no ground, shadows, text, logos, or watermarks.

Ajuste de fondo:

> Edit this exact sprite atlas. Remove ONLY the entire brown gradient/background, ALL glow and all drop shadows, replacing everything outside the four fox characters with TRUE fully transparent alpha pixels. This is a background-removal operation for a mobile overlay, not a new illustration. Preserve every character pixel, facial expression, pose, costume, exact scale, alignment and exact 2x2 grid positions. Keep the exact original canvas dimensions 1024x1536; do not crop or move frames. The spaces between and surrounding all characters must be fully transparent, including gaps around arms and tails. No colored backdrop, no glow, no shadows, no grid lines, no white outlines. Keep mouths and eyes as they are. Output a real transparent PNG sprite atlas.

