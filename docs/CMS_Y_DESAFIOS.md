# CMS de estaciones y desafíos

Entrega: 18-10-2026. Sin dependencias, variables ni migraciones nuevas.

## Uso tras desplegar

1. Abrir Administración → Gestionar estaciones. Seleccionar estación, editar nombre/URLs y publicar una versión mayor. El servidor comprueba sesión, origen, campos permitidos y versión original; una edición concurrente devuelve 409 para recargar.
2. Subir previamente los recursos a `https://assets.ambidiestro.dev/ar/`. Si cambia un archivo, usar una URL nueva (`pez-v2.glb`, `target1-v2.mind`); **no sobrescribir el archivo bajo su URL anterior**. Incrementar `versionContenido` por sí solo no invalida CacheFirst. Una URL publicada debe seguir sirviendo el mismo contenido.
3. En el teléfono, aceptar la actualización de la aplicación fuera del visor. Ir a Descargas → Preparar todo el recorrido con conexión. Consulta MySQL mediante `/api/estaciones`, descarga las versiones nuevas y activa el catálogo completo solo después de verificar los recursos. Comprobar descargas revisa el catálogo ya activo, sin pedir una actualización a MySQL.
4. Reiniciar y probar sin conexión. Escanear un target, observar el modelo y pulsar **Responder desafío**. La cámara se desmonta antes de mostrar la pregunta. Una respuesta incorrecta permite reintentar; una correcta guarda la insignia y el evento pendiente en la misma transacción IndexedDB.
5. Revisar Mi pasaporte; reabrir la app y comprobar la insignia. Recuperar conexión para sincronizar los eventos. La insignia, la respuesta corregida y el UUID permanecen locales; la telemetría sigue enviando solo estación, tipo y opción A–D con su `eventId`.

Las preguntas están en `shared/desafios.ts`: son cuatro ejemplos provisionales autorizados por el usuario. Cada pregunta tiene un id propio; cambiarlo cuando cambien opciones o respuesta correcta. Las versiones de modelos no borran las insignias. El reinicio voluntario del pasaporte sí elimina su progreso, conservando los eventos pendientes. Los pasaportes anteriores conservan visitas y respuestas; no obtienen insignias automáticamente.

## Publicación y funcionamiento offline

- PATCH `/api/admin/estaciones/:id`: `versionActual`, `versionContenido` y campos opcionales `nombre`, `urlGlb`, `urlMind`. IDs 1–4; versiones crecientes; URLs HTTPS exclusivamente de R2 `/ar/`, extensión correcta y sin parámetros. Sin cargas de archivos ni acceso de escritura a R2 desde el servidor.
- GET `/api/admin/estaciones`: catálogo para edición autenticada. GET `/api/estaciones`: catálogo público sin datos de visitantes ni cookies. Ambas respuestas HTTP evitan caché.
- El catálogo activo se conserva en `angostura-catalogo-v1`; recursos en `angostura-assets-v1`. Portada, visor y pasaporte leen el catálogo local. Una caída de MySQL no impide usar el recorrido preparado. El catálogo inicial del bundle sirve para dispositivos anteriores a esta entrega.
- Una descarga fallida o incompleta no activa el candidato ni borra los recursos anteriores. Se puede pulsar Comprobar descargas para volver a verificar el recorrido anterior. No hay borrado automático de versiones antiguas todavía: la estimación incluye los archivos existentes y detecta falta de cuota.
- La URL se valida al publicar; su disponibilidad, CORS y descarga se comprueban en el teléfono. La estructura GLB y el target único se comprueban en el visor. Publicar no certifica que el modelo o el marcador sean correctos.
- No se cambia el catálogo en mitad de un visor activo. Las preguntas se entregan con la aplicación y forman parte de su precache, por lo que no dependen de una consulta de red al responder.

## Pruebas y límites de esta entrega

- 45 pruebas automatizadas aprobadas: incluyen conflictos de publicación, validación, activación offline solo con todos los archivos, conservación del catálogo anterior, respuesta incorrecta/correcta, duplicados, compatibilidad del pasaporte y reversión de insignia si falla la cola.
- Build Nuxt, ESLint y tipos comprobados. Persiste el aviso conocido del plugin Vue Router y los avisos de Nitro en Windows; no impiden compilar.
- Pruebas HTTP del servidor compilado aprobadas con cliente de BD simulado: 401 sin sesión, 403 por origen, 400 por campos inválidos, PATCH correcto, 409 por versión obsoleta, publicación visible en el catálogo y bloqueo tras logout.
- Editor revisado en navegador: carga de estación 1, edición y publicación confirmadas, cambio a estación 2 con sus propios valores. [Captura sintética](./evidencias/cms-prueba.png).
- No se accedió a MySQL real ni a la cámara del usuario. Tras desplegar queda comprobar PATCH contra su BD y el flujo escanear → responder → insignia en los cuatro targets reales, también después de reiniciar sin señal.

El CMS entregado gestiona nombre, versión y URLs. Todavía no edita preguntas, textos educativos, disponibilidad ni archivos de R2; tampoco administra múltiples cuentas. No declarar cerrados todos los alcances de los sprints 5/6 por esta entrega. Las insignias educativas son locales y no sirven como acreditación resistente a manipulación del dispositivo.

Referencia técnica: [control de concurrencia optimista, Prisma 7](https://www.prisma.io/docs/orm/v7/prisma-client/queries/transactions#optimistic-concurrency-control).
