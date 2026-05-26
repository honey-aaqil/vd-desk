-- ============================================================================
-- VDart Brand Desk — Database Schema
-- Database: signature
-- Server: MariaDB 10.4 / PHP 8.2
-- ============================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

CREATE DATABASE IF NOT EXISTS `signature`
  DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE `signature`;

-- ----------------------------------------------------------------------------
-- Table: users
-- Login accounts. `role` gates admin-only pages such as /verify-changes.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id`       INT(11)      NOT NULL AUTO_INCREMENT,
  `name`     VARCHAR(250) NOT NULL,
  `email`    VARCHAR(250) NOT NULL,
  `password` VARCHAR(250) NOT NULL,
  `role`     VARCHAR(20)  NOT NULL DEFAULT 'user',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_user_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Seed: default admin account
INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`) VALUES
  (1, 'Saranraj', 'saranraj.s@vdartinc.com', '12345', 'admin')
ON DUPLICATE KEY UPDATE `role` = VALUES(`role`);

-- ----------------------------------------------------------------------------
-- Table: user_profiles
-- Maps a logged-in user to one or more recruiter profile IDs they own/manage.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `user_profiles` (
  `id`           INT(11)     NOT NULL AUTO_INCREMENT,
  `user_id`      INT(11)     NOT NULL,
  `profile_id`   VARCHAR(50) NOT NULL,
  `profile_name` VARCHAR(100) DEFAULT NULL,
  `created_at`   TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`   TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_profile_id` (`profile_id`),
  INDEX `idx_user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------------------------
-- Table: recruiter_profiles
-- The live, verified recruiter data shown publicly on /profile/:id.
-- Updated only after an admin approves a pending change.
-- Sheet columns: EmpID, Name, Designation, Phone, Email, LinkedIn,
-- then 5x (CandidateName, Review) which are normalised into recruiter_reviews.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `recruiter_profiles` (
  `empId`      VARCHAR(50)  NOT NULL,
  `profile_id` VARCHAR(50)  NOT NULL,
  `name`       VARCHAR(150) DEFAULT NULL,
  `title`      VARCHAR(150) DEFAULT NULL,
  `phone`      VARCHAR(30)  DEFAULT NULL,
  `email`      VARCHAR(150) DEFAULT NULL,
  `linkedin`   VARCHAR(255) DEFAULT NULL,
  `photoUrl`   VARCHAR(500) DEFAULT NULL,
  `created_at` TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`empId`),
  UNIQUE KEY `uniq_profile_id` (`profile_id`),
  INDEX `idx_profile_id` (`profile_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------------------------
-- Table: recruiter_reviews
-- Approved candidate testimonials, ordered by `position` (0..N).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `recruiter_reviews` (
  `id`         INT(11)      NOT NULL AUTO_INCREMENT,
  `empId`      VARCHAR(50)  NOT NULL,
  `position`   INT          NOT NULL DEFAULT 0,
  `text`       TEXT,
  `author`     VARCHAR(150) DEFAULT 'Unknown',
  `rating`     DECIMAL(3,1) DEFAULT 5.0,
  `created_at` TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_empid` (`empId`),
  CONSTRAINT `fk_review_emp` FOREIGN KEY (`empId`)
    REFERENCES `recruiter_profiles`(`empId`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------------------------
-- Table: profile_feedback
-- Thumbs up/down + optional comments left by public visitors on a profile.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `profile_feedback` (
  `id`         INT(11)     NOT NULL AUTO_INCREMENT,
  `profile_id` VARCHAR(50) NOT NULL,
  `type`       ENUM('up','down') NOT NULL,
  `comment`    TEXT        DEFAULT NULL,
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `created_at` TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_feedback_profile` (`profile_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================================================
-- STAGING TABLES — hold unverified Google Sheet edits.
-- Populated by sync_sheet.php and the webhook in pages/api/webhook/sheets-sync.php.
-- Reviewed by an admin at /verify-changes; approval copies rows into the live
-- recruiter_profiles / recruiter_reviews tables and deletes the pending row.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Table: pending_profile_changes
-- One row per empId (UNIQUE) — the most recent unverified sheet snapshot.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `pending_profile_changes` (
  `id`         INT(11)      NOT NULL AUTO_INCREMENT,
  `empId`      VARCHAR(50)  NOT NULL,
  `profile_id` VARCHAR(50)  NOT NULL,
  `name`       VARCHAR(150) DEFAULT NULL,
  `title`      VARCHAR(150) DEFAULT NULL,
  `phone`      VARCHAR(30)  DEFAULT NULL,
  `email`      VARCHAR(150) DEFAULT NULL,
  `linkedin`   VARCHAR(255) DEFAULT NULL,
  `source`     ENUM('webhook','sync') NOT NULL DEFAULT 'sync',
  `created_at` TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_pending_emp` (`empId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------------------------
-- Table: pending_profile_reviews
-- Reviews belonging to a pending change. Cascade-deleted with the parent.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `pending_profile_reviews` (
  `id`       INT(11)      NOT NULL AUTO_INCREMENT,
  `empId`    VARCHAR(50)  NOT NULL,
  `position` INT          NOT NULL DEFAULT 0,
  `text`     TEXT,
  `author`   VARCHAR(150) DEFAULT 'Unknown',
  `rating`   DECIMAL(3,1) DEFAULT 5.0,
  PRIMARY KEY (`id`),
  INDEX `idx_pend_rev_emp` (`empId`),
  CONSTRAINT `fk_pend_rev_emp` FOREIGN KEY (`empId`)
    REFERENCES `pending_profile_changes`(`empId`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;

-- ============================================================================
-- MIGRATION NOTES (apply once on existing databases)
-- ============================================================================
-- ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `role` VARCHAR(20) NOT NULL DEFAULT 'user';
-- UPDATE `users` SET `role` = 'admin' WHERE `email` = 'saranraj.s@vdartinc.com';
-- ALTER TABLE `recruiter_profiles` DROP COLUMN IF EXISTS `teamLead`;
-- ALTER TABLE `recruiter_profiles` DROP COLUMN IF EXISTS `leadName`;
