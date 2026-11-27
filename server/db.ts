import { and, asc, desc, eq, like, or } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertAnime, InsertEpisode, InsertSeason, InsertUser, anime, episodes, favorites, seasons, users } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    throw new Error("Database is not available");
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function listAnime(options?: { query?: string; status?: "ongoing" | "completed" | "upcoming"; limit?: number; includeUnpublished?: boolean }) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [];
  if (!options?.includeUnpublished) conditions.push(eq(anime.isPublished, true));
  if (options?.status) conditions.push(eq(anime.status, options.status));
  if (options?.query?.trim()) {
    const query = `%${options.query.trim()}%`;
    conditions.push(or(like(anime.slug, query), like(anime.title, query), like(anime.originalTitle, query), like(anime.synopsis, query)));
  }

  return db.select().from(anime)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(anime.updatedAt))
    .limit(Math.min(Math.max(options?.limit ?? 50, 1), 100));
}

export async function getAnimeBySlug(slug: string, includeUnpublished = false) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(anime).where(includeUnpublished ? eq(anime.slug, slug) : and(eq(anime.slug, slug), eq(anime.isPublished, true))).limit(1);
  if (!rows[0]) return undefined;

  const animeSeasons = await db.select().from(seasons)
    .where(eq(seasons.animeId, rows[0].id))
    .orderBy(asc(seasons.seasonNumber));
  const seasonIds = animeSeasons.map(season => season.id);
  const animeEpisodes = seasonIds.length
    ? await db.select().from(episodes).where(or(...seasonIds.map(id => eq(episodes.seasonId, id)))).orderBy(asc(episodes.episodeNumber))
    : [];

  return {
    ...rows[0],
    seasons: animeSeasons.map(season => ({
      ...season,
      episodes: animeEpisodes.filter(episode => episode.seasonId === season.id),
    })),
  };
}

export async function listFavorites(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ anime, createdAt: favorites.createdAt })
    .from(favorites)
    .innerJoin(anime, eq(favorites.animeId, anime.id))
    .where(eq(favorites.userId, userId))
    .orderBy(desc(favorites.createdAt));
}

export async function isFavorite(userId: number, animeId: number) {
  const db = await getDb();
  if (!db) return false;
  const rows = await db.select().from(favorites).where(and(eq(favorites.userId, userId), eq(favorites.animeId, animeId))).limit(1);
  return rows.length > 0;
}

export async function toggleFavorite(userId: number, animeId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  if (await isFavorite(userId, animeId)) {
    await db.delete(favorites).where(and(eq(favorites.userId, userId), eq(favorites.animeId, animeId)));
    return false;
  }
  await db.insert(favorites).values({ userId, animeId });
  return true;
}

export async function createAnime(values: InsertAnime) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.insert(anime).values(values);
  const rows = await db.select().from(anime).where(eq(anime.slug, values.slug)).limit(1);
  return rows[0];
}

export async function updateAnime(id: number, values: Partial<InsertAnime>) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.update(anime).set(values).where(eq(anime.id, id));
  const rows = await db.select().from(anime).where(eq(anime.id, id)).limit(1);
  return rows[0];
}

export async function deleteAnime(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.delete(anime).where(eq(anime.id, id));
  return { success: true } as const;
}

export async function createSeason(values: InsertSeason) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.insert(seasons).values(values);
  const rows = await db.select().from(seasons).where(and(eq(seasons.animeId, values.animeId), eq(seasons.seasonNumber, values.seasonNumber))).limit(1);
  return rows[0];
}

export async function createEpisode(values: InsertEpisode) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.insert(episodes).values(values);
  const rows = await db.select().from(episodes).where(and(eq(episodes.seasonId, values.seasonId), eq(episodes.episodeNumber, values.episodeNumber))).limit(1);
  return rows[0];
}

export async function updateSeason(id: number, values: Partial<InsertSeason>) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.update(seasons).set(values).where(eq(seasons.id, id));
  const rows = await db.select().from(seasons).where(eq(seasons.id, id)).limit(1);
  return rows[0];
}

export async function deleteSeason(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.delete(seasons).where(eq(seasons.id, id));
  return { success: true } as const;
}

export async function updateEpisode(id: number, values: Partial<InsertEpisode>) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.update(episodes).set(values).where(eq(episodes.id, id));
  const rows = await db.select().from(episodes).where(eq(episodes.id, id)).limit(1);
  return rows[0];
}

export async function deleteEpisode(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.delete(episodes).where(eq(episodes.id, id));
  return { success: true } as const;
}
