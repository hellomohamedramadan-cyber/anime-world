import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { createAnime, createEpisode, createSeason, deleteAnime, deleteEpisode, deleteSeason, getAnimeBySlug, getContentStats, listAnime, listFavorites, permanentlyDeleteAnime, permanentlyDeleteEpisode, permanentlyDeleteSeason, restoreAnime, setAnimeStatus, setEpisodeStatus, setSeasonStatus, toggleFavorite, updateAnime, updateEpisode, updateSeason } from "./db";
import { decodeDataUrl, storagePut } from "./storage";
import { z } from "zod";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  catalog: router({
    list: publicProcedure.input(z.object({ query: z.string().optional(), status: z.enum(["ongoing", "completed", "upcoming"]).optional(), limit: z.number().int().positive().max(100).optional() }).optional()).query(({ input }) => listAnime(input)),
    bySlug: publicProcedure.input(z.object({ slug: z.string().min(1) })).query(({ input }) => getAnimeBySlug(input.slug)),
  }),
  favorites: router({
    list: protectedProcedure.query(({ ctx }) => listFavorites(ctx.user.id)),
    toggle: protectedProcedure.input(z.object({ animeId: z.number().int().positive() })).mutation(({ ctx, input }) => toggleFavorite(ctx.user.id, input.animeId)),
  }),
  admin: router({
    list: adminProcedure.input(z.object({ query: z.string().optional(), status: z.enum(["ongoing", "completed", "upcoming"]).optional(), contentStatus: z.enum(["published", "hidden", "draft", "archived", "trash"]).optional(), limit: z.number().int().positive().max(200).optional() }).optional()).query(({ input }) => listAnime({ ...input, includeUnpublished: true, includeTrash: true })),
    stats: adminProcedure.query(() => getContentStats()),
    bySlug: adminProcedure.input(z.object({ slug: z.string().min(1) })).query(({ input }) => getAnimeBySlug(input.slug, true)),
    uploadImage: adminProcedure.input(z.object({ filename: z.string().min(1).max(120), dataUrl: z.string().min(1).max(12_000_000) })).mutation(async ({ input }) => {
      const { buffer, contentType } = decodeDataUrl(input.dataUrl);
      const extension = contentType.split("/")[1].replace("jpeg", "jpg");
      const safeName = input.filename.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "image";
      return storagePut(`animeworld/${safeName}.${extension}`, buffer, contentType);
    }),
    createAnime: adminProcedure.input(z.object({ slug: z.string().min(1).max(160), title: z.string().min(1).max(255), originalTitle: z.string().max(255).optional(), synopsis: z.string().optional(), posterUrl: z.string().url().max(1000).optional(), bannerUrl: z.string().url().max(1000).optional(), genres: z.string().optional(), releaseYear: z.number().int().optional(), status: z.enum(["ongoing", "completed", "upcoming"]).optional(), isPublished: z.boolean().optional() })).mutation(({ input }) => createAnime(input)),
    updateAnime: adminProcedure.input(z.object({ id: z.number().int().positive(), data: z.object({ slug: z.string().min(1).max(160).optional(), title: z.string().min(1).max(255).optional(), originalTitle: z.string().max(255).nullable().optional(), synopsis: z.string().nullable().optional(), posterUrl: z.string().url().max(1000).nullable().optional(), bannerUrl: z.string().url().max(1000).nullable().optional(), genres: z.string().nullable().optional(), releaseYear: z.number().int().nullable().optional(), status: z.enum(["ongoing", "completed", "upcoming"]).optional(), isPublished: z.boolean().optional() }) })).mutation(({ input }) => updateAnime(input.id, input.data)),
    deleteAnime: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteAnime(input.id)),
    setAnimeStatus: adminProcedure.input(z.object({ id: z.number().int().positive(), contentStatus: z.enum(["published", "hidden", "draft", "archived", "trash"]) })).mutation(({ input }) => setAnimeStatus(input.id, input.contentStatus)),
    restoreAnime: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => restoreAnime(input.id)),
    permanentlyDeleteAnime: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => permanentlyDeleteAnime(input.id)),
    createSeason: adminProcedure.input(z.object({ animeId: z.number().int().positive(), seasonNumber: z.number().int().positive(), title: z.string().max(255).optional(), synopsis: z.string().optional(), releaseYear: z.number().int().optional() })).mutation(({ input }) => createSeason(input)),
    createEpisode: adminProcedure.input(z.object({ seasonId: z.number().int().positive(), episodeNumber: z.number().int().positive(), title: z.string().min(1).max(255), synopsis: z.string().optional(), durationMinutes: z.number().int().positive().optional(), thumbnailUrl: z.string().url().max(1000).optional(), videoUrl: z.string().url().max(2000).refine(value => value.startsWith("https://"), "يجب أن يكون مصدر الفيديو HTTPS").optional(), isPublished: z.boolean().optional() })).mutation(({ input }) => createEpisode(input)),
    updateSeason: adminProcedure.input(z.object({ id: z.number().int().positive(), data: z.object({ seasonNumber: z.number().int().positive().optional(), title: z.string().max(255).nullable().optional(), synopsis: z.string().nullable().optional(), releaseYear: z.number().int().nullable().optional() }) })).mutation(({ input }) => updateSeason(input.id, input.data)),
    deleteSeason: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteSeason(input.id)),
    setSeasonStatus: adminProcedure.input(z.object({ id: z.number().int().positive(), contentStatus: z.enum(["published", "hidden", "draft", "archived", "trash"]) })).mutation(({ input }) => setSeasonStatus(input.id, input.contentStatus)),
    permanentlyDeleteSeason: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => permanentlyDeleteSeason(input.id)),
    updateEpisode: adminProcedure.input(z.object({ id: z.number().int().positive(), data: z.object({ episodeNumber: z.number().int().positive().optional(), title: z.string().min(1).max(255).optional(), synopsis: z.string().nullable().optional(), durationMinutes: z.number().int().positive().nullable().optional(), thumbnailUrl: z.string().url().max(1000).nullable().optional(), videoUrl: z.string().url().max(2000).refine(value => value.startsWith("https://"), "يجب أن يكون مصدر الفيديو HTTPS").nullable().optional(), isPublished: z.boolean().optional() }) })).mutation(({ input }) => updateEpisode(input.id, input.data)),
    deleteEpisode: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteEpisode(input.id)),
    setEpisodeStatus: adminProcedure.input(z.object({ id: z.number().int().positive(), contentStatus: z.enum(["published", "hidden", "draft", "archived", "trash"]) })).mutation(({ input }) => setEpisodeStatus(input.id, input.contentStatus)),
    permanentlyDeleteEpisode: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => permanentlyDeleteEpisode(input.id)),
  }),
});

export type AppRouter = typeof appRouter;
