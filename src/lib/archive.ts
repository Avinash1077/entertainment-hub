// Browser-only Internet Archive (public-domain films) helpers.
// Fetched client-side: the viewer's browser talks to archive.org directly,
// no API key needed. Do not call from loaders / server functions.

import type { MediaSummary } from "./types";

const SEARCH_BASE = "https://archive.org/advancedsearch.php";
const METADATA_BASE = "https://archive.org/metadata";

export interface ClassicCollection {
  value: string;
  label: string;
  /** archive.org collection identifier, or "" for all feature films */
  id: string;
}

export const CLASSIC_COLLECTIONS: ClassicCollection[] = [
  { value: "all", label: "All free movies", id: "feature_films" },
  { value: "noir", label: "Film Noir", id: "film_noir" },
  { value: "scifi", label: "Sci-Fi & Horror", id: "SciFi_Horror" },
  { value: "cartoons", label: "Classic Cartoons", id: "ClassicCartoons" },
  { value: "tv", label: "Classic TV", id: "ClassicTV" },
  { value: "comedy", label: "Comedy", id: "DomesticAndForeignComedies" },
];

export const CLASSIC_SORTS = [
  { value: "-downloads", label: "Most watched" },
  { value: "-avg_rating", label: "Top rated" },
  { value: "-year", label: "Newest" },
  { value: "year", label: "Oldest" },
] as const;

export type ClassicSort = (typeof CLASSIC_SORTS)[number]["value"];

const first = (v: unknown): string | null =>
  Array.isArray(v) ? ((v[0] as string) ?? null) : ((v as string) ?? null);

export const classicToSummary = (doc: Record<string, unknown>): MediaSummary => {
  const id = doc.identifier as string;
  const year = first(doc.year);
  return {
    id,
    kind: "classic",
    title: (doc.title as string) ?? id,
    originalTitle: null,
    poster: `https://archive.org/services/img/${id}`,
    backdrop: null,
    overview: (first(doc.description) ?? "").slice(0, 400) || null,
    rating: typeof doc.avg_rating === "number" ? doc.avg_rating : null,
    year: year ? String(year).slice(0, 4) : null,
    genres: [],
    href: `/free/${id}`,
  };
};

export async function searchClassics(opts: {
  collection: ClassicCollection;
  sort: ClassicSort;
  page?: number;
  rows?: number;
  q?: string;
}): Promise<MediaSummary[]> {
  const clauses = ["mediatype:(movies)", `collection:(${opts.collection.id})`];
  if (opts.q?.trim()) clauses.push(`AND title:(${opts.q.trim()})`);
  const params = new URLSearchParams();
  params.set("q", clauses.join(" "));
  for (const f of ["identifier", "title", "year", "description", "avg_rating"]) {
    params.append("fl[]", f);
  }
  params.append("sort[]", opts.sort);
  params.set("rows", String(opts.rows ?? 24));
  params.set("page", String(opts.page ?? 1));
  params.set("output", "json");

  const res = await fetch(`${SEARCH_BASE}?${params.toString()}`);
  if (!res.ok) throw new Error(`Internet Archive search failed (${res.status})`);
  const json = (await res.json()) as { response?: { docs?: Record<string, unknown>[] } };
  return (json.response?.docs ?? []).map(classicToSummary);
}

export interface ClassicDetail {
  id: string;
  title: string;
  year: string | null;
  overview: string | null;
  creator: string | null;
  runtime: string | null;
  poster: string;
  videoUrl: string | null;
  embedUrl: string;
  archiveUrl: string;
  collections: string[];
}

const VIDEO_FORMATS = ["h.264", "h.264 IA", "512Kb MPEG4", "MPEG4", "Ogg Video", "Web/OGG"];

function pickRuntime(length: unknown): string | null {
  const raw = first(length);
  if (!raw) return null;
  if (raw.includes(":")) {
    const parts = raw.split(":").map(Number);
    const [h, m, s] = parts.length === 3 ? parts : [0, parts[0], parts[1]];
    const total = Math.round(h * 60 + m + s / 60);
    return total >= 60 ? `${Math.floor(total / 60)}h ${total % 60}m` : `${total}m`;
  }
  const secs = Number(raw);
  if (!Number.isFinite(secs) || secs <= 0) return null;
  const mins = Math.round(secs / 60);
  return mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`;
}

export async function getClassic(id: string): Promise<ClassicDetail> {
  const res = await fetch(`${METADATA_BASE}/${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error(`Internet Archive metadata failed (${res.status})`);
  const json = (await res.json()) as {
    metadata?: Record<string, unknown>;
    files?: { name: string; format?: string; length?: unknown }[];
  };
  const meta = json.metadata ?? {};
  const files = json.files ?? [];

  const video =
    VIDEO_FORMATS.map((fmt) => files.find((f) => f.format === fmt && !f.name.includes(".thumbs"))).find(
      Boolean,
    ) ?? null;

  return {
    id,
    title: (first(meta.title) ?? id).trim(),
    year: first(meta.year) ? String(first(meta.year)).slice(0, 4) : null,
    overview: first(meta.description) ?? null,
    creator: first(meta.creator) ?? null,
    runtime: pickRuntime(video?.length ?? meta.runtime),
    poster: `https://archive.org/services/img/${id}`,
    videoUrl: video ? `https://archive.org/download/${id}/${encodeURIComponent(video.name)}` : null,
    embedUrl: `https://archive.org/embed/${id}`,
    archiveUrl: `https://archive.org/details/${id}`,
    collections: Array.isArray(meta.collection) ? (meta.collection as string[]) : meta.collection ? [String(meta.collection)] : [],
  };
}
