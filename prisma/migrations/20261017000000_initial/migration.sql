-- CreateTable
CREATE TABLE `Estacion` (
    `id` TINYINT UNSIGNED NOT NULL,
    `nombre` VARCHAR(120) NOT NULL,
    `versionContenido` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `urlGlb` VARCHAR(2048) NOT NULL,
    `urlMind` VARCHAR(2048) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MetricaDemografica` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `rangoEdad` ENUM('MENOR_14', 'DE_14_A_17', 'DE_18_A_29', 'DE_30_A_44', 'DE_45_A_59', 'DE_60_O_MAS', 'NO_INFORMADO') NOT NULL DEFAULT 'NO_INFORMADO',
    `sexo` VARCHAR(20) NULL,
    `comuna` VARCHAR(100) NULL,
    `fecha` DATE NOT NULL,

    INDEX `MetricaDemografica_fecha_rangoEdad_sexo_comuna_idx`(`fecha`, `rangoEdad`, `sexo`, `comuna`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ColaTelemetria` (
    `eventId` CHAR(36) NOT NULL,
    `datos` JSON NOT NULL,
    `procesado` BOOLEAN NOT NULL DEFAULT false,
    `fecha` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ColaTelemetria_procesado_fecha_idx`(`procesado`, `fecha`),
    PRIMARY KEY (`eventId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

