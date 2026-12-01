# Angostura AR · Proyecto Integrado

PWA educativa para el Centro de Visitantes del Parque Angostura, Colbún. Integra cuatro estaciones de realidad aumentada, narraciones de Quibar, desafíos, pasaporte y descarga previa para uso sin conexión.

**Corte de entrega: 30/11/2026.** Las capturas de Coolify son antecedentes históricos; no certifican el despliegue del último código local.

- Aplicación: [web2.ambidiestro.dev](https://web2.ambidiestro.dev).
- [Informe final PDF](docs/entrega/Informe_Final_Angostura_AR.pdf) · [editable DOCX](docs/entrega/Informe_Final_Angostura_AR.docx).
- [99 pruebas automatizadas](docs/entrega/evidencias/pruebas-2026-11-30.txt).
- [Inventario de recursos externos](docs/entrega/recursos-r2.json).

## Funcionalidades

| Función | Comportamiento |
| --- | --- |
| Guiado | Cuatro estaciones en secuencia, desafíos e insignias locales. |
| Libre | Una cámara reconoce cualquiera de los cuatro QR; no exige desafíos ni concede insignias del modo guiado. |
| Visor | Etapas, pausa/reproducción, giro, zoom, desplazamiento, restablecer vista y fichas informativas. |
| Anclaje | Fijo en pantalla o seguimiento del QR con suavizado; no es SLAM. |
| Quibar | Personaje animado, audio coordinado con el modelo y transcripción opcional. |
| Accesibilidad | Español/inglés en interfaz, texto y audio; tema claro/oscuro y movimiento reducido. Sin certificación WCAG. |
| Offline | Preparación previa, Cache Storage e IndexedDB; catálogo estático si falla la API. |
| Gestión | Acceso administrativo, catálogo, métricas y persistencia MySQL. |

| Estación | Etapas | Versión de contenido |
| --- | ---: | ---: |
| 1. Ciclo del Agua | 8 | 2 |
| 2. Agua, Origen de la Vida | 10 | 5 |
| 3. Los Peces | 8 | 3 |
| 4. Peces de la Cuenca del Biobío | 9 | 2 |

35 etapas y 70 segmentos de narración en ocho MP3: uno por estación e idioma. Los tiempos y textos están en `shared/narraciones-contenido.json`. Los QR de 10 × 10 cm usan los targets compilados `targets_estacion1_qr.mind` a `targets_estacion4_qr.mind`.

## Instalación local

Requisitos: **Node.js 24.x**, **pnpm 12.11.2** y MySQL para los servicios de datos. Las versiones exactas se fijan en `pnpm-lock.yaml`.

1. Abrir una terminal dentro del proyecto.
2. Copiar `.env.example` como `.env`: `Copy-Item .env.example .env` en PowerShell o `cp .env.example .env` en Ubuntu.
3. Configurar `DATABASE_URL` con una base propia.
4. Instalar y generar Prisma:

```sh
pnpm install --frozen-lockfile
pnpm db:generate
pnpm db:validate
```

5. **Solo para una base nueva vacía**, ejecutar `pnpm db:migrate`. Si contiene tablas, revisar el historial y establecer una línea base antes de aplicar la migración inicial; no borrar datos.
6. Ejecutar `pnpm admin:hash` en una terminal interactiva. Introducir una contraseña de al menos 16 caracteres y guardar los dos valores generados en `.env`.
7. Ejecutar `pnpm dev`. Con `SEED_ESTACIONES=true`, el servidor inicializa las cuatro estaciones si su tabla está vacía.

| Variable | Uso |
| --- | --- |
| `DATABASE_URL` | Conexión privada a MySQL; el nombre de base depende del entorno. |
| `APP_ORIGIN` | Origen exacto: `http://localhost:3000` en desarrollo o dominio HTTPS en producción. |
| `ADMIN_PASSWORD_HASH` | Hash generado por `pnpm admin:hash`, nunca la contraseña en texto plano. |
| `ADMIN_SESSION_SECRET` | Secreto generado por el mismo comando. |
| `SEED_ESTACIONES` | `true` inicializa el catálogo vacío; `false` omite esa operación. |

La cámara necesita HTTPS desde un teléfono. `localhost` permite probar en el propio equipo. Sin MySQL, el visitante conserva el catálogo estático, el recorrido preparado y el pasaporte; las operaciones remotas de catálogo, demografía y telemetría requieren la base. Los eventos pendientes permanecen localmente.

## Datos y estructura

Esquema: `prisma/schema.prisma`. DDL: `prisma/migrations/20261017000000_initial/migration.sql`.

| Tabla | Uso |
| --- | --- |
| `Estacion` | PK `id`, nombre, versión y URLs GLB/MIND. |
| `ColaTelemetria` | PK `eventId` para idempotencia, datos JSON, estado y fecha; índice por estado/fecha. |
| `MetricaDemografica` | PK autoincremental, rango etario, sexo, comuna y fecha; índice de consulta agregada. |

Son tablas independientes, sin claves foráneas. La demografía no se enlaza al UUID local del visitante. El alcance es relacional con MySQL; JSON, IndexedDB y R2 no se presentan como una segunda base NoSQL de servidor.

```text
app/             Páginas, controles y visor
lib/ar/          Animación, seguimiento, etiquetas y presentador
lib/offline/     Descargas, catálogo y persistencia local
shared/          Estaciones, idiomas, narraciones y reglas
server/          API, seguridad, datos y carga inicial
prisma/          Esquema y migraciones
public/          Recursos locales, identidad, iconos y manifiesto
service-worker/  Precarga y estrategias offline
tests/           Pruebas y scripts de integración
docs/entrega/    Informe final, inventario y evidencias
```

## Recursos R2 y narraciones

**El ZIP de GitHub no contiene los GLB, MIND ni MP3 externos.** El inventario `docs/entrega/recursos-r2.json` registra sus URLs. Para una entrega que incluya multimedia, adjuntar también el respaldo separado `Recursos_AR_R2.zip`.

- Mantener los objetos accesibles por HTTPS y CORS habilitado para el origen de la app.
- Catálogo: `shared/estaciones.ts`; revisión de URLs: `shared/recursos.ts`.
- Textos y tiempos: `shared/narraciones-contenido.json`; análisis de voz: `shared/quibar-voz.json`.
- E2 utiliza `quibar_estacion2-es.mp3` y `quibar_estacion2-en.mp3`, con guion bajo después de `quibar`.
- Los GLB E2/E3 se solicitan con `?v=20261127` para diferenciar los recursos revisados.
- Al cambiar audio, actualizar tiempos, transcripción y análisis de voz; al cambiar recursos, incrementar la versión y preparar nuevamente el recorrido.
- Un cambio de dominio exige ajustar también las validaciones de origen y el Service Worker.

Los QR no protegen el acceso a objetos públicos. Logos y recursos institucionales se incluyen para el proyecto académico; esto no concede derechos de redistribución comercial.

## Despliegue con Coolify

Entorno: VirtualBox → Ubuntu 22.04.5 LTS → Coolify/Docker → app, MySQL y phpMyAdmin. Los recursos multimedia residen en Cloudflare R2. La VM es infraestructura autogestionada.

1. Conectar el repositorio: Build Pack **Dockerfile**, archivo `/Dockerfile`, destino final `runner`, puerto interno **3000**.
2. Configurar dominio HTTPS y `APP_ORIGIN` idéntico.
3. Configurar las variables privadas **solo en Runtime**, no como argumentos de construcción.
4. Usar el hostname de MySQL accesible desde el contenedor; `localhost` no apunta a otro contenedor. Codificar los caracteres especiales de las credenciales en la URL.
5. Aplicar migraciones desde el proyecto completo o un trabajo con el destino `migrations` del Dockerfile. `runner` no contiene pnpm ni Prisma CLI.
6. Desplegar el commit elegido y comprobar web, manifiesto, iconos, API, administración y persistencia.
7. Actualizar la PWA y preparar los recursos modificados.

El contenedor ejecuta Node como usuario `node` y copia únicamente `.output`. `.dockerignore` excluye secretos, dependencias locales, informes, tests y temporales del contexto Docker; esto no excluye tests del ZIP de GitHub.

Compilación y arranque fuera de Docker:

```sh
pnpm build
pnpm start
```

## Operación y demostración

1. Con conexión: abrir Descargas, preparar el recorrido y comprobar las cuatro estaciones.
2. Guiado: escanear, recorrer etapas, escuchar a Quibar, responder y revisar el pasaporte.
3. Libre: mantener la cámara abierta y cambiar entre QR de distintas estaciones.
4. Probar ES/EN, tema, fichas, pausa/reanudación y ambos anclajes.
5. Sin conexión y con recursos preparados, repetir el recorrido; recuperar conexión y comprobar sincronización.
6. Salir y comprobar que se apaga la cámara. En iPhone, instalar desde Safari mediante «Añadir a pantalla de inicio» cuando esté disponible.

El navegador puede borrar o desalojar su almacenamiento: comprobar descargas antes de salir a terreno. Respaldar MySQL por un canal privado y probar la importación en otra base antes de confiar en ese respaldo. No entregar volcados con datos reales.

## Verificación

```sh
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

Al 30/11/2026: **99 pruebas automatizadas aprobadas, 0 fallidas**, y compilación de producción correcta. El informe distingue pruebas automáticas, navegador con cámara simulada y observaciones reales. No equivale a una auditoría integral de seguridad o accesibilidad.

Android tiene evidencia aportada de uso. iOS funciona según prueba comunicada por el equipo con compañeros; no hay capturas ni versiones de dispositivo/navegador. FPS, batería y restauración de respaldo carecen de medición formal.

## Entrega desde GitHub

1. Revisar e incluir **todos los archivos nuevos, tests, README, informe y evidencias** en el commit. Dejar de ignorar un archivo no lo añade automáticamente a Git.
2. Hacer commit y push; confirmar en GitHub que aparecen los informes y tests nuevos.
3. Descargar **Code → Download ZIP** de la rama entregada. No comprimir toda la carpeta local: contiene `.env`, dependencias y temporales.
4. Adjuntar el informe PDF y, para la entrega con multimedia, `Recursos_AR_R2.zip`. El DOCX permite editar el informe.
5. Compartir el repositorio privado solo con evaluadores autorizados. Enviar credenciales de demostración por separado si se requieren.

`.gitignore` excluye `.env` y dependencias, permite `.env.example` y no excluye `tests/`. `.gitattributes` excluye antiguos temporales versionados del archivo descargable. Los documentos anteriores de `docs/` son antecedentes; el estado actual está aquí y en `docs/entrega/`.

## Equipo

Martin Mellado · Benjamin Proboste · Benjamin Morales · Joaquin Vasquez.
Proyecto Integrado, INACAP. Centro de Visitantes del Parque Angostura, Colbún.
