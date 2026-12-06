# Pruebas y evidencias para la Evaluación 4 de Ingeniería de Software

La prueba física debe hacerse sobre la versión publicada que incluya el acceso «No puedo escanear · Ver en 3D». La copia local del código no actualiza automáticamente el sitio de Coolify. Registra el commit desplegado, no solo el nombre v2.6.

## Carpeta que se adjunta con el informe

Crea `Evidencias_Eva4` junto al Word/PDF de entrega. Guarda allí los archivos siguientes. El video puede dividirse por estación si es muy largo; conserva el inicio donde se ve el modo avión y muestra de nuevo la conexión desactivada en cada fragmento.

| Archivo | Qué demuestra |
| --- | --- |
| `00_ficha_prueba.txt` | Fecha, responsable, modelo, sistema operativo, navegador y versiones, commit desplegado, resultado e incidencias. |
| `01_descargas.png` | Cuatro estaciones guardadas y comprobadas. |
| `02_recorrido_offline.mp4` | Modo avión, Wi-Fi apagado y las cuatro estaciones del recorrido guiado, incluyendo desafíos. |
| `03_pasaporte_reabierto.png` | Cuatro insignias después de cerrar y reabrir la PWA sin conexión. |
| `04_sin_qr.mp4` | Entrada sin reconocer un QR, visor 3D, etapas, narración y desafío en modo guiado. |
| `05_modo_libre.mp4` | Cambio de estación sin completar desafíos; el pasaporte no cambia. |
| `06_eventos_antes.json` | Identificadores de los eventos pendientes antes de recuperar internet. |
| `07_mysql.png` | Esos mismos identificadores registrados una sola vez en MySQL. |
| `08_eventos_despues.json` | La cola local ya no contiene los identificadores confirmados. |

En el informe se incorporan las capturas 01, 03 y 07 y fotogramas de los videos. Cita sus nombres en la tabla de resultados. Adjunta los videos originales como evidencia complementaria; no basta con una captura de su icono. No incluyas credenciales ni datos de otras personas. El pasaporte local no acredita una ubicación física.

## Paso a paso en el celular

1. Anota los datos de `00_ficha_prueba.txt`. Usa la PWA instalada o el mismo navegador durante toda la prueba; evita el modo incógnito.
2. Con internet, abre el sitio, acepta la actualización si aparece y vuelve a abrirlo. Comprueba que existe el botón «No puedo escanear · Ver en 3D» al abrir una estación. Así verificas que recibiste la corrección.
3. En **Descargas**, pulsa **Preparar todo el recorrido** o **Buscar actualizaciones**. Espera y pulsa **Comprobar descargas**. Debe indicar cuatro estaciones guardadas. Toma `01_descargas.png`.
4. Si necesitas empezar de cero, captura primero tu pasaporte y después usa **Pasaporte → Reiniciar pasaporte → Sí, reiniciar**. Se borran tus visitas e insignias locales; se conservan los eventos pendientes. No borres los datos del sitio ni la caché.
5. Inicia la grabación. Activa modo avión y apaga además Wi-Fi. Muéstralo: algunos teléfonos conservan Wi-Fi al activar modo avión.
6. En modo guiado, abre estación 1, inicia la cámara y reconoce su QR. Comprueba el modelo, al menos dos etapas, la voz y **Texto**, pausa/reanudación y la ficha informativa. Responde su desafío y continúa hasta completar las estaciones 2, 3 y 4.
7. En una estación cambia a inglés: revisa interfaz, audio y transcripción; vuelve a español. Si el navegador bloquea la reproducción automática, toca reproducir y anota ese comportamiento.
8. Muestra las cuatro insignias. Cierra la PWA desde las aplicaciones recientes y vuelve a abrirla desde su icono, todavía sin conexión. Comprueba el pasaporte y abre nuevamente una estación. Guarda `03_pasaporte_reabierto.png`.
9. Antes de reconectar, conserva los identificadores pendientes como se explica abajo. La grabación del celular prueba el flujo; esta captura de IndexedDB permite relacionarlo con MySQL.
10. Recupera conexión, vuelve a la PWA y mantenla visible. La sincronización se comprueba periódicamente cada 30 segundos; después de errores previos puede esperar hasta cinco minutos. No declares un fallo solo porque no envió inmediatamente.
11. Comprueba desde el computador los eventos en MySQL y la cola local. Una fila por cada `eventId`, aunque la app reintente, es el resultado esperado. El número de eventos depende de las respuestas realizadas; no asumas que siempre serán ocho.

## Prueba del plan B (QR ausente o ilegible)

1. Mantén los QR fuera de la cámara **desde antes de entrar** a la estación. No sirve reconocerlo primero y después apartarlo.
2. Entra en una estación habilitada del modo guiado y pulsa **No puedo escanear · Ver en 3D** sin iniciar la cámara. Debe aparecer el modelo, sin solicitar permiso de cámara.
3. Cambia etapas, gira y acerca el modelo, reproduce/pausa Quibar y abre la transcripción. En **Opciones**, comprueba que puedes responder el desafío. El acceso manual registra exploración, no una detección de QR.
4. Prueba también denegar el permiso al iniciar cámara y después entrar en 3D. Debe permitir recuperarte del error.
5. En modo libre, usa el mismo botón y elige estaciones 4, 2 y 1 con **Cambiar estación**. Comprueba que el pasaporte permanece igual. Prueba **Volver a escanear QR** para regresar a la cámara.
6. Repite la entrada sin QR en modo avión con los recursos ya preparados. No se promete una primera descarga sin internet ni recuperar archivos borrados del dispositivo.

## Comprobación desde el computador: IndexedDB → MySQL

En Android/Chrome puedes conectar el teléfono por USB y usar la inspección remota del navegador (`chrome://inspect/#devices`). Selecciona la pestaña/PWA del teléfono, no la copia del sitio abierta en el computador. Mantén Wi-Fi y datos apagados durante la captura previa; la conexión USB no requiere habilitar conexión compartida.

1. En **Application → IndexedDB → angostura-visitante-v1 → telemetria**, comprueba los registros pendientes. Para exportarlos abre Console y ejecuta el contenido de `exportar-evidencias-locales.js`; es una lectura local, no envía ni modifica registros. Guarda el JSON como `06_eventos_antes.json` y conserva el SQL que descarga.
2. Recupera internet en el celular y deja visible la PWA.
3. En phpMyAdmin selecciona **sistemapwa** (o la base realmente configurada para ese despliegue), abre **SQL** y ejecuta el archivo generado. Comprueba también el resultado de `SELECT DATABASE()`; no ejecutes la consulta desde `information_schema`.
4. Debe aparecer cada identificador de la exportación previa una sola vez. Toma `07_mysql.png`. Abre la app otra vez, espera y repite la misma consulta: la cantidad para esos IDs no debe aumentar.
5. Exporta nuevamente desde el teléfono y guarda `08_eventos_despues.json`. Los IDs confirmados deben haber desaparecido de su cola. Conserva ambos archivos: el servidor no recibe el UUID del pasaporte y no puedes relacionar la prueba buscando ese UUID en MySQL.

Esta comprobación utiliza eventos reales del recorrido. El ensayo formal de reenvío de 100 eventos del caso CP-SYNC-02 es distinto: debe hacerse en una base de prueba y registrarse aparte. No se considera ejecutado por completar el recorrido.

## Resultado y entrega

Por cada caso registra **aprobado**, **fallido** o **pendiente**, resultado observado, fecha y archivo de evidencia. Si falla algo, conserva la grabación e indica la estación y el paso. Las comprobaciones de iOS ya fueron reportadas por el equipo, pero no se inventarán capturas ni versiones de equipos que no estén documentadas.

Entrega el informe actualizado junto con `Evidencias_Eva4`. Los documentos preparados localmente están en `output/eva4-is`, una carpeta ignorada por Git: debes adjuntarlos por separado del ZIP de GitHub. Los scripts, esta guía y el código sí forman parte del repositorio cuando los incluyas en tu commit.
