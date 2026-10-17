# Dashboard y carga inicial de estaciones

Entrega: 17-10-2026. No añade dependencias ni cambia el esquema de MySQL.

## Lo que muestran las capturas

- Formulario confirmado; `MetricaDemografica` contiene dos respuestas, con fecha `2026-10-17` sin hora visible.
- `ColaTelemetria` contiene seis eventos de visita: estación 1 = 3; estaciones 2, 3 y 4 = 1 cada una. No son seis visitantes únicos.
- El pasaporte pasa de 0 a 1 estación visitada, y la pantalla de descargas verifica las cuatro estaciones.
- `Estacion` está vacía: el catálogo offline hasta ahora provenía del bundle local. Esto no impedía usar el visor.
- Las imágenes documentan pruebas de escritorio; no sustituyen las pruebas de instalación y cámara en distintos teléfonos/terreno.

## Qué incorpora esta entrega

- `/admin/dashboard`: KPIs, desgloses, tabla de respuestas paginada, actualizar y cerrar sesión. El login y `/admin` llevan al dashboard.
- `GET /api/admin/metricas?pagina=1&tamanoPagina=20`: protegido por Nitro, sin caché HTTP. Tamaño máximo 50; parámetros inválidos → 400, sin sesión → 401, BD no disponible → 503.
- Resúmenes calculados en MySQL sobre todos los registros, separados de la página visible. Lecturas dentro de una transacción RepeatableRead. El top de comunas excluye respuestas sin comuna; sexo y edad conservan “Prefiero no responder”.
- La tabla permite recorrer todas las filas, ordenadas por día e id descendentes; no descarga la BD completa al navegador. Expone solo id interno, día y opciones demográficas a la sesión administrativa.
- Cuenta visitas usando filtros JSON de Prisma/MySQL para `tipo=estacion_visitada` y estaciones 1–4. Ignora trivias, no relaciona eventos con demografía, respeta empates y muestra ausencia de visitas cuando corresponde.
- `procesado` se conserva: leer estadísticas no consume ni elimina eventos. Si en el futuro se purga la cola, deberán conservarse agregados para no perder el histórico de visitas. A mayor volumen conviene indexar/materializar estos conteos.

El KPI se llama **Respuestas demográficas**, no “Visitantes registrados”: no existe un identificador de persona que permita deduplicar participantes. El detalle administrativo no equivale a estadísticas anonimizadas publicables; sigue pendiente la protección de grupos pequeños para cualquier difusión.

## Estaciones

El catálogo inicial está en `shared/estaciones.ts`; la PWA lo sigue incluyendo offline mediante `app/data/estaciones.ts`. Se conservan los nombres actuales “Estación 1” a “Estación 4”, el pez compartido y `target1.mind` a `target4.mind`. No se inventaron nombres temáticos definitivos.

Al arrancar Nitro con `DATABASE_URL`, `server/plugins/seed.ts` comprueba la tabla y, solo si está vacía, inserta las cuatro estaciones. No reemplaza nombres, versiones ni URLs existentes; tampoco rellena automáticamente un catálogo parcial. La inserción evita duplicados de id. No se ejecuta durante prerender ni bloquea la PWA si MySQL falla; en ese caso registra una advertencia sin credenciales y puede reintentarse reiniciando el servicio.

`SEED_ESTACIONES=false` permite desactivar este comportamiento. No necesitas añadir esa variable para activarlo. Poblar MySQL no convierte todavía el catálogo público en un CMS: editar MySQL no actualiza por sí solo el bundle offline.

## Coolify y aceptación

1. Subir los cambios y reconstruir/desplegar con el Dockerfile existente. **No aplicar otra vez la migración inicial:** esta entrega no modifica tablas.
2. Mantener `DATABASE_URL`, `ADMIN_PASSWORD_HASH`, `ADMIN_SESSION_SECRET` y `APP_ORIGIN` como variables **Runtime**. `APP_ORIGIN` debe coincidir exactamente con el origen HTTPS desplegado, sin ruta ni barra final: la documentación existente indica `https://web2.ambidiestro.dev`, mientras el planteamiento inicial mencionaba `web1`; conservar el dominio realmente configurado en Coolify. En la captura `DATABASE_URL` también tiene Buildtime marcado; desmarcarlo, porque el build de Prisma ya usa una URL ficticia y no requiere secretos reales. No se concluye que haya ocurrido una filtración.
3. `NIXPACKS_NODE_VERSION` no participa en este Dockerfile. Puede retirarse para evitar confusión. La captura no muestra las variables administrativas; verificar su presencia sin compartir sus valores.
4. Revisar el log `[Estaciones] Cargadas 4 estaciones iniciales.` y comprobar las cuatro filas. Un segundo reinicio debe mantenerlas sin cambios.
5. Iniciar sesión en `/admin/login`. Si la BD sigue igual que en las capturas, esperar **2 respuestas**, **6 visitas** y **Estación 1 con 3 visitas**. Las pruebas posteriores pueden aumentar estos valores.
6. Verificar grupos y filas contra phpMyAdmin, luego paginación cuando haya más de 20 respuestas. No insertar datos ficticios en producción solo para llenar páginas.
7. Cerrar sesión; abrir el endpoint sin cookie debe devolver 401. Si MySQL se interrumpe, el panel debe mostrar error y permitir Actualizar, nunca presentar cero como si fuera una respuesta válida.

La pantalla de Coolify indica “Running (no healthcheck)”: añadir un chequeo HTTP del servicio es una mejora operativa pendiente; no impide probar este dashboard. También quedan copias de seguridad/restauración, CMS, trivias/insignias y la matriz móvil/terreno.

## Verificación local

39 pruebas unitarias (5 nuevas de paginación, conteos, nulos, empates y seed). Los conteos y la carga inicial se prueban con un adaptador simulado; no se accedió a la BD de las capturas. Las consultas Prisma están comprobadas por tipos, pero su ejecución SQL real se valida después del despliegue.

Build, ESLint y comprobación de tipos completados. Prueba HTTP del servidor compilado aprobada: autenticación, origen, revocación, parámetros inválidos y error sin BD. Revisión en navegador aprobada con 23 respuestas sintéticas: páginas de 20 y 3 filas con totales constantes, seis visitas, estación 1 con tres, cierre de sesión y redirección al login al volver a solicitar el dashboard. Persisten los avisos conocidos de Nitro/Windows y del plugin de tipos Vue Router, sin errores de compilación ni de tipos.

![Dashboard local con datos sintéticos, no con datos de producción](./evidencias/dashboard-prueba.png)

Después de compilar, `node tests/server/http-smoke.mjs` verifica autenticación/errores HTTP sin BD. `node tests/server/servidor-dashboard.mjs` sirve una instancia **solo local** en `http://127.0.0.1:3107`, con 23 respuestas sintéticas y credenciales exclusivas de prueba definidas en ese archivo. Usa un cliente simulado, sin conectar a MySQL. Ambos archivos quedan fuera de la imagen Docker.

Referencias de la versión instalada: [agrupación Prisma 7](https://www.prisma.io/docs/orm/v7/prisma-client/queries/aggregation-grouping-summarizing), [filtros JSON Prisma 7](https://www.prisma.io/docs/orm/v7/prisma-client/special-fields-and-types/working-with-json-fields).
