CREATE TABLE `anime` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(160) NOT NULL,
	`title` varchar(255) NOT NULL,
	`originalTitle` varchar(255),
	`synopsis` text,
	`posterUrl` varchar(1000),
	`bannerUrl` varchar(1000),
	`genres` text,
	`releaseYear` int,
	`status` enum('ongoing','completed','upcoming') NOT NULL DEFAULT 'ongoing',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `anime_id` PRIMARY KEY(`id`),
	CONSTRAINT `anime_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `episodes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`seasonId` int NOT NULL,
	`episodeNumber` int NOT NULL,
	`title` varchar(255) NOT NULL,
	`synopsis` text,
	`durationMinutes` int,
	`thumbnailUrl` varchar(1000),
	`videoUrl` varchar(2000),
	`isPublished` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `episodes_id` PRIMARY KEY(`id`),
	CONSTRAINT `episodes_season_id_number_idx` UNIQUE(`seasonId`,`episodeNumber`)
);
--> statement-breakpoint
CREATE TABLE `favorites` (
	`userId` int NOT NULL,
	`animeId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `favorites_userId_animeId_pk` PRIMARY KEY(`userId`,`animeId`)
);
--> statement-breakpoint
CREATE TABLE `seasons` (
	`id` int AUTO_INCREMENT NOT NULL,
	`animeId` int NOT NULL,
	`seasonNumber` int NOT NULL,
	`title` varchar(255),
	`synopsis` text,
	`releaseYear` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `seasons_id` PRIMARY KEY(`id`),
	CONSTRAINT `seasons_anime_id_number_idx` UNIQUE(`animeId`,`seasonNumber`)
);
--> statement-breakpoint
ALTER TABLE `episodes` ADD CONSTRAINT `episodes_seasonId_seasons_id_fk` FOREIGN KEY (`seasonId`) REFERENCES `seasons`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `favorites` ADD CONSTRAINT `favorites_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `favorites` ADD CONSTRAINT `favorites_animeId_anime_id_fk` FOREIGN KEY (`animeId`) REFERENCES `anime`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `seasons` ADD CONSTRAINT `seasons_animeId_anime_id_fk` FOREIGN KEY (`animeId`) REFERENCES `anime`(`id`) ON DELETE cascade ON UPDATE no action;