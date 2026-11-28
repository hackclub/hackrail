ALTER TABLE `users` ADD `referral_code` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `referred_by` text DEFAULT '' NOT NULL;