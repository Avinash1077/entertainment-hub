// Anime module — now backed by TMDb as the primary data source.
// AniList is used only as OPTIONAL enrichment (see anilist.server.ts) and
// never causes the anime pages to fail if it's unavailable.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { IMG, tmdb } from "./tmdb.server";
import type { MediaDetail, MediaSummary } from "./types";

interface TmdbTv {
  id: number;
  name: string;
  original_name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  first_air_date?: string;
  genre_ids?: number[];
  genres?: { id: number; name: string }[];
  original_language?: string;
  origin_country?: string[];
  media_type?: string;
}

const ANIMATION_GENRE_ID = 16;

export function isAnimeTv(t: TmdbTv): boolean {
  const lang = t.original_language;
  const oc = t.origin_country ?? [];
  const gids = t.genre_ids ?? t.genres?.map((g) => g.id) ?? [];
  return lang === "ja" && (gids.includes(ANIMATION_GENRE_ID) || oc.includes("JP"));
}

const toAnimeSummary = (t: TmdbTv): MediaSummary => ({
  id: t.id,
  kind: "anime",
  title: t.name,
  originalTitle: t.original_name,
  poster: IMG.poster(t.poster_path),
  backdrop: IMG.backdrop(t.backdrop_path),
  overview: t.overview ?? null,
  rating: t.vote_average ?? null,
  year: t.first_air_date ? t.first_air_date.slice(0, 4) : null,
  genres: t.genres?.map((g) => g.name),
  href: `/anime/${t.id}`,
});

const ANIME_BASE: Record<string, string | number> = {
  with_genres: ANIMATION_GENRE_ID,
  with_original_language: "ja",
};

async function discoverAnimeList(
  extra: Record<string, string | number> = {},
): Promise<MediaSummary[]> {
  const res = await tmdb<{ results: TmdbTv[] }>("/discover/tv", { ...ANIME_BASE, ...extra });
  return res.results.map(toAnimeSummary);
}

export const getTrendingAnime = createServerFn({ method: "GET" }).handler(async () => {
  // Weekly trending TV filtered to Japanese animation
  try {
    const res = await tmdb<{ results: TmdbTv[] }>("/trending/tv/week");
    const filtered = res.results.filter(isAnimeTv);
    if (filtered.length >= 6) return filtered.map(toAnimeSummary);
  } catch {
    // fall through
  }
  return discoverAnimeList({ sort_by: "popularity.desc" });
});

export const getPopularAnime = createServerFn({ method: "GET" }).handler(() =>
  discoverAnimeList({ sort_by: "popularity.desc" }),
);

export const getTopRatedAnime = createServerFn({ method: "GET" }).handler(() =>
  discoverAnimeList({ sort_by: "vote_average.desc", "vote_count.gte": 200 }),
);

export const searchAnime = createServerFn({ method: "GET" })
  .inputValidator((i: { q: string }) => z.object({ q: z.string() }).parse(i))
  .handler(async ({ data }): Promise<MediaSummary[]> => {
    const q = data.q.trim();
    if (!q) return [];
    const res = await tmdb<{ results: TmdbTv[] }>("/search/tv", { query: q });
    return res.results.filter(isAnimeTv).map(toAnimeSummary);
  });

// ---------- Detail (TMDb primary + optional AniList extras) ----------

interface TmdbCredits {
  cast: { id: number; name: string; character?: string; profile_path?: string | null }[];
  crew: { id: number; name: string; job: string }[];
}
interface TmdbVideos {
  results: { key: string; site: string; name: string; type: string; official?: boolean }[];
}

export const getAnime = createServerFn({ method: "GET" })
  .inputValidator((i: { id: number }) => z.object({ id: z.coerce.number() }).parse(i))
  .handler(async ({ data }): Promise<MediaDetail> => {
    const raw = await tmdb<
      TmdbTv & {
        credits: TmdbCredits;
        videos: TmdbVideos;
        similar: { results: TmdbTv[] };
        recommendations: { results: TmdbTv[] };
        episode_run_time?: number[];
        number_of_seasons?: number;
        number_of_episodes?: number;
        status?: string;
        production_companies?: { name: string }[];
        seasons?: {
          season_number: number;
          name: string;
          episode_count: number;
          air_date: string | null;
          poster_path: string | null;
        }[];
      }
    >(`/tv/${data.id}`, {
      append_to_response: "credits,videos,similar,recommendations",
    });

    const summary = toAnimeSummary(raw);
    const trailer =
      raw.videos.results.find(
        (v) => v.site === "YouTube" && v.type === "Trailer" && v.official,
      ) ||
      raw.videos.results.find((v) => v.site === "YouTube" && v.type === "Trailer") ||
      raw.videos.results.find((v) => v.site === "YouTube");

    const detail: MediaDetail = {
      ...summary,
      status: raw.status ?? null,
      runtime: raw.episode_run_time?.[0] ?? null,
      language: raw.original_language ?? "ja",
      studios: raw.production_companies?.map((p) => p.name),
      releaseDate: raw.first_air_date ?? null,
      trailerKey: trailer?.key ?? null,
      seasons: raw.number_of_seasons ?? null,
      episodes: raw.number_of_episodes ?? null,
      episodeRuntime: raw.episode_run_time,
      seasonList: raw.seasons?.map((s) => ({
        number: s.season_number,
        name: s.name,
        episodeCount: s.episode_count,
        airDate: s.air_date,
        poster: IMG.poster(s.poster_path),
      })),
      cast: raw.credits.cast.slice(0, 20).map((c) => ({
        id: c.id,
        name: c.name,
        character: c.character ?? null,
        profile: IMG.profile(c.profile_path ?? null),
      })),
      similar: raw.similar.results.map(toAnimeSummary).slice(0, 12),
      recommendations: raw.recommendations.results.map(toAnimeSummary).slice(0, 12),
    };

    // OPTIONAL: enrich with AniList metadata. Any failure is swallowed.
    try {
      const { getAniListExtras } = await import("./anilist.server");
      const extras = await getAniListExtras(summary.title, summary.year);
      if (extras) {
        if (extras.japaneseTitle) detail.japaneseTitle = extras.japaneseTitle;
        if (extras.englishTitle) detail.englishTitle = extras.englishTitle;
        if (extras.source) detail.source = extras.source;
        if (extras.season) detail.season = extras.season;
        if (extras.studios.length) detail.studios = extras.studios;
        if (extras.voiceActors.length) detail.voiceActors = extras.voiceActors;
      }
    } catch {
      // silently ignore
    }

    return detail;
  });

// ---------- Discover / Filters ----------

export interface AnimeDiscoverParams {
  genre?: string; // additional TV genre id (as string)
  year?: number;
  minRating?: number;
  sort?: string;
  page?: number;
}

const animeDiscoverSchema = z.object({
  genre: z.string().optional(),
  year: z.coerce.number().optional(),
  minRating: z.coerce.number().optional(),
  sort: z.string().optional(),
  page: z.coerce.number().optional(),
});

export const discoverAnime = createServerFn({ method: "GET" })
  .inputValidator((i: AnimeDiscoverParams) => animeDiscoverSchema.parse(i))
  .handler(async ({ data }) => {
    const params: Record<string, string | number> = {
      ...ANIME_BASE,
      sort_by: data.sort || "popularity.desc",
      page: data.page ?? 1,
    };
    if (data.genre) params.with_genres = `${ANIMATION_GENRE_ID},${data.genre}`;
    if (data.year) params.first_air_date_year = data.year;
    if (data.minRating) params["vote_average.gte"] = data.minRating;
    const raw = await tmdb<{ results: TmdbTv[]; total_pages: number }>("/discover/tv", params);
    return {
      results: raw.results.map(toAnimeSummary),
      totalPages: Math.min(raw.total_pages, 500),
    };
  });

export const getAnimeGenres = createServerFn({ method: "GET" }).handler(async () => {
  const raw = await tmdb<{ genres: { id: number; name: string }[] }>("/genre/tv/list");
  // Exclude Animation itself (always applied) and news/reality/talk
  const drop = new Set([ANIMATION_GENRE_ID, 10763, 10764, 10767]);
  return raw.genres.filter((g) => !drop.has(g.id)).map((g) => g.name);
});
