import { createFileRoute } from "@tanstack/react-router";
import { DetailView } from "@/components/DetailView";
import { getTv } from "@/lib/tmdb.functions";

export const Route = createFileRoute("/tv/$id")({
  loader: ({ params }) => getTv({ data: { id: Number(params.id) } }),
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
      : [{ title: "TV Series — Kinema" }],
  }),
  component: TvPage,
  errorComponent: ({ error }) => (
    <div className="glass rounded-xl p-6">
      <div className="font-semibold">Couldn't load this series.</div>
      <div className="text-sm text-muted-foreground">{error.message}</div>
    </div>
  ),
});

function TvPage() {
  const detail = Route.useLoaderData();
  return <DetailView detail={detail} />;
}
