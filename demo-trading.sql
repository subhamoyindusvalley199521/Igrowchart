-- Demo registration and simulated trading account tables.
-- Safe to re-run: these statements do not drop or reset existing data.
-- Change `igrowdb` to match DB_NAME in the application configuration if needed.

CREATE DATABASE IF NOT EXISTS `igrowdb`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `igrowdb`;

CREATE TABLE IF NOT EXISTS `demo_users` (
  `id` VARCHAR(100) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `address` TEXT NOT NULL,
  `contact_number` VARCHAR(40) NOT NULL,
  `email` VARCHAR(254) NOT NULL,
  `password_hash` VARCHAR(180) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_demo_users_email` (`email`)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `demo_accounts` (
  `user_id` VARCHAR(100) NOT NULL,
  `balance` DECIMAL(20,8) NOT NULL DEFAULT 2000.00000000,
  `positions` JSON NOT NULL,
  `history` JSON NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
