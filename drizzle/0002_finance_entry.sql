CREATE TABLE `fin_category` (
	`id` text PRIMARY KEY NOT NULL,
	`key` text,
	`label` text,
	`kind` text NOT NULL,
	`icon` text NOT NULL,
	`archived_at` text,
	`deleted_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "fin_category_kind_check" CHECK("fin_category"."kind" IN ('income', 'expense'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `fin_category_key_live_unique` ON `fin_category` (`key`) WHERE "fin_category"."deleted_at" IS NULL;--> statement-breakpoint
CREATE TABLE `fin_entry` (
	`entry_id` text PRIMARY KEY NOT NULL,
	`wallet_id` text NOT NULL,
	`category_id` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`entry_id`) REFERENCES `entry`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`wallet_id`) REFERENCES `fin_wallet`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `fin_category`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `fin_entry_wallet_idx` ON `fin_entry` (`wallet_id`);--> statement-breakpoint
CREATE INDEX `fin_entry_category_idx` ON `fin_entry` (`category_id`);