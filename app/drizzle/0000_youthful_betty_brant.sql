CREATE TABLE `journeys` (
	`user_id` text NOT NULL,
	`trail_id` text NOT NULL,
	`state_json` text NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `trail_id`),
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`user_id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `media` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`object_key` text NOT NULL,
	`content_type` text NOT NULL,
	`byte_size` integer NOT NULL,
	`status` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `profiles`(`user_id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `media_owner_idx` ON `media` (`owner_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `media_object_key_idx` ON `media` (`object_key`);--> statement-breakpoint
CREATE TABLE `notes` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`trail_id` text NOT NULL,
	`checkpoint_id` text NOT NULL,
	`type` text NOT NULL,
	`text` text NOT NULL,
	`media_id` text,
	`idempotency_key` text NOT NULL,
	`created_at` text NOT NULL,
	`hidden_at` text,
	`deleted_at` text,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`user_id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`media_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `notes_user_idempotency_idx` ON `notes` (`user_id`,`idempotency_key`);--> statement-breakpoint
CREATE INDEX `notes_checkpoint_page_idx` ON `notes` (`trail_id`,`checkpoint_id`,`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `notes_media_visibility_idx` ON `notes` (`media_id`,`hidden_at`,`deleted_at`);--> statement-breakpoint
CREATE TABLE `profiles` (
	`user_id` text PRIMARY KEY NOT NULL,
	`display_name` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `rate_limits` (
	`user_id` text NOT NULL,
	`action` text NOT NULL,
	`window_start` integer NOT NULL,
	`count` integer NOT NULL,
	PRIMARY KEY(`user_id`, `action`),
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`user_id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `reports` (
	`id` text PRIMARY KEY NOT NULL,
	`note_id` text NOT NULL,
	`reporter_id` text NOT NULL,
	`reason` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`note_id`) REFERENCES `notes`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`reporter_id`) REFERENCES `profiles`(`user_id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reports_note_user_idx` ON `reports` (`note_id`,`reporter_id`);--> statement-breakpoint
CREATE INDEX `reports_page_idx` ON `reports` (`created_at`,`id`);--> statement-breakpoint
CREATE TABLE `visits` (
	`user_id` text NOT NULL,
	`trail_id` text NOT NULL,
	`checkpoint_id` text NOT NULL,
	`method` text NOT NULL,
	`distance_meters` real NOT NULL,
	`accuracy_meters` real NOT NULL,
	`observed_at` text NOT NULL,
	`checked_in_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `trail_id`, `checkpoint_id`),
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`user_id`) ON UPDATE no action ON DELETE no action
);
