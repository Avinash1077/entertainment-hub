import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { IMG, tmdb, fetchSeasonEpisodes } from "./tmdb.server";
import type { MediaDetail, MediaSummary } from "./types";

interface TmdbMovie {
  id: number;
  title: string;
  original_title?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  release_date?: string;
  genre_ids?: number[];
  genres?: { id: number; name: string }[];
}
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
}
interface TmdbMulti extends TmdbMovie, TmdbTv {
  media_type: "movie" | "tv" | "person";
}

const movieToSummary = (m: TmdbMovie): MediaSummary => ({
  id: m.id,
  kind: "movie",
  title: m.title,
  originalTitle: m.original_title,
  poster: IMG.poster(m.poster_path),
  backdrop: IMG.backdrop(m.backdrop_path),
  overview: m.overview ?? null,
  rating: m.vote_average ?? null,
  year: m.release_date ? m.release_date.slice(0, 4) : null,
  genres: m.genres?.map((g) => g.name),
  href: `/movie/${m.id}`,
});

const tvToSummary = (t: TmdbTv): MediaSummary => ({
  id: t.id,
  kind: "tv",
  title: t.name,
  originalTitle: t.original_name,
  poster: IMG.poster(t.poster_path),
  backdrop: IMG.backdrop(t.backdrop_path),
  overview: t.overview ?? null,
  rating: t.vote_average ?? null,
  year: t.first_air_date ? t.first_air_date.slice(0, 4) : null,
  genres: t.genres?.map((g) => g.name),
  href: `/tv/${t.id}`,
});

async function fetchList(path: string): Promise<MediaSummary[]> {
  const isTvPath = path.includes("/tv/");
  if (isTvPath) {
    const data = await tmdb<{ results: TmdbTv[] }>(path);
    return data.results.map(tvToSummary);
  }
  const data = await tmdb<{ results: TmdbMovie[] }>(path);
  return data.results.map(movieToSummary);
}

export const getTrending = createServerFn({ method: "GET" })
  .inputValidator((i: { window?: "day" | "week" } | undefined) => i ?? {})
  .handler(async ({ data }) => {
    const win = data.window ?? "week";
    const res = await tmdb<{ results: TmdbMulti[] }>(`/trending/all/${win}`);
    return res.results
      .filter((r) => r.media_type === "movie" || r.media_type === "tv")
      .map((r) => (r.media_type === "tv" ? tvToSummary(r) : movieToSummary(r)));
  });

export const getPopularMovies = createServerFn({ method: "GET" }).handler(() =>
  fetchList("/movie/popular"),
);
export const getPopularTv = createServerFn({ method: "GET" }).handler(() =>
  fetchList("/tv/popular"),
);
export const getTopRatedMovies = createServerFn({ method: "GET" }).handler(() =>
  fetchList("/movie/top_rated"),
);
export const getTopRatedTv = createServerFn({ method: "GET" }).handler(() =>
  fetchList("/tv/top_rated"),
);
export const getUpcomingMovies = createServerFn({ method: "GET" }).handler(() =>
  fetchList("/movie/upcoming"),
);

export const searchMulti = createServerFn({ method: "GET" })
  .inputValidator((i: { q: string }) => z.object({ q: z.string() }).parse(i))
  .handler(async ({ data }) => {
    if (!data.q.trim()) return { movies: [], tv: [] };
    const res = await tmdb<{ results: TmdbMulti[] }>("/search/multi", { query: data.q });
    const movies: MediaSummary[] = [];
    const tv: MediaSummary[] = [];
    for (const r of res.results) {
      if (r.media_type === "movie") movies.push(movieToSummary(r));
      else if (r.media_type === "tv") tv.push(tvToSummary(r));
    }
    return { movies, tv };
  });

interface TmdbCredits {
  cast: { id: number; name: string; character?: string; profile_path?: string | null }[];
  crew: { id: number; name: string; job: string }[];
}
interface TmdbVideos {
  results: { key: string; site: string; name: string; type: string; official?: boolean }[];
}

async function detailBase(kind: "movie" | "tv", id: number) {
  const append = "credits,videos,similar,recommendations";
  const raw = await tmdb<
    (TmdbMovie & TmdbTv) & {
      credits: TmdbCredits;
      videos: TmdbVideos;
      similar: { results: (TmdbMovie | TmdbTv)[] };
      recommendations: { results: (TmdbMovie | TmdbTv)[] };
      runtime?: number;
      episode_run_time?: number[];
      number_of_seasons?: number;
      number_of_episodes?: number;
      seasons?: {
        season_number: number;
        name: string;
        episode_count: number;
        air_date: string | null;
        poster_path: string | null;
      }[];
      status?: string;
      original_language?: string;
      production_companies?: { name: string }[];
    }
  >(`/${kind}/${id}`, { append_to_response: append });

  const summary = kind === "movie" ? movieToSummary(raw as TmdbMovie) : tvToSummary(raw as TmdbTv);
  const trailer =
    raw.videos.results.find((v) => v.site === "YouTube" && v.type === "Trailer" && v.official) ||
    raw.videos.results.find((v) => v.site === "YouTube" && v.type === "Trailer") ||
    raw.videos.results.find((v) => v.site === "YouTube");
  const director = raw.credits.crew.find((c) => c.job === "Director")?.name ?? null;

  const detail: MediaDetail = {
    ...summary,
    status: raw.status ?? null,
    runtime: raw.runtime ?? raw.episode_run_time?.[0] ?? null,
    language: raw.original_language ?? null,
    studios: raw.production_companies?.map((p) => p.name),
    releaseDate: (raw as TmdbMovie).release_date ?? (raw as TmdbTv).first_air_date ?? null,
    trailerKey: trailer?.key ?? null,
    director,
    cast: raw.credits.cast.slice(0, 20).map((c) => ({
      id: c.id,
      name: c.name,
      character: c.character ?? null,
      profile: IMG.profile(c.profile_path ?? null),
    })),
    similar: raw.similar.results
      .slice(0, 12)
      .map((r) => (kind === "movie" ? movieToSummary(r as TmdbMovie) : tvToSummary(r as TmdbTv))),
    recommendations: raw.recommendations.results
      .slice(0, 12)
      .map((r) => (kind === "movie" ? movieToSummary(r as TmdbMovie) : tvToSummary(r as TmdbTv))),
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
  };
  return detail;
}

export const getMovie = createServerFn({ method: "GET" })
  .inputValidator((i: { id: number }) => z.object({ id: z.coerce.number() }).parse(i))
  .handler(({ data }) => detailBase("movie", data.id));

export const getTv = createServerFn({ method: "GET" })
  .inputValidator((i: { id: number }) => z.object({ id: z.coerce.number() }).parse(i))
  .handler(({ data }) => detailBase("tv", data.id));

// ---------- Discover / Filters ----------

export interface DiscoverParams {
  kind: "movie" | "tv";
  genre?: number;
  language?: string;
  year?: number;
  minRating?: number;
  sort?: string;
  page?: number;
}

const discoverSchema = z.object({
  kind: z.enum(["movie", "tv"]),
  genre: z.coerce.number().optional(),
  language: z.string().optional(),
  year: z.coerce.number().optional(),
  minRating: z.coerce.number().optional(),
  sort: z.string().optional(),
  page: z.coerce.number().optional(),
});

export const discoverTmdb = createServerFn({ method: "GET" })
  .inputValidator((i: DiscoverParams) => discoverSchema.parse(i))
  .handler(async ({ data }) => {
    const params: Record<string, string | number> = {
      sort_by: data.sort || "popularity.desc",
      page: data.page ?? 1,
      include_adult: "false",
    };
    if (data.genre) params.with_genres = data.genre;
    if (data.language) params.with_original_language = data.language;
    if (data.minRating) params["vote_average.gte"] = data.minRating;
    if (data.year) {
      if (data.kind === "movie") params.primary_release_year = data.year;
      else params.first_air_date_year = data.year;
    }
    const path = data.kind === "movie" ? "/discover/movie" : "/discover/tv";
    const raw = await tmdb<{ results: (TmdbMovie | TmdbTv)[]; total_pages: number }>(path, params);
    const results = raw.results.map((r) =>
      data.kind === "movie" ? movieToSummary(r as TmdbMovie) : tvToSummary(r as TmdbTv),
    );
    return { results, totalPages: Math.min(raw.total_pages, 500) };
  });

export const getTmdbGenres = createServerFn({ method: "GET" })
  .inputValidator((i: { kind: "movie" | "tv" }) => z.object({ kind: z.enum(["movie", "tv"]) }).parse(i))
  .handler(async ({ data }) => {
    const raw = await tmdb<{ genres: { id: number; name: string }[] }>(`/genre/${data.kind}/list`);
    return raw.genres;
  });

export const getSeasonEpisodes = createServerFn({ method: "GET" })
  .inputValidator((i: { tvId: number; season: number }) =>
    z.object({ tvId: z.coerce.number(), season: z.coerce.number() }).parse(i),
  )
  .handler(({ data }) => fetchSeasonEpisodes(data.tvId, data.season));
