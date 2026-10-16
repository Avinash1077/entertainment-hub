import { Link } from "@tanstack/react-router";
import { Play, Info, Star } from "lucide-react";
import { useEffect, useState } from "react";
import type { MediaSummary } from "@/lib/types";

export function Hero({ items }: { items: MediaSummary[] }) {
  const list = items.filter((i) => i.backdrop || i.poster).slice(0, 8);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (list.length < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % list.length), 5000);
    return () => clearInterval(t);
  }, [list.length, index]);

  if (list.length === 0) {
    return <div className="skeleton h-[60vh] w-full rounded-2xl" />;
  }
  const item = list[index % list.length];

  return (
    <div className="relative min-h-[60vh] overflow-hidden rounded-2xl">
      {list.map((it, i) => (
        <img
          key={it.href}
          src={it.backdrop || it.poster || ""}
          alt=""
          aria-hidden
          className={
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 " +
            (i === index ? "opacity-100" : "opacity-0")
          }
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/20" />
      <div className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/40 to-transparent" />

      <div key={item.href} className="relative flex min-h-[60vh] flex-col justify-end gap-4 p-6 animate-in fade-in duration-700 sm:p-10">
        <span
          className="inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white"
          style={{ background: "var(--gradient-brand)" }}
        >
          Trending now
        </span>
        <h1 className="max-w-3xl text-4xl font-black tracking-tight sm:text-6xl">{item.title}</h1>
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          {item.rating != null && item.rating > 0 && (
            <span className="inline-flex items-center gap-1 text-yellow-400">
              <Star className="h-4 w-4 fill-yellow-400" />
              {item.rating.toFixed(1)}
            </span>
          )}
          {item.year && <span>{item.year}</span>}
          <span className="rounded-full glass px-2 py-0.5 text-[11px] uppercase">{item.kind}</span>
        </div>
        {item.overview && (
          <p className="line-clamp-3 max-w-2xl text-base text-foreground/80">{item.overview}</p>
        )}
        <div className="flex gap-3 pt-1">
          <Link
            to={item.href}
            className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.03]"
            style={{ background: "var(--gradient-brand)" }}
          >
            <Play className="h-4 w-4 fill-white" />
            Watch trailer
          </Link>
          <Link
            to={item.href}
            className="inline-flex items-center gap-2 rounded-full glass-strong px-5 py-2.5 text-sm font-semibold hover:bg-white/10"
          >
            <Info className="h-4 w-4" />
            More info
          </Link>
        </div>
        {list.length > 1 && (
          <div className="flex gap-2 pt-2">
            {list.map((it, i) => (
              <button
                key={it.href}
                type="button"
                aria-label={`Show ${it.title}`}
                onClick={() => setIndex(i)}
                className={
                  "h-1.5 rounded-full transition-all " +
                  (i === index ? "w-8 bg-foreground" : "w-3 bg-foreground/30 hover:bg-foreground/60")
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
