import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { MediaDetail, MediaSummary } from "./types";

const ANILIST = "https://graphql.anilist.co";

async function anilist<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const res = await fetch(ANILIST, {
    method: "POST",
    headers: { "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`AniList ${res.status}`);
  const json = (await res.json()) as { data: T; errors?: { message: string }[] };
  if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join(", "));
  return json.data;
}

interface AniMediaLite {
  id: number;
  title: { romaji?: string; english?: string; native?: string };
  coverImage: { large?: string; extraLarge?: string };
  bannerImage?: string;
  description?: string;
  averageScore?: number;
  seasonYear?: number;
  genres?: string[];
  format?: string;
}

const toSummary = (m: AniMediaLite): MediaSummary => ({
  id: m.id,
  kind: "anime",
  title: m.title.english || m.title.romaji || m.title.native || "Untitled",
  originalTitle: m.title.native ?? null,
  poster: m.coverImage.extraLarge || m.coverImage.large || null,
  backdrop: m.bannerImage ?? null,
  overview: m.description?.replace(/<[^>]+>/g, "") ?? null,
  rating: m.averageScore != null ? m.averageScore / 10 : null,
  year: m.seasonYear ? String(m.seasonYear) : null,
  genres: m.genres,
  href: `/anime/${m.id}`,
});

const LITE_FIELDS = `
  id
  title { romaji english native }
  coverImage { large extraLarge }
  bannerImage
  description(asHtml: false)
  averageScore
  seasonYear
  genres
  format
`;

export const searchAnime = createServerFn({ method: "GET" })
  .inputValidator((i: { q: string }) => z.object({ q: z.string() }).parse(i))
  .handler(async ({ data }) => {
    if (!data.q.trim()) return [] as MediaSummary[];
    const q = `query($s:String){ Page(perPage:20){ media(search:$s, type:ANIME, sort:SEARCH_MATCH){ ${LITE_FIELDS} } } }`;
    const res = await anilist<{ Page: { media: AniMediaLite[] } }>(q, { s: data.q });
    return res.Page.media.map(toSummary);
  });

async function listBy(sort: string): Promise<MediaSummary[]> {
  const q = `query($sort:[MediaSort]){ Page(perPage:20){ media(type:ANIME, sort:$sort){ ${LITE_FIELDS} } } }`;
  const res = await anilist<{ Page: { media: AniMediaLite[] } }>(q, { sort: [sort] });
  return res.Page.media.map(toSummary);
}

export const getTrendingAnime = createServerFn({ method: "GET" }).handler(() =>
  listBy("TRENDING_DESC"),
);
export const getPopularAnime = createServerFn({ method: "GET" }).handler(() =>
  listBy("POPULARITY_DESC"),
);
export const getTopRatedAnime = createServerFn({ method: "GET" }).handler(() => listBy("SCORE_DESC"));

interface AniMediaFull extends AniMediaLite {
  episodes?: number;
  duration?: number;
  status?: string;
  source?: string;
  season?: string;
  studios: { nodes: { name: string; isAnimationStudio: boolean }[] };
  trailer?: { id: string; site: string } | null;
  characters: {
    edges: {
      role: string;
      node: { id: number; name: { full: string }; image: { medium: string | null } | null };
      voiceActors: { id: number; name: { full: string }; image: { medium: string | null } | null; language: string }[];
    }[];
  };
  relations: { edges: { relationType: string; node: AniMediaLite }[] };
  recommendations: { nodes: { mediaRecommendation: AniMediaLite | null }[] };
  startDate: { year: number | null; month: number | null; day: number | null };
}

export const getAnime = createServerFn({ method: "GET" })
  .inputValidator((i: { id: number }) => z.object({ id: z.coerce.number() }).parse(i))
  .handler(async ({ data }): Promise<MediaDetail> => {
    const q = `query($id:Int){
      Media(id:$id, type:ANIME){
        ${LITE_FIELDS}
        episodes duration status source season
        startDate { year month day }
        studios(isMain:true) { nodes { name isAnimationStudio } }
        trailer { id site }
        characters(sort: ROLE, perPage: 12) {
          edges {
            role
            node { id name { full } image { medium } }
            voiceActors(language: JAPANESE) { id name { full } image { medium } language }
          }
        }
        relations { edges { relationType node { ${LITE_FIELDS} } } }
        recommendations(sort: RATING_DESC, perPage: 12) {
          nodes { mediaRecommendation { ${LITE_FIELDS} } }
        }
      }
    }`;
    const res = await anilist<{ Media: AniMediaFull }>(q, { id: data.id });
    const m = res.Media;
    const base = toSummary(m);
    const cast = m.characters.edges.map((e) => ({
      character: e.node.name.full,
      actor: e.voiceActors[0]?.name.full ?? "Unknown",
      profile: e.voiceActors[0]?.image?.medium ?? e.node.image?.medium ?? null,
    }));
    const startDate =
      m.startDate.year && m.startDate.month && m.startDate.day
        ? `${m.startDate.year}-${String(m.startDate.month).padStart(2, "0")}-${String(m.startDate.day).padStart(2, "0")}`
        : m.startDate.year
          ? String(m.startDate.year)
          : null;
    return {
      ...base,
      status: m.status ?? null,
      runtime: m.duration ?? null,
      episodes: m.episodes ?? null,
      language: "ja",
      studios: m.studios.nodes.filter((s) => s.isAnimationStudio).map((s) => s.name),
      releaseDate: startDate,
      trailerKey: m.trailer?.site === "youtube" ? m.trailer.id : null,
      japaneseTitle: m.title.native ?? null,
      englishTitle: m.title.english ?? null,
      source: m.source ?? null,
      season: [m.season, m.seasonYear].filter(Boolean).join(" "),
      voiceActors: cast,
      similar: m.relations.edges
        .filter((e) => e.node && (e.relationType === "SEQUEL" || e.relationType === "PREQUEL" || e.relationType === "SIDE_STORY" || e.relationType === "ALTERNATIVE"))
        .map((e) => toSummary(e.node))
        .slice(0, 12),
      recommendations: m.recommendations.nodes
        .map((n) => n.mediaRecommendation)
        .filter((n): n is AniMediaLite => !!n)
        .map(toSummary),
    };
  });
