CREATE TABLE `repositories` (
	`id` text PRIMARY KEY,
	`name` text NOT NULL,
	`artifacts_name` text NOT NULL UNIQUE,
	`description` text,
	`visibility` text DEFAULT 'private' NOT NULL,
	`created_by_id` text,
	`forked_from_id` text,
	`pushed_at` text,
	`archived_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT `fk_repositories_created_by_id_users_id_fk` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
	CONSTRAINT `fk_repositories_forked_from_id_repositories_id_fk` FOREIGN KEY (`forked_from_id`) REFERENCES `repositories`(`id`) ON DELETE SET NULL
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY,
	`name` text NOT NULL,
	`email` text NOT NULL UNIQUE,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `repositories_name_idx` ON `repositories` (lower("name"));--> statement-breakpoint
CREATE INDEX `repositories_pushed_at_idx` ON `repositories` (`pushed_at`);