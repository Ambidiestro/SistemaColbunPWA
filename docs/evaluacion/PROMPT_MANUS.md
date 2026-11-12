Crea un PowerPoint editable de 9 diapositivas en español para la evaluación de Proyecto Integrado de Angostura AR. Usa el informe actualizado y las capturas adjuntas. La aplicación se demostrará EN VIVO: incluye una sola diapositiva de transición con el recorrido de la demo, sin reproducir cada pantalla en el PPT.

Duración total: 13 minutos 30 segundos, incluidos 5 minutos 30 segundos de demostración, más 5 minutos para preguntas. Añade notas del expositor, tiempos y un guion breve. Formato 16:9, diseño limpio y profesional con acentos verde oscuro/turquesa, títulos grandes y texto legible. Usa tablas y diagramas editables; conserva las capturas como evidencia real. Evita párrafos extensos y código diminuto.

ESTRUCTURA EXACTA
1. Angostura AR y necesidad del centro de visitantes — 45 s. Problema, alcance educativo y cuatro estaciones. No inventes integrantes ni fecha de exposición; deja esos campos editables.
2. Arquitectura implementada — 1 min. PWA Nuxt/Nuxt UI, Nitro/Prisma/MySQL, Cache Storage/IndexedDB y R2 para recursos. Diagrama de flujos; R2 para GLB, MIND y MP3. Usa un recorte legible de 04_recursos_r2.png si aporta claridad.
3. Base relacional MySQL — 1 min 15 s. Esquema de Estacion, MetricaDemografica y ColaTelemetria. Mostrar PK, DATE y eventId idempotente; explicar los índices del informe. Usa 07_modelo_mysql.png. No dibujes relaciones FK inexistentes.
4. Infraestructura de despliegue — 1 min. VirtualBox, Ubuntu 22.04.5 LTS, 14.787 MB de RAM, 4 procesadores, disco virtual de 100 GB y red en puente. Coolify 4.5.0 administra PWA, MySQL y phpMyAdmin. Usa recortes de 01_virtualbox.png y 02_servicios_coolify.png.
5. Construcción y configuración — 1 min. Dockerfile con build/migrations/runner, Node 24, puerto 3000, usuario node y variables de ejecución. Usa 05_dockerfile.png, 03_variables.png y 06_despliegue.png seleccionando fragmentos legibles, no tres pantallas microscópicas. Aclarar que el despliegue e10a3e7 v2.2 es del 06-11-2026 y que hay cambios locales posteriores sin publicar. La etiqueta v1.4 de la captura del Dockerfile es historial del archivo. Registrar brevemente la observación de secretos habilitados en Buildtime como ajuste pendiente.
6. Demostración en vivo — 5 min 30 s. Solo una secuencia discreta: recorrido preparado → modo avión → target y modelo → Quibar → desafío/pasaporte → reconexión → administración y persistencia. En notas, sugerir Android comprobado y respetar el orden de estaciones. No crear maquetas ni exigir nuevas capturas de la aplicación.
7. Pruebas y corrección real — 1 min 30 s. El 10-11-2026, siete narraciones duplicadas rechazaban el catálogo. Suite local: 61/63 aprobadas antes, 63/63 después; 96,83 % → 100 % de aprobación de esa suite. Mostrar esperado, obtenido, corrección y reprueba. No convertirlo en aprobación global del sistema ni cobertura de código. La corrección local no está acreditada en el despliegue mostrado.
8. Alcance y trabajo pendiente — 45 s. iOS pendiente de ejecución para la versión actual. Textos y MP3 definitivos de Quibar por etapa en elaboración. Restauración, mediciones de rendimiento y validación exterior pendientes. La entrega presenta MySQL; la segunda base no relacional exigida por 3.1.2 queda fuera del alcance demostrado. No declarar aceptación integral.
9. Cierre y preguntas — 45 s. Relacionar la implementación con el recorrido educativo, la operación offline preparada y la administración. Reservar en las notas el reparto de aportes reales entre integrantes; no atribuir trabajos ni nombres sin información.

REGLAS DE EXACTITUD
- La MV está en el computador del responsable. No presentar MySQL como servicio cloud. R2 es almacenamiento de objetos, no una base NoSQL; IndexedDB es persistencia del teléfono.
- La captura MySQL demuestra estructura, no cantidades de registros. No inventar conteos, usuarios únicos, FPS, batería, SLA ni aprobación jurídica.
- El bucket muestra 36,15 MB; no usar ese dato como tamaño de descarga offline. Las operaciones de R2 tampoco son visitantes.
- Las capturas de Coolify muestran Running y un despliegue Finished, con “no healthcheck” y advertencias de secretos en ARG/ENV. No afirmar que todo el entorno está validado o libre de observaciones. No mostrar valores de secretos.
- El informe anterior mencionaba un problema de iOS; la situación de esta versión queda como pendiente de ejecución según la actualización del responsable. No declarar que pasó ni que se corrigió.
- No pedir publicar los cambios incompletos de Quibar para poder crear el PPT. Explica la versión operativa y los pendientes de forma breve.
- Mantén visibles los límites materiales. Las capturas pueden recortarse para legibilidad sin alterar su contenido ni ocultar observaciones relevantes.
- Cita informe, capturas y registros en las notas de las diapositivas correspondientes. Los logros reportados en teléfono y los tests locales son tipos de evidencia diferentes.

ENTREGA
PPTX editable y guion de exposición. Usa el PDF actualizado como fuente principal. La pauta docente sirve para verificar cobertura de 3.1.1 a 3.1.6; no añadas tecnologías para aparentar cumplimiento. No es necesario volver a usar el antiguo Word de resultados. Si faltan nombres del equipo, deja solo esos campos editables.
