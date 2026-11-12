-- Angostura AR | Evaluación 3.1.2 | Consultas de solo lectura.
-- Base mostrada en la captura del 11-11-2026: sistemapwa.
-- Seleccionarla también en phpMyAdmin antes de ejecutar bloques por separado.
-- Ejecutar por bloques. Usar datos ficticios para capturas públicas.

-- Selección de la base para esta conexión; no crea ni modifica tablas.
-- Cambiar este nombre únicamente si se trabaja con otra copia de la base.
USE `sistemapwa`;
SELECT DATABASE() AS base_seleccionada;

-- 1. Motor y versión reales; no inferirlos por el nombre del adaptador Prisma.
SELECT VERSION() AS version_motor, @@version_comment AS distribucion;

-- 2. Tablas y motor de almacenamiento realmente instalados.
SELECT TABLE_NAME, ENGINE, TABLE_COLLATION
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('Estacion', 'MetricaDemografica', 'ColaTelemetria')
ORDER BY TABLE_NAME;

-- 3. DDL efectivo: tipos, PK, índices y restricciones.
SHOW CREATE TABLE Estacion;
SHOW CREATE TABLE MetricaDemografica;
SHOW CREATE TABLE ColaTelemetria;

SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE,
       GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX SEPARATOR ', ') AS columnas
FROM INFORMATION_SCHEMA.STATISTICS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('Estacion', 'MetricaDemografica', 'ColaTelemetria')
GROUP BY TABLE_NAME, INDEX_NAME, NON_UNIQUE
ORDER BY TABLE_NAME, INDEX_NAME;

-- 4. Conteos exactos para contrastar aplicación, panel y restauración.
SELECT 'Estacion' AS tabla, COUNT(*) AS filas FROM Estacion
UNION ALL SELECT 'MetricaDemografica', COUNT(*) FROM MetricaDemografica
UNION ALL SELECT 'ColaTelemetria', COUNT(*) FROM ColaTelemetria;

SELECT id, nombre, versionContenido FROM Estacion ORDER BY id;

-- 5. Resumen demográfico sin exponer combinaciones individuales.
SELECT rangoEdad, COUNT(*) AS respuestas
FROM MetricaDemografica
GROUP BY rangoEdad ORDER BY rangoEdad;

-- 6. Asociación lógica de eventos con estaciones; NO es una FK física.
-- Esta consulta replica el criterio de visitas del dashboard, incluidas las
-- filas procesado=false. Los conteos representan acciones, no personas únicas.
SELECT e.id, e.nombre, COUNT(t.eventId) AS eventos_visita
FROM Estacion AS e
LEFT JOIN ColaTelemetria AS t
  ON CAST(JSON_UNQUOTE(JSON_EXTRACT(t.datos, '$.estacionId')) AS UNSIGNED) = e.id
 AND JSON_UNQUOTE(JSON_EXTRACT(t.datos, '$.tipo')) = 'estacion_visitada'
GROUP BY e.id, e.nombre ORDER BY e.id;

-- 7. Comprobar las FK existentes. Con la migración actual se esperan cero filas.
SELECT TABLE_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE() AND REFERENCED_TABLE_NAME IS NOT NULL;

-- 8. Reenvío idempotente: después de enviar DOS veces el mismo evento ficticio
-- en peticiones separadas, reemplazar el literal por SU eventId. Esperado: 1.
-- No reutilizar un UUID perteneciente a una interacción real.
-- SELECT COUNT(*) AS copias FROM ColaTelemetria
-- WHERE eventId = 'REEMPLAZAR_POR_UUID_DEL_EVENTO_DE_PRUEBA';

-- DDL de construcción versionado, para una base NUEVA vacía:
-- prisma/migrations/20261017000000_initial/migration.sql
-- No ejecutar esa migración a mano sobre tablas pobladas ni borrar datos.
