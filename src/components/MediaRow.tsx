import { MediaCard, MediaCardSkeleton } from "./MediaCard";
import type { MediaSummary } from "@/lib/types";

export function MediaRow({
  title,
  subtitle,
  items,
}: {
  title: string;
  subtitle?: string;
  items: MediaSummary[];
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between px-1">
        <div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{title}</h2>
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2">
        {items.length === 0
          ? Array.from({ length: 6 }).map((_, i) => <MediaCardSkeleton key={i} />)
          : items.map((it) => (
              <div key={`${it.kind}-${it.id}`} className="snap-start">
                <MediaCard item={it} />
              </div>
            ))}
      </div>
    </section>
  );
}
