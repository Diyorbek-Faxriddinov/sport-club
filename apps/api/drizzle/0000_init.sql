CREATE TABLE `attendance` (
	`id` int AUTO_INCREMENT NOT NULL,
	`class_id` int NOT NULL,
	`client_id` int NOT NULL,
	`status` enum('present','late','absent') NOT NULL,
	`marked_by` int,
	`marked_at` datetime(3) NOT NULL,
	CONSTRAINT `attendance_id` PRIMARY KEY(`id`),
	CONSTRAINT `attendance_class_client_uq` UNIQUE(`class_id`,`client_id`)
);
--> statement-breakpoint
CREATE TABLE `audit_log` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int,
	`action` varchar(20) NOT NULL,
	`entity` varchar(20) NOT NULL,
	`entity_id` int,
	`summary` varchar(255) NOT NULL,
	`at` datetime(3) NOT NULL,
	CONSTRAINT `audit_log_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `classes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(100) NOT NULL,
	`date` date NOT NULL,
	`start_time` time NOT NULL,
	`end_time` time NOT NULL,
	`group_id` int,
	`coach_id` int NOT NULL,
	`room` varchar(50),
	`capacity` int,
	CONSTRAINT `classes_id` PRIMARY KEY(`id`),
	CONSTRAINT `classes_time_chk` CHECK(end_time > start_time)
);
--> statement-breakpoint
CREATE TABLE `clients` (
	`id` int AUTO_INCREMENT NOT NULL,
	`full_name` varchar(100) NOT NULL,
	`phone` varchar(20) NOT NULL,
	`gender` enum('male','female'),
	`birth_date` date,
	`group_id` int,
	`note` text,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `clients_id` PRIMARY KEY(`id`),
	CONSTRAINT `clients_phone_unique` UNIQUE(`phone`)
);
--> statement-breakpoint
CREATE TABLE `training_groups` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(50) NOT NULL,
	`description` varchar(200),
	`color` char(7) NOT NULL,
	`coach_id` int,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `training_groups_id` PRIMARY KEY(`id`),
	CONSTRAINT `training_groups_name_unique` UNIQUE(`name`)
);
--> statement-breakpoint
CREATE TABLE `login_attempts` (
	`username` varchar(50) NOT NULL,
	`count` int NOT NULL,
	`locked_until` datetime(3) NOT NULL,
	CONSTRAINT `login_attempts_username` PRIMARY KEY(`username`)
);
--> statement-breakpoint
CREATE TABLE `memberships` (
	`id` int AUTO_INCREMENT NOT NULL,
	`client_id` int NOT NULL,
	`plan_id` int NOT NULL,
	`start_date` date NOT NULL,
	`end_date` date NOT NULL,
	`price` bigint NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `memberships_id` PRIMARY KEY(`id`),
	CONSTRAINT `memberships_dates_chk` CHECK(end_date >= start_date)
);
--> statement-breakpoint
CREATE TABLE `payments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`client_id` int NOT NULL,
	`membership_id` int,
	`amount` bigint NOT NULL,
	`method` enum('cash','card','transfer') NOT NULL,
	`status` enum('paid','pending') NOT NULL,
	`paid_on` date NOT NULL,
	`note` varchar(300),
	`created_by` int,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `payments_id` PRIMARY KEY(`id`),
	CONSTRAINT `payments_amount_chk` CHECK(amount > 0)
);
--> statement-breakpoint
CREATE TABLE `plans` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(50) NOT NULL,
	`description` varchar(200),
	`duration_days` int NOT NULL,
	`price` bigint NOT NULL,
	`visit_limit` int,
	`color` char(7) NOT NULL,
	`is_active` boolean NOT NULL DEFAULT true,
	CONSTRAINT `plans_id` PRIMARY KEY(`id`),
	CONSTRAINT `plans_name_unique` UNIQUE(`name`),
	CONSTRAINT `plans_duration_chk` CHECK(duration_days > 0),
	CONSTRAINT `plans_price_chk` CHECK(price >= 0)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`username` varchar(50) NOT NULL,
	`password_hash` varchar(100) NOT NULL,
	`full_name` varchar(100) NOT NULL,
	`role` enum('admin','coach','owner','accountant','client') NOT NULL,
	`phone` varchar(20),
	`client_id` int,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`last_login_at` datetime(3),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_username_unique` UNIQUE(`username`),
	CONSTRAINT `users_client_id_unique` UNIQUE(`client_id`)
);
--> statement-breakpoint
ALTER TABLE `attendance` ADD CONSTRAINT `attendance_class_id_classes_id_fk` FOREIGN KEY (`class_id`) REFERENCES `classes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attendance` ADD CONSTRAINT `attendance_client_id_clients_id_fk` FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attendance` ADD CONSTRAINT `attendance_marked_by_users_id_fk` FOREIGN KEY (`marked_by`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `audit_log` ADD CONSTRAINT `audit_log_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `classes` ADD CONSTRAINT `classes_group_id_training_groups_id_fk` FOREIGN KEY (`group_id`) REFERENCES `training_groups`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `classes` ADD CONSTRAINT `classes_coach_id_users_id_fk` FOREIGN KEY (`coach_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `clients` ADD CONSTRAINT `clients_group_id_training_groups_id_fk` FOREIGN KEY (`group_id`) REFERENCES `training_groups`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `training_groups` ADD CONSTRAINT `training_groups_coach_id_users_id_fk` FOREIGN KEY (`coach_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `memberships` ADD CONSTRAINT `memberships_client_id_clients_id_fk` FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `memberships` ADD CONSTRAINT `memberships_plan_id_plans_id_fk` FOREIGN KEY (`plan_id`) REFERENCES `plans`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payments` ADD CONSTRAINT `payments_client_id_clients_id_fk` FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payments` ADD CONSTRAINT `payments_membership_id_memberships_id_fk` FOREIGN KEY (`membership_id`) REFERENCES `memberships`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payments` ADD CONSTRAINT `payments_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `users` ADD CONSTRAINT `users_client_id_clients_id_fk` FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `attendance_client_idx` ON `attendance` (`client_id`);--> statement-breakpoint
CREATE INDEX `audit_at_idx` ON `audit_log` (`at`);--> statement-breakpoint
CREATE INDEX `audit_entity_idx` ON `audit_log` (`entity`,`action`);--> statement-breakpoint
CREATE INDEX `classes_date_idx` ON `classes` (`date`,`start_time`);--> statement-breakpoint
CREATE INDEX `classes_coach_date_idx` ON `classes` (`coach_id`,`date`);--> statement-breakpoint
CREATE INDEX `classes_group_date_idx` ON `classes` (`group_id`,`date`);--> statement-breakpoint
CREATE INDEX `clients_full_name_idx` ON `clients` (`full_name`);--> statement-breakpoint
CREATE INDEX `clients_group_idx` ON `clients` (`group_id`);--> statement-breakpoint
CREATE INDEX `memberships_client_dates_idx` ON `memberships` (`client_id`,`start_date`,`end_date`);--> statement-breakpoint
CREATE INDEX `memberships_dates_idx` ON `memberships` (`start_date`,`end_date`);--> statement-breakpoint
CREATE INDEX `payments_paid_on_idx` ON `payments` (`paid_on`);--> statement-breakpoint
CREATE INDEX `payments_client_idx` ON `payments` (`client_id`);--> statement-breakpoint
CREATE INDEX `payments_membership_idx` ON `payments` (`membership_id`);