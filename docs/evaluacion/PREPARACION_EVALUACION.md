# Preparación de la evaluación de Angostura AR

Revisión del 10 de noviembre de 2026. El objetivo es demostrar una implementación funcional y explicar sus decisiones con evidencia. La presentación acompaña una demostración real. La pauta establece 12 a 15 minutos de exposición y 5 minutos de preguntas; también solicita informe de implementación de 8 a 12 páginas sin anexos y dossier de pruebas.

## Qué está acreditado y qué falta

Se revisaron los dos Word entregados, el esquema y migración Prisma, Dockerfile, API, seguridad, métricas, catálogo y pruebas locales. La infraestructura fue confirmada por el responsable: VirtualBox, Ubuntu 22.04.5 LTS, MySQL desplegado mediante Coolify y administración mediante phpMyAdmin. No se accedió al servidor ni a la base de producción.

| Criterio | Evidencia disponible | Preparación pendiente |
| --- | --- | --- |
| 3.1.1 Interfaces, 15 puntos | Recorrido, descargas, AR, pasaporte, desafíos, formulario opcional y panel administrativo en el código; funcionamiento reportado en Android | Demostrar un flujo completo por rol y registrar teléfono/navegador. Corregir o declarar la incidencia iOS |
| 3.1.2 Bases de datos, 15 puntos | MySQL, tres tablas, PK, índices, migración, API de lectura/escritura y recepción reportada por el usuario | Capturar DDL real, permisos, volumen, conteos y restauración. No hay una segunda base de nube integrada acreditada |
| 3.1.3 Seguridad y equipo, 20 puntos | Sesión administrativa y autorización Nitro, validación de entradas, Prisma y secretos de ejecución | Mostrar 401 sin sesión, rama/commit y aportes reales. Git local atribuye los 23 commits a un autor: no demuestra por sí solo colaboración de todos |
| 3.1.4 Despliegue, 20 puntos | Dockerfile reproducible y despliegue Coolify reportado; configuración de ejemplo | Capturas de la versión desplegada y prueba documentada de reinicio/persistencia/recuperación |
| 3.1.5 Pruebas, 15 puntos | Informe de 19 aspectos y suite automatizada ejecutada | Convertir aspectos en casos con pasos, responsables, versión, dispositivos, datos y evidencia |
| 3.1.6 Comparación, 15 puntos | Informe esperado/observado y un defecto local reproducido, corregido y vuelto a probar | Completar conteos, FPS/batería si se exigen, seguimiento iOS y conclusión sin afirmar aceptación total |

### Alcance relacional acordado para esta preparación

Se prepara MySQL, como pidió el responsable. La rúbrica exige ambas bases para Bueno y Excelente y describe expresamente «solo una está operativa e integrada» en Básico, 7,5/15. La decisión de omitir NoSQL debe declararse como límite o documentarse como ajuste aceptado por el docente; no equivale a cubrir todo el criterio.

La MV en el computador es infraestructura local autogestionada. Tener dominio público, HTTPS o Coolify no acredita una base alojada en un proveedor cloud. R2 sí es almacenamiento de objetos en nube; no sustituye una base NoSQL. IndexedDB y Cache Storage resuelven persistencia local del teléfono y tampoco acreditan por sí solos la segunda base de nube exigida. Un campo JSON en MySQL sigue perteneciendo a MySQL.

## Explicación lista para el criterio 3.1.2

> Usamos MySQL para persistir el catálogo de estaciones, las respuestas demográficas y los eventos recibidos. Prisma define los tipos y genera el acceso a datos desde el servidor Nitro. El navegador llama a la API y nunca recibe la contraseña de MySQL. Los archivos 3D, targets y audios se descargan de R2; Estacion almacena las URLs del GLB y MIND, mientras las narraciones se definen en el catálogo de la aplicación. El progreso y los eventos pendientes se guardan localmente para continuar sin conexión.

### Modelo implementado

```mermaid
erDiagram
  Estacion {
    TINYINT_UNSIGNED id PK
    VARCHAR_120 nombre
    INT_UNSIGNED versionContenido
    VARCHAR_2048 urlGlb
    VARCHAR_2048 urlMind
  }
  MetricaDemografica {
    INT_UNSIGNED id PK
    ENUM rangoEdad
    VARCHAR_20 sexo
    VARCHAR_100 comuna
    DATE fecha
  }
  ColaTelemetria {
    CHAR_36 eventId PK
    JSON datos
    BOOLEAN procesado
    DATETIME_3 fecha
  }
```

Este diagrama refleja las tablas actuales: **no contiene claves foráneas**. El ID de estación dentro del JSON de telemetría es una asociación lógica validada por la API, no una relación referencial impuesta por MySQL. La demografía se mantiene separada del pasaporte y de la telemetría. No dibujar una relación visitante-demografía ni inventar una tabla Usuario.

| Tabla | Claves y restricciones efectivas | Uso |
| --- | --- | --- |
| Estacion | PK `id`; columnas obligatorias; versión entera sin signo con valor inicial 1; textos de longitud limitada | Leer catálogo y editar nombre, versión y URLs mediante el CMS |
| MetricaDemografica | PK autoincremental; enum de edad; sexo/comuna permiten NULL; fecha DATE sin hora; índice `(fecha, rangoEdad, sexo, comuna)` | Guardar respuestas opcionales y agrupar estadísticas sin enlace al pasaporte |
| ColaTelemetria | PK `eventId`; documento JSON; `procesado=false` por defecto; fecha de recepción DATETIME(3); índice `(procesado, fecha)` | Recepción de eventos y reenvíos idempotentes; conteo de acciones |

Los rangos de edad son MENOR_14, DE_14_A_17, DE_18_A_29, DE_30_A_44, DE_45_A_59, DE_60_O_MAS y NO_INFORMADO. La API controla el catálogo permitido de sexo/comuna y los IDs de estación 1–4: no afirmar que esas restricciones sean CHECK o ENUM de MySQL cuando no lo son.

El índice de telemetría sirve para filtrar por procesamiento/fecha; no indexa automáticamente `datos.estacionId`. El panel actual cuenta visitas consultando JSON y conserva `procesado=false`: ese indicador no significa que la sincronización haya fallado. Falta el agregador persistente. Tampoco se debe llamar «visitantes únicos» al total de eventos o respuestas.

Si se amplía el modelo, es razonable evaluar una columna `estacionId` con FK e índice en telemetría, migrando previamente los JSON válidos. Es una mejora pendiente, no una relación ya implementada. No se modifica la base poblada solo para la presentación.

### Evidencia de construcción y uso

1. Abrir `prisma/schema.prisma` y la migración `prisma/migrations/20261017000000_initial/migration.sql`. Explicar una PK, el enum, DATE y los dos índices.
2. En phpMyAdmin, seleccionar la base real y ejecutar por bloques [las consultas de evidencia](./consultas_evidencia_mysql.sql). Conservar motor/versión, DDL y conteos; no usar estimaciones de filas del listado como conteos exactos.
3. Mostrar una lectura del catálogo en la PWA y una escritura de prueba desde el CMS o formulario opcional, usando datos ficticios. Refrescar MySQL y el panel para comprobar el efecto.
4. Mostrar que reenviar el mismo `eventId` en dos peticiones separadas deja una sola fila. La API devuelve los IDs aceptados y el cliente retira de su cola únicamente los confirmados. No enviar duplicados dentro de un mismo lote: ese caso se rechaza.
5. Documentar el volumen persistente y privilegios del usuario de la aplicación. La conexión de phpMyAdmin puede ser administrativa: sus permisos no demuestran los permisos de la cuenta usada por Nitro.
6. Respaldar y restaurar en una segunda instancia MySQL aislada, con motor compatible y sin conectar la PWA de producción. Comparar DDL, conteos y una lectura desde una instancia de prueba de la aplicación. La prueba aún no se ha realizado aquí.

## Arquitectura y despliegue que corresponde mostrar

```mermaid
flowchart LR
  V[Visitante con PWA] -->|HTTPS y API| A[Nuxt y Nitro]
  V -->|Descarga de GLB MIND y MP3| R[Cloudflare R2]
  V --- L[Cache Storage e IndexedDB del teléfono]
  subgraph MV[VirtualBox con Ubuntu 22.04.5 LTS]
    C[Coolify y Docker] -. despliega .-> A
    C -. administra .-> D[(MySQL)]
    A -->|Prisma y red interna| D
  end
  P[phpMyAdmin] -->|Administración| D
```

RAM, vCPU, disco, modo de red, versiones de Coolify/MySQL y nombre del volumen deben copiarse de la configuración real. No se conocen todavía. Dominio registrado en el proyecto: `https://web2.ambidiestro.dev`; confirmar que coincide con el despliegue que se mostrará. No afirmar que el acceso público usa túnel, bridge o NAT sin comprobarlo.

phpMyAdmin se representa como herramienta conectada: su ubicación concreta no fue confirmada. El esquema no presupone que esté instalado en la MV o desplegado por Coolify.

### Cinco capturas principales

| Archivo sugerido | Apartado que abrir | Qué debe verse | Qué demuestra |
| --- | --- | --- | --- |
| 01_virtualbox.png | VirtualBox → seleccionar MV → Detalles | Sistema, memoria, procesadores, disco y modo del adaptador de red; si no caben, usar dos recortes dentro de la misma lámina | Entorno que soporta Coolify. Anotar Ubuntu 22.04.5 LTS, confirmado por el responsable |
| 02_coolify_config.png | Proyecto → aplicación PWA → General/configuración de construcción | Dockerfile, ubicación del archivo, rama, puerto interno 3000; dominio desde Domains si está en otra pestaña | Cómo se construye y publica la PWA |
| 03_variables.png | Aplicación → Environment Variables | Nombres DATABASE_URL, APP_ORIGIN, ADMIN_PASSWORD_HASH, ADMIN_SESSION_SECRET y alcance Runtime | Servicios y secretos configurados. Valores secretos ocultos, sin modo Developer/raw |
| 04_despliegue.png | Aplicación → Deployments → último despliegue correcto | Estado, fecha y commit; recorte pequeño del final del log si cabe | Qué versión quedó operativa; abrir además la URL en vivo |
| 05_mysql.png | phpMyAdmin → base de la aplicación → Estructura y consulta de conteos | Las tres tablas y sus conteos exactos; detalle PK/índices en anexo si hace falta | Persistencia relacional real |

En el PPT bastan dos láminas para infraestructura: un montaje legible de MV/configuración y otro de variables/despliegue. MySQL va en su propia lámina. No pegar terminales completos ni capturas microscópicas.

Para el dossier, añadir evidencias de volumen, permisos y respaldo/restauración cuando estén ejecutadas. Un estado Running no prueba por sí solo que la API o MySQL respondan. No mostrar contraseñas, hashes, secretos de sesión, URL de conexión con credenciales, cookies ni datos demográficos reales en capturas para Manus.

### Instalación y operación reproducibles

1. Crear la MV Ubuntu y registrar recursos/red reales. Instalar Docker/Coolify según su documentación, registrando versiones.
2. Crear MySQL mediante Coolify y comprobar su almacenamiento persistente. Usar una cuenta limitada a la base de la aplicación; conservar una cuenta distinta para migraciones/administración. phpMyAdmin es una herramienta de gestión, no otro motor de base de datos.
3. Conectar el repositorio y seleccionar rama y commit. Usar construcción Dockerfile, contexto raíz, archivo `Dockerfile`, destino final `runner` o por defecto. Puerto 3000, escucha `0.0.0.0` y dominio HTTPS.
4. Configurar en ejecución DATABASE_URL, APP_ORIGIN y los secretos administrativos de `.env.example`. DATABASE_URL usa el nombre interno del servicio MySQL y la base real, no `localhost` del contenedor Nuxt. Generar credenciales administrativas con `pnpm admin:hash`, sin incluir su salida en la presentación.
5. Para una base nueva vacía, aplicar `pnpm db:migrate` desde el proyecto completo con acceso a la red de MySQL. Alternativamente, construir la etapa Docker `migrations` y ejecutarla como trabajo puntual con entorno y red correctos. `runner` solo incluye `.output`: no tiene pnpm ni Prisma CLI. En una base poblada revisar estado/baseline antes de migrar; no recrear tablas.
6. El seed agrega cuatro estaciones únicamente si Estacion está completamente vacía. No reemplaza contenido del CMS. Verificar cuatro filas y URLs válidas con las consultas adjuntas.
7. Desplegar y comprobar web, API, manifest, iconos y recursos R2. La generación Prisma durante build usa una URL ficticia y no crea tablas ni conecta al MySQL real. El contenedor final usa el usuario sin privilegios `node`.
8. Preparar el recorrido en la PWA. Probar recarga sin conexión, progreso, recuperación de red y métricas. El contenido ya preparado puede funcionar con la MV apagada; descarga, administración y sincronización requieren el servidor.
9. Reiniciar la aplicación en el entorno de evaluación y comprobar persistencia MySQL. No eliminar volúmenes como parte de la demostración.
10. Registrar respaldo y recuperación en una instancia de prueba aislada. No importar un dump sobre la base operativa. Un snapshot de la MV no sustituye la verificación de recuperación de MySQL.

Las rutas de menús cambian según versión. Fuentes oficiales: [Dockerfile y configuración](https://coolify.io/docs/applications/builds/dockerfile), [respaldos](https://coolify.io/docs/databases/backups), [restauración](https://coolify.io/docs/databases/restore).

## Pruebas y defecto real para la defensa

El informe recibido resume 19 aspectos. No identifica una batería de 19 casos con protocolo completo: no calcular una cobertura o aprobación global a partir de etiquetas como «favorable» o «parcial».

### DEF CAT 01 Narraciones duplicadas

- Versión base local: `e10a3e7ff504`, con cambios sin commit. Esto no identifica automáticamente el contenedor desplegado.
- Fecha: 10-11-2026. Entorno: checkout Windows, Node y pruebas del repositorio; cachés y servicios de base de datos simulados cuando corresponde.
- Esperado: preparar un catálogo completo sin narraciones duplicadas y conservar el anterior si falla una actualización.
- Obtenido inicial: 63 pruebas ejecutadas, 61 aprobadas y 2 fallidas. Siete entradas de estación 3 estaban repetidas exactamente en `shared/narraciones.ts`; el validador rechazaba el catálogo.
- Corrección: retirar únicamente las siete copias idénticas. Se conservaron las primeras entradas, textos, URLs y validaciones.
- Reprueba: 63 ejecutadas, 63 aprobadas, 0 fallidas. Se conservaron [salida inicial](./evidencia/pruebas-antes-2026-11-10.txt) y [salida posterior](./evidencia/pruebas-despues-2026-11-10.txt).
- Tasa de aprobación de esta suite: 96,83% antes y 100% después. Esto no mide aprobación del plan completo, cobertura de código, FPS, autonomía ni compatibilidad iOS.
- Prioridad técnica propuesta: alta, por afectar preparación del catálogo offline. La corrección todavía debe incorporarse a la versión desplegada y comprobarse en teléfono.

La compilación local Nuxt también terminó correctamente: [registro de compilación](./evidencia/compilacion-2026-11-10.txt). La primera ejecución se interrumpió por un permiso de escritura de Windows; se repitió con permisos ampliados. Este resultado no acredita la construcción de la imagen Docker en Ubuntu ni un nuevo despliegue.

Los relatos específicos siguen usando texto provisional y un mismo MP3 de introducción. La corrección elimina el fallo del catálogo; no certifica que las voces correspondan a cada transcripción.

### Casos mínimos que registrar antes de exponer

| ID | Esperado y procedimiento breve | Estado acreditado ahora | Evidencia pendiente |
| --- | --- | --- | --- |
| DEMO 01 | Preparar, activar modo avión, cerrar/reabrir, detectar target y completar desafío; se conserva progreso | Reportado favorable en Android | Teléfono, SO, navegador, versión y video continuo |
| DEMO 02 | Anotar N eventos pendientes; recuperar red con app abierta; confirmar exactamente N IDs y reenvío sin filas adicionales | Sincronización reportada, conteos pendientes | Cola antes/después, respuestas API y conteos MySQL |
| DEMO 03 | Sin sesión, GET `/api/admin/metricas` devuelve 401; con sesión el panel responde | Controles y pruebas locales presentes | Captura de respuesta en despliegue |
| DEMO 04 | Cambio autorizado desde CMS aparece en MySQL y catálogo; cancelar una descarga no activa versión incompleta | Cambios reportados; recuperación parcial pendiente en teléfono | Antes/después y ensayo controlado en entorno de prueba |
| DEMO 05 | Reiniciar aplicación mantiene datos; restaurar backup en otra instancia permite leer datos esperados | Sin evidencia de restauración aportada | Fecha, motor, conteos, lectura y resultado |
| DEMO 06 | iOS abre el visor sin pantalla en blanco | Fallo reportado, causa sin confirmar | Modelo, iOS, navegador, versión instalada y errores; no marcar resuelto |

Cada ficha necesita responsable, fecha, commit o identificador de snapshot, precondiciones, datos ficticios, pasos, esperado, obtenido, evidencia, estado, defecto y reprueba. No usar «pendiente» como «aprobado». Para medir FPS, reconocimiento o batería, registrar antes el umbral del diseño y después dispositivo, condiciones y resultado.

## Orden de exposición sugerido

1. Problema y alcance, 45 s.
2. Roles y recorrido, 45 s.
3. Arquitectura implementada, 1 min.
4. MySQL y persistencia, 1 min 15 s.
5. Despliegue y configuración, 1 min.
6. Seguridad y aportes del equipo, 45 s.
7. Demostración en vivo, 5 min 30 s: recorrido preparado, desconexión, target, desafío/pasaporte, reconexión y panel. Ensayar usando datos ficticios y un teléfono Android comprobado. Preparar previamente el acceso secuencial; no gastar la demo descargando GLB ni eludir reglas del recorrido.
8. Pruebas y defecto corregido, 1 min 30 s.
9. Límites y conclusión, 1 min.

Total 13 min 30 s, más preguntas. Todos los integrantes deben explicar un aporte real y mostrar su evidencia. Para contingencia, conservar un video breve de la misma versión y declararlo como grabación, sin presentarlo como una prueba en vivo.

El [prompt listo para Manus](./PROMPT_MANUS.md) desarrolla estas nueve diapositivas y especifica qué evidencias adjuntar, qué datos completar y qué afirmaciones evitar.

Antes de entregar: congelar la versión, revisar y guardar cambios en Git, desplegar esa revisión y tomar capturas de ese commit. No mezclar capturas antiguas con resultados recientes como si fueran una sola ejecución. Las fuentes actuales permiten defender el flujo Android; no permiten declarar validación integral, ausencia de fallos críticos ni anonimización irreversible garantizada.

## Fuentes del trabajo

- Pauta entregada: `Evaluacion_Implementacion_Proyecto_Integrado_Colbun.docx`.
- Resultados entregados: `Resultados_plan_de_pruebas_Angostura_AR_actualizado.docx`.
- Esquema/migración Prisma, Dockerfile, `.env.example`, API y servicios del repositorio.
- Infraestructura confirmada por el responsable el 10-11-2026. Configuración efectiva, permisos y producción requieren evidencia del servidor.
