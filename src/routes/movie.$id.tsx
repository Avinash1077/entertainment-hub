import { createFileRoute } from "@tanstack/react-router";
import { DetailView } from "@/components/DetailView";
import { getMovie } from "@/lib/tmdb.functions";

export const Route = createFileRoute("/movie/$id")({
  loader: ({ params }) => getMovie({ data: { id: Number(params.id) } }),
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
      : [{ title: "Movie — Kinema" }],
  }),
  component: MoviePage,
  errorComponent: ({ error }) => (
    <div className="glass rounded-xl p-6">
      <div className="font-semibold">Couldn't load this movie.</div>
      <div className="text-sm text-muted-foreground">{error.message}</div>
    </div>
  ),
});

function MoviePage() {
  const detail = Route.useLoaderData();
  return <DetailView detail={detail} />;
}
