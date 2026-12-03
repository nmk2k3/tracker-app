CREATE TABLE `fin_wallet` (
	`id` text PRIMARY KEY NOT NULL,
	`key` text,
	`name` text,
	`type` text NOT NULL,
	`opening_balance` integer DEFAULT 0 NOT NULL,
	`start_date` text NOT NULL,
	`archived_at` text,
	`deleted_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "fin_wallet_type_check" CHECK("fin_wallet"."type" IN ('cash', 'bank', 'ewallet')),
	CONSTRAINT "fin_wallet_opening_balance_check" CHECK("fin_wallet"."opening_balance" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `fin_wallet_key_live_unique` ON `fin_wallet` (`key`) WHERE "fin_wallet"."deleted_at" IS NULL;