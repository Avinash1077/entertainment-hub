import { createFileRoute } from "@tanstack/react-router";
import { DetailView } from "@/components/DetailView";
import { getAnime } from "@/lib/anilist.functions";
import { getSoundtrack } from "@/lib/spotify.functions";

export const Route = createFileRoute("/anime/$id")({
  loader: async ({ params }) => {
    // TMDb is the primary source; AniList enrichment happens inside getAnime
    // and is silently ignored on any failure.
    const detail = await getAnime({ data: { id: Number(params.id) } });
    const soundtrack = await getSoundtrack({
      data: { title: detail.title, year: detail.year ?? null },
    }).catch(() => null);
    return { detail, soundtrack };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.detail.title} — Kinema` },
          { name: "description", content: loaderData.detail.overview ?? "" },
          { property: "og:title", content: loaderData.detail.title },
          ...(loaderData.detail.backdrop
            ? [{ property: "og:image", content: loaderData.detail.backdrop }]
            : []),
        ]
      : [{ title: "Anime — Kinema" }],
  }),
  component: AnimePage,
  errorComponent: ({ error }) => (
    <div className="glass rounded-xl p-6">
      <div className="font-semibold">Couldn't load this anime.</div>
      <div className="text-sm text-muted-foreground">{error instanceof Error ? error.message : String(error)}</div>
    </div>
  ),
});

function AnimePage() {
  const { detail, soundtrack } = Route.useLoaderData();
  return <DetailView detail={detail} soundtrack={soundtrack} />;
}
