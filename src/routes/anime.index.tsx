import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { Sparkles } from "lucide-react";
import { BrowseGrid, FilterSelect } from "@/components/BrowseGrid";
import { discoverAnime, getAnimeGenres } from "@/lib/anilist.functions";
import { BrowseHeader } from "./movies";

const schema = z.object({
  genre: fallback(z.string(), "").default(""),
  year: fallback(z.string(), "").default(""),
  minRating: fallback(z.string(), "").default(""),
  sort: fallback(z.string(), "popularity.desc").default("popularity.desc"),
});

export const Route = createFileRoute("/anime/")({
  validateSearch: zodValidator(schema),
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => {
    const [data, genres] = await Promise.all([
      discoverAnime({
        data: {
          genre: deps.genre || undefined,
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
      {
        name: "description",
        content:
          "Filter and discover Japanese animation — series, films and specials — by genre, year and rating.",
      },
    ],
  }),
});

const BASE_YEAR = 2026;
const YEARS = Array.from({ length: 40 }, (_, i) => {
  const y = BASE_YEAR - i;
  return { value: String(y), label: String(y) };
});

const RATINGS = [9, 8, 7, 6, 5].map((r) => ({ value: String(r), label: `${r}+` }));

const SORTS = [
  { value: "popularity.desc", label: "Popularity" },
  { value: "vote_average.desc", label: "Rating" },
  { value: "first_air_date.desc", label: "Newest" },
  { value: "first_air_date.asc", label: "Oldest" },
];

function BrowseAnime() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { results, genres } = Route.useLoaderData();

  const update = (patch: Partial<typeof search>) =>
    navigate({ search: (prev: typeof search) => ({ ...prev, ...patch }) });

  return (
    <div className="space-y-6">
      <BrowseHeader
        Icon={Sparkles}
        title="Browse Anime"
        subtitle="Japanese animation from TMDb"
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        <FilterSelect
          label="Extra genre"
          placeholder="Any genre"
          value={search.genre}
          onChange={(v) => update({ genre: v })}
          options={genres.map((g: { id: number; name: string }) => ({
            value: String(g.id),
            label: g.name,
          }))}
        />
        <FilterSelect
          label="Year"
          placeholder="Any year"
          value={search.year}
          onChange={(v) => update({ year: v })}
          options={YEARS}
        />
        <FilterSelect
          label="Min rating"
          placeholder="Any rating"
          value={search.minRating}
          onChange={(v) => update({ minRating: v })}
          options={RATINGS}
        />
        <FilterSelect
          label="Sort"
          placeholder="Popularity"
          value={search.sort}
          onChange={(v) => update({ sort: v })}
          options={SORTS}
        />
      </div>
      <BrowseGrid items={results} />
    </div>
  );
}
