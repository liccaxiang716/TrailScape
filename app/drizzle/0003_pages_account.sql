CREATE TABLE `pages_account_grants` (
	`secret_hash` text PRIMARY KEY NOT NULL,
	`stage` text NOT NULL,
	`user_id` text NOT NULL,
	`challenge` text,
	`state` text,
	`expires_at` integer NOT NULL,
	`is_moderator` integer NOT NULL,
	`can_create_worlds` integer NOT NULL,
	`policy_version` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `pages_grants_expiry_idx` ON `pages_account_grants` (`expires_at`);--> statement-breakpoint
CREATE INDEX `pages_grants_user_idx` ON `pages_account_grants` (`user_id`,`stage`);