-- Fechas en mes y año, ubicación obligatoria; se eliminan resumen y alcance.
ALTER TABLE `projects`
    ADD COLUMN `startDate` VARCHAR(7) NULL,
    ADD COLUMN `isOngoing` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `endDate` VARCHAR(7) NULL;

UPDATE `projects`
SET `startDate` = DATE_FORMAT(COALESCE(`executedAt`, `createdAt`), '%Y-%m'),
    `endDate` = DATE_FORMAT(COALESCE(`executedAt`, `createdAt`), '%Y-%m'),
    `location` = COALESCE(NULLIF(TRIM(`location`), ''), 'Sin especificar');

ALTER TABLE `projects`
    MODIFY `startDate` VARCHAR(7) NOT NULL,
    MODIFY `location` VARCHAR(150) NOT NULL,
    DROP COLUMN `executedAt`,
    DROP COLUMN `scope`,
    DROP COLUMN `summary`;
