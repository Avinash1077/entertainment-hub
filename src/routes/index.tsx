import { createFileRoute } from "@tanstack/react-router";
import { Hero } from "@/components/Hero";
import { MediaRow } from "@/components/MediaRow";
import {
  getPopularMovies,
  getPopularTv,
  getTopRatedMovies,
  getTrending,
  getUpcomingMovies,
} from "@/lib/tmdb.functions";
import { getPopularAnime, getTopRatedAnime, getTrendingAnime } from "@/lib/anilist.functions";

export const Route = createFileRoute("/")({
  loader: async () => {
    const [
      trending,
      popularMovies,
      popularTv,
      popularAnime,
      trendingAnime,
      topRatedMovies,
      topRatedAnime,
      upcoming,
    ] = await Promise.all([
      getTrending({ data: { window: "week" } }).catch(() => []),
      getPopularMovies().catch(() => []),
      getPopularTv().catch(() => []),
      getPopularAnime().catch(() => []),
      getTrendingAnime().catch(() => []),
      getTopRatedMovies().catch(() => []),
      getTopRatedAnime().catch(() => []),
      getUpcomingMovies().catch(() => []),
    ]);
    return {
      trending,
      popularMovies,
      popularTv,
      popularAnime,
      trendingAnime,
      topRatedMovies,
      topRatedAnime,
      upcoming,
    };
  },
  component: Home,
  errorComponent: ({ error }) => (
    <div className="glass rounded-xl p-6 text-sm">
      <div className="font-semibold">Couldn't load the home feed.</div>
      <div className="mt-1 text-muted-foreground">{error instanceof Error ? error.message : String(error)}</div>
    </div>
  ),
});

function Home() {
  const data = Route.useLoaderData();
  const heroItems = data.trending.length ? data.trending : data.popularMovies;
  return (
    <div className="space-y-10">
      <Hero items={heroItems} />
      <MediaRow title="Trending Now" subtitle="What everyone's watching this week" items={data.trending} />
      <MediaRow title="Popular Movies" items={data.popularMovies} />
      <MediaRow title="Popular TV Series" items={data.popularTv} />
      <MediaRow title="Trending Anime" items={data.trendingAnime} />
      <MediaRow title="Popular Anime" items={data.popularAnime} />
      <MediaRow title="Top Rated Movies" items={data.topRatedMovies} />
      <MediaRow title="Top Rated Anime" items={data.topRatedAnime} />
      <MediaRow title="Upcoming Releases" items={data.upcoming} />
    </div>
  );
}
