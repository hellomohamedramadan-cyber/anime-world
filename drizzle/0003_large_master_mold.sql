ALTER TABLE `anime` ADD `contentStatus` enum('published','hidden','draft','archived','trash') DEFAULT 'published' NOT NULL;--> statement-breakpoint
ALTER TABLE `anime` ADD `deletedAt` timestamp;--> statement-breakpoint
UPDATE `anime` SET `contentStatus` = CASE WHEN `isPublished` = 1 THEN 'published' ELSE 'hidden' END;--> statement-breakpoint
ALTER TABLE `episodes` ADD `contentStatus` enum('published','hidden','draft','archived','trash') DEFAULT 'draft' NOT NULL;--> statement-breakpoint
ALTER TABLE `episodes` ADD `deletedAt` timestamp;--> statement-breakpoint
UPDATE `episodes` SET `contentStatus` = CASE WHEN `isPublished` = 1 THEN 'published' ELSE 'draft' END;--> statement-breakpoint
ALTER TABLE `seasons` ADD `contentStatus` enum('published','hidden','draft','archived','trash') DEFAULT 'published' NOT NULL;--> statement-breakpoint
ALTER TABLE `seasons` ADD `deletedAt` timestamp;
