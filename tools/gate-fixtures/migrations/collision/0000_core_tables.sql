CREATE TABLE `entry` (
	`id` text PRIMARY KEY NOT NULL,
	`tracker_id` text NOT NULL,
	`occurred_on` text NOT NULL,
	`value` integer,
	`kind` text,
	`subject_key` text,
	`note` text,
	`deleted_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`tracker_id`) REFERENCES `tracker`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `entry_tracker_occurred_on_idx` ON `entry` (`tracker_id`,`occurred_on`);--> statement-breakpoint
CREATE TABLE `setting` (
	`id` text PRIMARY KEY NOT NULL,
	`key` text NOT NULL,
	`value` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `setting_key_unique` ON `setting` (`key`);--> statement-breakpoint
CREATE TABLE `tracker` (
	`id` text PRIMARY KEY NOT NULL,
	`primitive` text NOT NULL,
	`name` text NOT NULL,
	`settings` text DEFAULT '{}' NOT NULL,
	`privacy` text NOT NULL,
	`privacy_locked` integer DEFAULT false NOT NULL,
	`module_key` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tracker_module_key_unique` ON `tracker` (`module_key`);