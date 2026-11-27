import {
  boolean,
  int,
  mysqlEnum,
  mysqlTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * Manus OAuth users. The openId comes from the platform identity service;
 * passwords are never stored in this application.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

/** Published anime records managed by administrators. */
export const anime = mysqlTable("anime", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 160 }).notNull().unique(),
  title: varchar("title", { length: 255 }).notNull(),
  originalTitle: varchar("originalTitle", { length: 255 }),
  synopsis: text("synopsis"),
  posterUrl: varchar("posterUrl", { length: 1000 }),
  bannerUrl: varchar("bannerUrl", { length: 1000 }),
  genres: text("genres"),
  releaseYear: int("releaseYear"),
  status: mysqlEnum("status", ["ongoing", "completed", "upcoming"]).default("ongoing").notNull(),
  isPublished: boolean("isPublished").default(true).notNull(),
  contentStatus: mysqlEnum("contentStatus", ["published", "hidden", "draft", "archived", "trash"]).default("published").notNull(),
  deletedAt: timestamp("deletedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** Seasons belong to one anime and use a stable season number for URLs. */
export const seasons = mysqlTable(
  "seasons",
  {
    id: int("id").autoincrement().primaryKey(),
    animeId: int("animeId").notNull().references(() => anime.id, { onDelete: "cascade" }),
    seasonNumber: int("seasonNumber").notNull(),
    title: varchar("title", { length: 255 }),
    synopsis: text("synopsis"),
    releaseYear: int("releaseYear"),
    contentStatus: mysqlEnum("contentStatus", ["published", "hidden", "draft", "archived", "trash"]).default("published").notNull(),
    deletedAt: timestamp("deletedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    animeSeasonNumber: uniqueIndex("seasons_anime_id_number_idx").on(table.animeId, table.seasonNumber),
  }),
);

/** Episodes hold metadata and only an administrator-provided licensed source URL. */
export const episodes = mysqlTable(
  "episodes",
  {
    id: int("id").autoincrement().primaryKey(),
    seasonId: int("seasonId").notNull().references(() => seasons.id, { onDelete: "cascade" }),
    episodeNumber: int("episodeNumber").notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    synopsis: text("synopsis"),
    durationMinutes: int("durationMinutes"),
    thumbnailUrl: varchar("thumbnailUrl", { length: 1000 }),
    videoUrl: varchar("videoUrl", { length: 2000 }),
    isPublished: boolean("isPublished").default(false).notNull(),
    contentStatus: mysqlEnum("contentStatus", ["published", "hidden", "draft", "archived", "trash"]).default("draft").notNull(),
    deletedAt: timestamp("deletedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    seasonEpisodeNumber: uniqueIndex("episodes_season_id_number_idx").on(table.seasonId, table.episodeNumber),
  }),
);

/** User favorites are durable and scoped to the authenticated Manus user. */
export const favorites = mysqlTable(
  "favorites",
  {
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    animeId: int("animeId").notNull().references(() => anime.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    userAnime: primaryKey({ columns: [table.userId, table.animeId] }),
  }),
);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Anime = typeof anime.$inferSelect;
export type InsertAnime = typeof anime.$inferInsert;
export type Season = typeof seasons.$inferSelect;
export type InsertSeason = typeof seasons.$inferInsert;
export type Episode = typeof episodes.$inferSelect;
export type InsertEpisode = typeof episodes.$inferInsert;
export type Favorite = typeof favorites.$inferSelect;
