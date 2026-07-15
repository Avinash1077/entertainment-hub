import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { Tv } from "lucide-react";
import { BrowseGrid, FilterSelect } from "@/components/BrowseGrid";
import { discoverTmdb, getTmdbGenres } from "@/lib/tmdb.functions";
import { BrowseHeader } from "./movies";

const schema = z.object({
  genre: fallback(z.string(), "").default(""),
  language: fallback(z.string(), "").default(""),
  year: fallback(z.string(), "").default(""),
  minRating: fallback(z.string(), "").default(""),
  sort: fallback(z.string(), "popularity.desc").default("popularity.desc"),
});

export const Route = createFileRoute("/tv/")({
  validateSearch: zodValidator(schema),
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => {
    const [data, genres] = await Promise.all([
      discoverTmdb({
        data: {
          kind: "tv",
          genre: deps.genre ? Number(deps.genre) : undefined,
          language: deps.language || undefined,
          year: deps.year ? Number(deps.year) : undefined,
          minRating: deps.minRating ? Number(deps.minRating) : undefined,
          sort: deps.sort,
        },
      }),
      getTmdbGenres({ data: { kind: "tv" } }),
    ]);
    return { ...data, genres };
  },
  component: BrowseTv,
  head: () => ({
    meta: [
      { title: "Browse TV Series — Kinema" },
      { name: "description", content: "Filter and discover TV series and web series by genre, year, language and rating." },
    ],
  }),
});

const LANGS = [
  { value: "en", label: "English" },
  { value: "ja", label: "Japanese" },
  { value: "ko", label: "Korean" },
  { value: "hi", label: "Hindi" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "zh", label: "Chinese" },
];

const YEARS = Array.from({ length: 40 }, (_, i) => {
  const y = new Date().getFullYear() - i;
  return { value: String(y), label: String(y) };
});

const RATINGS = [9, 8, 7, 6, 5].map((r) => ({ value: String(r), label: `${r}+` }));

const SORTS = [
  { value: "popularity.desc", label: "Popularity" },
  { value: "vote_average.desc", label: "Rating" },
  { value: "first_air_date.desc", label: "Newest" },
];

function BrowseTv() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { results, genres } = Route.useLoaderData();

  const update = (patch: Partial<typeof search>) =>
    navigate({ search: (prev: typeof search) => ({ ...prev, ...patch }) });

  return (
    <div className="space-y-6">
      <BrowseHeader Icon={Tv} title="Browse TV & Web Series" subtitle="Filter and discover" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
        <FilterSelect label="Genre" placeholder="All genres" value={search.genre}
          onChange={(v) => update({ genre: v })}
          options={genres.map((g: { id: number; name: string }) => ({ value: String(g.id), label: g.name }))} />
        <FilterSelect label="Language" placeholder="Any language" value={search.language}
          onChange={(v) => update({ language: v })} options={LANGS} />
        <FilterSelect label="Year" placeholder="Any year" value={search.year}
          onChange={(v) => update({ year: v })} options={YEARS} />
        <FilterSelect label="Min rating" placeholder="Any rating" value={search.minRating}
          onChange={(v) => update({ minRating: v })} options={RATINGS} />
        <FilterSelect label="Sort" placeholder="Popularity" value={search.sort}
          onChange={(v) => update({ sort: v })} options={SORTS} />
      </div>
      <BrowseGrid items={results} />
    </div>
  );
}
