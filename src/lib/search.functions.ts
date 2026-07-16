import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { searchMulti } from "./tmdb.functions";
import { searchAnime } from "./anilist.functions";
import type { MediaSummary } from "./types";

export const universalSearch = createServerFn({ method: "GET" })
  .inputValidator((i: { q: string }) => z.object({ q: z.string() }).parse(i))
  .handler(async ({ data }) => {
    const q = data.q.trim();
    if (!q)
      return { movies: [], tv: [], anime: [] } as {
        movies: MediaSummary[];
        tv: MediaSummary[];
        anime: MediaSummary[];
      };
    const [tmdbRes, animeRes] = await Promise.all([
      searchMulti({ data: { q } }).catch(() => ({ movies: [], tv: [] })),
      searchAnime({ data: { q } }).catch(() => [] as MediaSummary[]),
    ]);
    // Remove TV rows that are actually anime so they only appear in the anime bucket.
    const animeIds = new Set(animeRes.map((a) => a.id));
    const tv = tmdbRes.tv.filter((t) => !animeIds.has(t.id));
    return { movies: tmdbRes.movies, tv, anime: animeRes };
  });
