import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { createAnime, createEpisode, createSeason, deleteAnime, deleteEpisode, deleteSeason, getAnimeBySlug, listAnime, listFavorites, toggleFavorite, updateAnime, updateEpisode, updateSeason } from "./db";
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
    createAnime: adminProcedure.input(z.object({ slug: z.string().min(1).max(160), title: z.string().min(1).max(255), originalTitle: z.string().max(255).optional(), synopsis: z.string().optional(), posterUrl: z.string().url().max(1000).optional(), bannerUrl: z.string().url().max(1000).optional(), genres: z.string().optional(), releaseYear: z.number().int().optional(), status: z.enum(["ongoing", "completed", "upcoming"]).optional() })).mutation(({ input }) => createAnime(input)),
    updateAnime: adminProcedure.input(z.object({ id: z.number().int().positive(), data: z.object({ slug: z.string().min(1).max(160).optional(), title: z.string().min(1).max(255).optional(), originalTitle: z.string().max(255).nullable().optional(), synopsis: z.string().nullable().optional(), posterUrl: z.string().url().max(1000).nullable().optional(), bannerUrl: z.string().url().max(1000).nullable().optional(), genres: z.string().nullable().optional(), releaseYear: z.number().int().nullable().optional(), status: z.enum(["ongoing", "completed", "upcoming"]).optional() }) })).mutation(({ input }) => updateAnime(input.id, input.data)),
    deleteAnime: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteAnime(input.id)),
    createSeason: adminProcedure.input(z.object({ animeId: z.number().int().positive(), seasonNumber: z.number().int().positive(), title: z.string().max(255).optional(), synopsis: z.string().optional(), releaseYear: z.number().int().optional() })).mutation(({ input }) => createSeason(input)),
    createEpisode: adminProcedure.input(z.object({ seasonId: z.number().int().positive(), episodeNumber: z.number().int().positive(), title: z.string().min(1).max(255), synopsis: z.string().optional(), durationMinutes: z.number().int().positive().optional(), thumbnailUrl: z.string().url().max(1000).optional(), videoUrl: z.string().url().max(2000).refine(value => value.startsWith("https://"), "يجب أن يكون مصدر الفيديو HTTPS").optional(), isPublished: z.boolean().optional() })).mutation(({ input }) => createEpisode(input)),
    updateSeason: adminProcedure.input(z.object({ id: z.number().int().positive(), data: z.object({ seasonNumber: z.number().int().positive().optional(), title: z.string().max(255).nullable().optional(), synopsis: z.string().nullable().optional(), releaseYear: z.number().int().nullable().optional() }) })).mutation(({ input }) => updateSeason(input.id, input.data)),
    deleteSeason: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteSeason(input.id)),
    updateEpisode: adminProcedure.input(z.object({ id: z.number().int().positive(), data: z.object({ episodeNumber: z.number().int().positive().optional(), title: z.string().min(1).max(255).optional(), synopsis: z.string().nullable().optional(), durationMinutes: z.number().int().positive().nullable().optional(), thumbnailUrl: z.string().url().max(1000).nullable().optional(), videoUrl: z.string().url().max(2000).refine(value => value.startsWith("https://"), "يجب أن يكون مصدر الفيديو HTTPS").nullable().optional(), isPublished: z.boolean().optional() }) })).mutation(({ input }) => updateEpisode(input.id, input.data)),
    deleteEpisode: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteEpisode(input.id)),
  }),
});

export type AppRouter = typeof appRouter;
