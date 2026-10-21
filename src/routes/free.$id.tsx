import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Calendar, Clock, User, PlayCircle, AlertTriangle, Loader2 } from "lucide-react";
import { getClassic, type ClassicDetail } from "@/lib/archive.client";

export const Route = createFileRoute("/free/$id")({
  head: () => ({
    meta: [
      { title: "Watch Free Movie — Kinema" },
      {
        name: "description",
        content: "Watch a full-length public-domain movie free, right inside Kinema.",
      },
    ],
  }),
  component: ClassicPage,
});

function ClassicPage() {
  const { id } = Route.useParams();
  const [detail, setDetail] = useState<ClassicDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [useEmbed, setUseEmbed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setUseEmbed(false);
    getClassic(id)
      .then((d) => {
        if (!cancelled) {
          setDetail(d);
          if (!d.videoUrl) setUseEmbed(true);
        }
      })
      .catch(() => {
        if (!cancelled) setError("Couldn't load this movie. Check your connection and try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading movie…
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="glass mx-auto flex max-w-xl flex-col items-start gap-3 rounded-xl p-6">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <AlertTriangle className="h-4 w-4 text-yellow-400" />
          {error ?? "Movie not found."}
        </div>
        <button
          type="button"
          onClick={() => setReloadKey((k) => k + 1)}
          className="rounded-full px-4 py-1.5 text-xs font-semibold text-white"
          style={{ background: "var(--gradient-brand)" }}
        >
          Try again
        </button>
        <Link to="/free" className="text-xs text-muted-foreground underline hover:text-foreground">
          Back to Free Classics
        </Link>
      </div>
    );
  }

  return (
    <article className="space-y-8">
      <div className="flex items-center gap-3">
        <Link
          to="/free"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground"
          aria-label="Back to Free Classics"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          Free Classics · Public domain
        </div>
      </div>

      {/* Full player */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <PlayCircle className="h-5 w-5 text-[var(--brand)]" />
          Full movie
        </div>
        <div className="aspect-video overflow-hidden rounded-2xl glass">
          {useEmbed ? (
            <iframe
              src={detail.embedUrl}
              title={detail.title}
              className="h-full w-full"
              allow="fullscreen"
              allowFullScreen
            />
          ) : (
            <video
              key={detail.videoUrl}
              controls
              playsInline
              poster={detail.poster}
              src={detail.videoUrl ?? undefined}
              onError={() => setUseEmbed(true)}
              className="h-full w-full bg-black"
            />
          )}
        </div>
        {detail.runtime && (
          <p className="text-xs text-muted-foreground">Runtime: {detail.runtime}</p>
        )}
      </section>

      {/* Info */}
      <section className="space-y-3">
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{detail.title}</h1>
        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          {detail.year && (
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {detail.year}
            </span>
          )}
          {detail.creator && (
            <span className="inline-flex items-center gap-1">
              <User className="h-3.5 w-3.5" />
              {detail.creator}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            Free · Public domain
          </span>
        </div>
        {detail.overview && (
          <p className="max-w-3xl whitespace-pre-line text-base leading-relaxed text-foreground/85">
            {detail.overview}
          </p>
        )}
        <a
          href={detail.archiveUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-block text-xs text-muted-foreground underline hover:text-foreground"
        >
          View on the Internet Archive
        </a>
      </section>
    </article>
  );
}
