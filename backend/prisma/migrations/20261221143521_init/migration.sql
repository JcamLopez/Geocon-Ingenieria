-- CreateTable
CREATE TABLE `users` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(255) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `role` ENUM('SUPER_ADMIN', 'ADMIN') NOT NULL DEFAULT 'ADMIN',
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `passwordChangedAt` DATETIME(3) NULL,
    `lastLoginAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `categories` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(100) NOT NULL,
    `slug` VARCHAR(120) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `categories_name_key`(`name`),
    UNIQUE INDEX `categories_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `projects` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(200) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `categoryId` INTEGER NOT NULL,
    `summary` VARCHAR(300) NOT NULL,
    `description` TEXT NOT NULL,
    `client` VARCHAR(150) NULL,
    `location` VARCHAR(150) NULL,
    `executedAt` DATE NULL,
    `scope` TEXT NULL,
    `technicalSpecs` JSON NULL,
    `isPublished` BOOLEAN NOT NULL DEFAULT false,
    `isFeatured` BOOLEAN NOT NULL DEFAULT false,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `projects_slug_key`(`slug`),
    INDEX `projects_isPublished_categoryId_idx`(`isPublished`, `categoryId`),
    INDEX `projects_isPublished_isFeatured_idx`(`isPublished`, `isFeatured`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `project_media` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `projectId` INTEGER NOT NULL,
    `type` ENUM('IMAGE', 'VIDEO') NOT NULL,
    `source` ENUM('CLOUDINARY', 'EXTERNAL') NOT NULL DEFAULT 'CLOUDINARY',
    `publicId` VARCHAR(255) NULL,
    `url` VARCHAR(500) NOT NULL,
    `thumbnailUrl` VARCHAR(500) NULL,
    `format` VARCHAR(20) NULL,
    `width` INTEGER NULL,
    `height` INTEGER NULL,
    `durationSec` DOUBLE NULL,
    `bytes` INTEGER NULL,
    `altText` VARCHAR(200) NULL,
    `caption` VARCHAR(300) NULL,
    `isCover` BOOLEAN NOT NULL DEFAULT false,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `project_media_publicId_key`(`publicId`),
    INDEX `project_media_projectId_sortOrder_idx`(`projectId`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `service_prices` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(200) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `categoryId` INTEGER NOT NULL,
    `description` TEXT NULL,
    `standard` VARCHAR(120) NULL,
    `unit` VARCHAR(60) NULL,
    `priceType` ENUM('FIXED', 'FROM', 'QUOTE') NOT NULL DEFAULT 'QUOTE',
    `price` DECIMAL(12, 2) NULL,
    `currency` VARCHAR(3) NOT NULL DEFAULT 'COP',
    `notes` VARCHAR(300) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `service_prices_slug_key`(`slug`),
    INDEX `service_prices_isActive_categoryId_sortOrder_idx`(`isActive`, `categoryId`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `contact_messages` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(120) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(30) NULL,
    `company` VARCHAR(150) NULL,
    `serviceInterest` VARCHAR(200) NULL,
    `subject` VARCHAR(200) NULL,
    `message` TEXT NOT NULL,
    `status` ENUM('NEW', 'READ', 'ARCHIVED') NOT NULL DEFAULT 'NEW',
    `emailSent` BOOLEAN NOT NULL DEFAULT false,
    `emailError` VARCHAR(500) NULL,
    `ipAddress` VARCHAR(45) NULL,
    `userAgent` VARCHAR(300) NULL,
    `readAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `contact_messages_status_createdAt_idx`(`status`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_config` (
    `id` INTEGER NOT NULL DEFAULT 1,
    `companyName` VARCHAR(150) NOT NULL,
    `heroTitle` VARCHAR(200) NULL,
    `heroSubtitle` VARCHAR(300) NULL,
    `valueProposition` TEXT NULL,
    `aboutUs` TEXT NULL,
    `mission` TEXT NULL,
    `vision` TEXT NULL,
    `values` JSON NULL,
    `highlights` JSON NULL,
    `phonePrimary` VARCHAR(30) NULL,
    `phoneSecondary` VARCHAR(30) NULL,
    `whatsappNumber` VARCHAR(20) NULL,
    `whatsappMessage` VARCHAR(300) NULL,
    `publicEmail` VARCHAR(191) NULL,
    `contactRecipientEmail` VARCHAR(191) NOT NULL,
    `address` VARCHAR(200) NULL,
    `city` VARCHAR(100) NULL,
    `businessHours` VARCHAR(200) NULL,
    `mapEmbedUrl` VARCHAR(1000) NULL,
    `facebookUrl` VARCHAR(300) NULL,
    `instagramUrl` VARCHAR(300) NULL,
    `linkedinUrl` VARCHAR(300) NULL,
    `youtubeUrl` VARCHAR(300) NULL,
    `tiktokUrl` VARCHAR(300) NULL,
    `pricesDisclaimer` VARCHAR(300) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `projects` ADD CONSTRAINT `projects_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `project_media` ADD CONSTRAINT `project_media_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `projects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_prices` ADD CONSTRAINT `service_prices_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
