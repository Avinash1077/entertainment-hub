import { createFileRoute } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { MediaCard } from "@/components/MediaCard";
import { universalSearch } from "@/lib/search.functions";
import { Film, Sparkles, Tv } from "lucide-react";
import type { MediaSummary } from "@/lib/types";

const schema = z.object({
  q: fallback(z.string(), "").default(""),
});

export const Route = createFileRoute("/search")({
  validateSearch: zodValidator(schema),
  loaderDeps: ({ search }) => ({ q: search.q }),
  loader: ({ deps }) => universalSearch({ data: { q: deps.q } }),
  component: SearchPage,
  errorComponent: ({ error }) => (
    <div className="glass rounded-xl p-6 text-sm">
      <div className="font-semibold">Search failed.</div>
      <div className="text-muted-foreground">{error instanceof Error ? error.message : String(error)}</div>
    </div>
  ),
});

function Group({
  label,
  Icon,
  items,
}: {
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  items: MediaSummary[];
}) {
  if (items.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Icon className="h-5 w-5 text-[var(--brand)]" />
        {label}
        <span className="text-sm font-normal text-muted-foreground">
          {items.length}
        </span>
      </h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {items.map((it) => (
          <div key={`${it.kind}-${it.id}`} className="mx-auto">
            <MediaCard item={it} />
          </div>
        ))}
      </div>
    </section>
  );
}

function SearchPage() {
  const { q } = Route.useSearch();
  const data = Route.useLoaderData();
  const total = data.movies.length + data.tv.length + data.anime.length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black">
          {q ? (
            <>
              Results for <span className="text-gradient">"{q}"</span>
            </>
          ) : (
            "Search"
          )}
        </h1>
        <p className="text-sm text-muted-foreground">
          {q ? `${total} matches across movies, TV and anime` : "Type in the search bar above to explore."}
        </p>
      </div>

      {q && total === 0 && (
        <div className="glass rounded-xl p-8 text-center">
          <p className="text-muted-foreground">
            No matches. Try a different title or check the spelling.
          </p>
        </div>
      )}

      <Group label="Movies" Icon={Film} items={data.movies} />
      <Group label="TV Series" Icon={Tv} items={data.tv} />
      <Group label="Anime" Icon={Sparkles} items={data.anime} />
    </div>
  );
}
