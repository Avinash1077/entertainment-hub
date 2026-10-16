import { createFileRoute } from "@tanstack/react-router";
import { DetailView } from "@/components/DetailView";
import { getMovie } from "@/lib/tmdb.functions";
import { getSoundtrack } from "@/lib/spotify.functions";

export const Route = createFileRoute("/movie/$id")({
  loader: async ({ params }) => {
    const detail = await getMovie({ data: { id: Number(params.id) } });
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
      : [{ title: "Movie — Kinema" }],
  }),
  component: MoviePage,
  errorComponent: ({ error }) => (
    <div className="glass rounded-xl p-6">
      <div className="font-semibold">Couldn't load this movie.</div>
      <div className="text-sm text-muted-foreground">{error instanceof Error ? error.message : String(error)}</div>
    </div>
  ),
});

function MoviePage() {
  const { detail, soundtrack } = Route.useLoaderData();
  return <DetailView detail={detail} soundtrack={soundtrack} />;
}
