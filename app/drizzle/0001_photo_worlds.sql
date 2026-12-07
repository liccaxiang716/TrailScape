CREATE TABLE `photo_worlds` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`trail_id` text NOT NULL,
	`submission_key` text NOT NULL,
	`fingerprint` text NOT NULL,
	`created_at` integer NOT NULL,
	`stage` text NOT NULL,
	`operation_id` text,
	`payload` text DEFAULT '{}' NOT NULL,
	`error` text,
	`published` integer DEFAULT 0 NOT NULL,
	`lease_token` text,
	`lease_until` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `profiles`(`user_id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `world_submission_idx` ON `photo_worlds` (`owner_id`,`trail_id`,`submission_key`);--> statement-breakpoint
CREATE INDEX `world_fingerprint_idx` ON `photo_worlds` (`owner_id`,`trail_id`,`fingerprint`);--> statement-breakpoint
CREATE INDEX `world_quota_idx` ON `photo_worlds` (`created_at`,`stage`);--> statement-breakpoint
CREATE INDEX `world_gallery_idx` ON `photo_worlds` (`trail_id`,`published`,`created_at`);