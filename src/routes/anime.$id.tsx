import { createFileRoute } from "@tanstack/react-router";
import { DetailView } from "@/components/DetailView";
import { getAnime } from "@/lib/anilist.functions";

export const Route = createFileRoute("/anime/$id")({
  loader: ({ params }) => getAnime({ data: { id: Number(params.id) } }),
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.title} — Kinema` },
          { name: "description", content: loaderData.overview ?? "" },
          { property: "og:title", content: loaderData.title },
          ...(loaderData.backdrop
            ? [{ property: "og:image", content: loaderData.backdrop }]
            : []),
        ]
      : [{ title: "Anime — Kinema" }],
  }),
  component: AnimePage,
  errorComponent: ({ error }) => (
    <div className="glass rounded-xl p-6">
      <div className="font-semibold">Couldn't load this anime.</div>
      <div className="text-sm text-muted-foreground">{error.message}</div>
    </div>
  ),
});

function AnimePage() {
  const detail = Route.useLoaderData();
  return <DetailView detail={detail} />;
}
