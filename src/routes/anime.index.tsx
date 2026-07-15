import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { Sparkles } from "lucide-react";
import { BrowseGrid, FilterSelect } from "@/components/BrowseGrid";
import { discoverAnime, getAnimeGenres } from "@/lib/anilist.functions";
import { BrowseHeader } from "./movies";

const schema = z.object({
  genre: fallback(z.string(), "").default(""),
  format: fallback(z.string(), "").default(""),
  year: fallback(z.string(), "").default(""),
  minRating: fallback(z.string(), "").default(""),
  sort: fallback(z.string(), "POPULARITY_DESC").default("POPULARITY_DESC"),
});

export const Route = createFileRoute("/anime/")({
  validateSearch: zodValidator(schema),
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => {
    const [data, genres] = await Promise.all([
      discoverAnime({
        data: {
          genre: deps.genre || undefined,
          format: deps.format || undefined,
          year: deps.year ? Number(deps.year) : undefined,
          minRating: deps.minRating ? Number(deps.minRating) : undefined,
          sort: deps.sort,
        },
      }),
      getAnimeGenres(),
    ]);
    return { ...data, genres };
  },
  component: BrowseAnime,
  head: () => ({
    meta: [
      { title: "Browse Anime — Kinema" },
      { name: "description", content: "Filter and discover anime series, movies, OVAs and specials by genre, year and rating." },
    ],
  }),
});

const FORMATS = [
  { value: "TV", label: "TV Series" },
  { value: "MOVIE", label: "Movie" },
  { value: "OVA", label: "OVA" },
  { value: "ONA", label: "ONA" },
  { value: "SPECIAL", label: "Special" },
];

const YEARS = Array.from({ length: 40 }, (_, i) => {
  const y = new Date().getFullYear() - i;
  return { value: String(y), label: String(y) };
});

const RATINGS = [9, 8, 7, 6, 5].map((r) => ({ value: String(r), label: `${r}+` }));

const SORTS = [
  { value: "POPULARITY_DESC", label: "Popularity" },
  { value: "SCORE_DESC", label: "Rating" },
  { value: "TRENDING_DESC", label: "Trending" },
  { value: "START_DATE_DESC", label: "Newest" },
];

function BrowseAnime() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { results, genres } = Route.useLoaderData();

  const update = (patch: Partial<typeof search>) =>
    navigate({ search: (prev: typeof search) => ({ ...prev, ...patch }) });

  return (
    <div className="space-y-6">
      <BrowseHeader Icon={Sparkles} title="Browse Anime" subtitle="Series, movies, OVAs and specials" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
        <FilterSelect label="Genre" placeholder="All genres" value={search.genre}
          onChange={(v) => update({ genre: v })}
          options={genres.map((g: string) => ({ value: g, label: g }))} />
        <FilterSelect label="Format" placeholder="Any format" value={search.format}
          onChange={(v) => update({ format: v })} options={FORMATS} />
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
