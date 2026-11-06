# Quibar y visor móvil · 06-11-2026

## Cambios

- Avatar 2D ilustrado basado en la fotografía de Quibar. Archivo transparente `public/images/quibar-v1.png` (1,27 MiB), dentro del precache de la PWA. No requiere GLB ni servicio de IA en el teléfono.
- Barra inferior: flechas de etapa y **Quibar / Menú / Salir**. Menú desplegable con Girar/Mover, Restablecer vista, Responder desafío y Reiniciar cámara. Se quitaron −/+; se mantiene el zoom con pellizco/rueda.
- Diálogo con texto ascendente inclinado, pausa, repetición y alternativa Texto fijo. No reproduce sonido ni mueve texto automáticamente. La preferencia de movimiento reducido selecciona lectura fija.
- El desplazamiento sigue `currentTime / duration`, también al pausar o buscar. Es sincronización del relato completo, **no alineación palabra por palabra**. Detiene la voz al cambiar de etapa, cerrar, salir o abrir el desafío; pausa al ocultarse la página. Texto fijo no necesita animación por fotogramas.
- Quibar aparece tras detectar el target en cualquiera de las cuatro estaciones. Sin narración configurada muestra instrucciones de uso; no simula voz ni añade información científica provisional.

## Tus MP3

1. Descarga los audios en `contenido/quibar/audios/`. Conserva también la transcripción exacta.
2. Sube cada MP3 a R2: `ar/audio/quibar-e1-intro-v1.mp3`, etc. Son nombres propuestos; esta entrega no publica audios. Mantén CORS GET/HEAD y Range desde tu dominio y `Content-Type: audio/mpeg`.
3. En `shared/narraciones.ts`, añade una entrada al arreglo `narracionesQuibar` por introducción o etapa:

```ts
Object.freeze({
  id: 'e1-intro-v1',
  estacionId: 1,
  urlGlb: 'URL EXACTA DEL GLB ACTIVO EN TU CATÁLOGO',
  titulo: 'Ciclo del agua',
  transcripcion: 'Aquí va el mismo texto que dice el MP3.\n\nSepara los párrafos con dos saltos.',
  urlAudio: 'https://assets.ambidiestro.dev/ar/audio/quibar-e1-intro-v1.mp3'
})
```

Omitir `etapa` ofrece la introducción; `etapa: 0` es la primera explicación, `etapa: 1` la segunda. La explicación de una etapa sustituye la introducción cuando existe. El GLB debe coincidir exactamente para que un catálogo offline antiguo no reproduzca un guion equivocado. El CMS actual no edita audio ni guiones.

4. Despliega y acepta la actualización de la PWA fuera del visor. **Preparar todo el recorrido** guarda los audios configurados. No sobrescribas un MP3 publicado: usa `v2` y actualiza su URL para evitar que CacheFirst conserve el anterior.
5. Prueba los MP3 reales en Android e iPhone: modo avión, pausa/búsqueda, cerrar guía, cambiar hito, abrir desafío y bloquear la pantalla. Esta entrega no contiene tus grabaciones.

## Comprobación

La vista de prueba usa componentes reales con estado de estación simulado, sin cámara/BD. No sustituye pruebas del visor y audio en teléfonos físicos. Resultados finales en ESTADO_PROYECTO.md.

Referencias: [diálogo modal nativo](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal), [movimiento reducido](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion).

## Imagen generada

Herramienta integrada de generación de imágenes; referencia `C:/Users/manto/Downloads/15.jpeg`. Original conservado y copia en `public/images/quibar-v1.png`. No se empleó CLI ni API key del usuario.

Prompt:

> Use case: illustration-story. Create ONE production-ready transparent PNG mascot for a Chilean nature education mobile WebAR app. Reference image: the supplied photograph shows the existing character Quibar; use it only as identity and outfit reference, not as a photographed cardboard object. Redraw Quibar as a polished 2D storybook/cartoon explorer with restrained chibi proportions, clean confident outlines, simple soft cel shading, legible at small mobile sizes. Preserve the recognizable orange fox-like face, big turquoise-blue eyes, friendly small smile, pointy ears, large tan/brown ranger hat with a dark band, yellow-green explorer vest, navy shorts, small neck camera, hiking boots and orange tail. Full body, front-facing with slight natural three-quarter stance, one open hand raised in a welcoming wave, other arm relaxed. Warm approachable educational guide for families. Center the single character with very tight but safe transparent padding, keep the entire hat/ears/tail/feet visible. No walking stick (simplify silhouette for small sizes). Hat blank with no lettering or logos. Isolated on a truly transparent alpha background, no white sticker border, no scenery, no floor, no shadow rectangle, no text, no watermark, no UI. Clean 2D illustrated asset, not photorealistic, not a 3D render, not pixel art.
