import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Popcorn, PlayCircle, Search, AlertTriangle } from "lucide-react";
import { BrowseGrid } from "@/components/BrowseGrid";
import { FilterSelect } from "@/components/BrowseGrid";
import { BrowseHeader } from "./movies";
import { CLASSIC_COLLECTIONS, CLASSIC_SORTS, searchClassics, type ClassicSort } from "@/lib/archive.client";
import type { MediaSummary } from "@/lib/types";

export const Route = createFileRoute("/free/")({
  head: () => ({
    meta: [
      { title: "Free Classics — Kinema" },
      {
        name: "description",
        content:
          "Watch full-length public-domain movies free — classic noir, sci-fi, horror, cartoons and more, streaming in full right here.",
      },
      { property: "og:title", content: "Free Classics — Kinema" },
      {
        property: "og:description",
        content: "Full-length public-domain movies you can watch free, right inside Kinema.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FreeClassics,
});

function FreeClassics() {
  const [collection, setCollection] = useState("all");
  const [sort, setSort] = useState<ClassicSort>("-downloads");
  const [q, setQ] = useState("");
  const [items, setItems] = useState<MediaSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const collectionDef = CLASSIC_COLLECTIONS.find((c) => c.value === collection) ?? CLASSIC_COLLECTIONS[0];
    setLoading(true);
    setError(null);
    searchClassics({ collection: collectionDef, sort, q, rows: 24 })
      .then((res) => {
        if (!cancelled) setItems(res);
      })
      .catch(() => {
        if (!cancelled) setError("Couldn't reach the free movie library. Check your connection and try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [collection, sort, q, reloadKey]);

  return (
    <div className="space-y-6">
      <BrowseHeader
        Icon={Popcorn}
        title="Free Classics"
        subtitle="Full public-domain movies — watch in full, free"
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <FilterSelect
          label="Category"
          placeholder="All free movies"
          value={collection}
          onChange={setCollection}
          options={CLASSIC_COLLECTIONS.filter((c) => c.value !== "all").map((c) => ({
            value: c.value,
            label: c.label,
          }))}
        />
        <FilterSelect
          label="Sort"
          placeholder="Most watched"
          value={sort}
          onChange={(v) => setSort(v as ClassicSort)}
          options={CLASSIC_SORTS.map((s) => ({ value: s.value, label: s.label }))}
        />
        <label className="flex flex-col gap-1 text-xs">
          <span className="font-medium text-muted-foreground">Search titles</span>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="e.g. Night of the Living Dead"
              className="glass w-full rounded-lg py-2 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-[var(--brand)]/60"
            />
          </div>
        </label>
      </div>

      <div className="glass flex items-center gap-2 rounded-xl p-3 text-xs text-muted-foreground">
        <PlayCircle className="h-4 w-4 shrink-0 text-[var(--brand)]" />
        These films are in the public domain — free and legal to stream in full. Tap any poster to play it.
      </div>

      {error ? (
        <div className="glass flex flex-col items-start gap-3 rounded-xl p-6">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <AlertTriangle className="h-4 w-4 text-yellow-400" />
            {error}
          </div>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="rounded-full px-4 py-1.5 text-xs font-semibold text-white"
            style={{ background: "var(--gradient-brand)" }}
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <BrowseGrid items={items} loading={loading} />
          {!loading && (
            <p className="text-center text-xs text-muted-foreground">
              Thousands more at{" "}
              <a href="https://archive.org/details/feature_films" target="_blank" rel="noreferrer" className="underline hover:text-foreground">
                archive.org
              </a>
              {" · "}
              <Link to="/free" className="underline hover:text-foreground" onClick={() => window.scrollTo(0, 0)}>
                Back to top
              </Link>
            </p>
          )}
        </>
      )}
    </div>
  );
}
