import { Link } from "@tanstack/react-router";
import { Film, Tv, Sparkles, Star, Popcorn } from "lucide-react";
import type { MediaSummary } from "@/lib/types";

const kindMeta = {
  movie: { label: "Movie", Icon: Film },
  tv: { label: "TV", Icon: Tv },
  anime: { label: "Anime", Icon: Sparkles },
  classic: { label: "Free", Icon: Popcorn },
} as const;

export function MediaCard({ item }: { item: MediaSummary }) {
  const { Icon, label } = kindMeta[item.kind];
  return (
    <Link
      to={item.href}
      className="group relative block w-40 shrink-0 sm:w-48 md:w-52"
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-xl glass shadow-lg transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-[var(--shadow-glow)]">
        {item.poster ? (
          <img
            src={item.poster}
            alt={item.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
            No image
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-90" />
        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full glass-strong px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide">
          <Icon className="h-3 w-3" />
          {label}
        </span>
        {item.rating != null && item.rating > 0 && (
          <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full glass-strong px-2 py-0.5 text-[11px] font-semibold">
            <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
            {item.rating.toFixed(1)}
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 p-3">
          <div className="line-clamp-2 text-sm font-semibold text-white drop-shadow">
            {item.title}
          </div>
          {item.year && (
            <div className="text-[11px] text-white/70">{item.year}</div>
          )}
        </div>
      </div>
    </Link>
  );
}

export function MediaCardSkeleton() {
  return <div className="skeleton aspect-[2/3] w-40 shrink-0 sm:w-48 md:w-52" />;
}
