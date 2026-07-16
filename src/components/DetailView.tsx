import { MediaRow } from "./MediaRow";
import { Star, Clock, Calendar, Globe, Building2, Film, Play, Music2, ExternalLink } from "lucide-react";
import type { MediaDetail } from "@/lib/types";
import type { SoundtrackAlbum } from "@/lib/spotify.server";

function fmtDuration(ms: number) {
  const s = Math.round(ms / 1000);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

function Soundtrack({ album }: { album: SoundtrackAlbum }) {
  return (
    <section className="space-y-4">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <Music2 className="h-5 w-5 text-[var(--brand)]" />
        Soundtrack
      </h2>
      <div className="glass rounded-2xl p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row">
          {album.image && (
            <img
              src={album.image}
              alt={album.name}
              className="h-40 w-40 shrink-0 rounded-xl object-cover shadow-lg"
            />
          )}
          <div className="min-w-0 flex-1 space-y-2">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">
              Soundtrack
            </div>
            <div className="text-2xl font-bold leading-tight">{album.name}</div>
            <div className="text-sm text-muted-foreground">
              Composer: {album.artists.length > 0 ? album.artists.join(", ") : "Various Artists"}
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={album.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#1DB954] px-4 py-2 text-xs font-semibold text-black transition-transform hover:scale-[1.03]"
              >
                Spotify <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-muted-foreground">
                30 sec previews
              </span>
            </div>
          </div>
        </div>
        {album.tracks.length > 0 && (
          <ol className="mt-5 divide-y divide-white/5 rounded-xl">
            {album.tracks.map((tr, i) => (
              <li key={i} className="grid grid-cols-[32px_minmax(0,1fr)_60px] items-center gap-3 px-1 py-3 text-sm sm:grid-cols-[32px_240px_minmax(0,1fr)_60px]">
                <span className="text-right text-xs text-muted-foreground">{i + 1}</span>
                <div className="flex items-center gap-2">
                  {tr.preview ? (
                    <audio controls src={tr.preview} className="h-8 w-40 shrink-0" />
                  ) : (
                    <span className="h-8 w-40 shrink-0 rounded-xl bg-white/5 text-center text-[11px] leading-8 text-muted-foreground">
                      No preview
                    </span>
                  )}
                </div>
                <a
                  href={tr.url || album.url}
                  target="_blank"
                  rel="noreferrer"
                  className="min-w-0 truncate hover:text-[var(--brand)]"
                >
                  {tr.name}
                </a>
                <span className="text-xs text-muted-foreground">{fmtDuration(tr.durationMs)}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
}) {
  if (value == null || value === "" || (Array.isArray(value) && value.length === 0)) return null;
  return (
    <div className="glass rounded-xl p-3">
      <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <div className="mt-1 text-sm font-semibold">{value}</div>
    </div>
  );
}

export function DetailView({
  detail,
  soundtrack,
}: {
  detail: MediaDetail;
  soundtrack?: SoundtrackAlbum | null;
}) {
  const bg = detail.backdrop || detail.poster;
  return (
    <article className="space-y-10">
      {/* Backdrop hero */}
      <div className="relative -mx-4 overflow-hidden sm:mx-0 sm:rounded-2xl">
        {bg && (
          <img
            src={bg}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            aria-hidden
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-background/40" />
        <div className="relative grid gap-6 p-6 sm:p-10 md:grid-cols-[220px_1fr]">
          {detail.poster && (
            <img
              src={detail.poster}
              alt={detail.title}
              className="hidden aspect-[2/3] w-[220px] rounded-xl object-cover shadow-2xl md:block"
            />
          )}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white"
                style={{ background: "var(--gradient-brand)" }}
              >
                {detail.kind}
              </span>
              {detail.status && (
                <span className="rounded-full glass px-2.5 py-0.5 text-xs">{detail.status}</span>
              )}
              {detail.genres?.slice(0, 4).map((g) => (
                <span key={g} className="rounded-full glass px-2.5 py-0.5 text-xs">
                  {g}
                </span>
              ))}
            </div>
            <h1 className="text-4xl font-black tracking-tight sm:text-5xl">{detail.title}</h1>
            {detail.originalTitle && detail.originalTitle !== detail.title && (
              <div className="text-sm text-muted-foreground">{detail.originalTitle}</div>
            )}
            <div className="flex flex-wrap items-center gap-4 text-sm">
              {detail.rating != null && detail.rating > 0 && (
                <span className="inline-flex items-center gap-1 text-yellow-400">
                  <Star className="h-4 w-4 fill-yellow-400" />
                  <span className="font-semibold">{detail.rating.toFixed(1)}</span>
                </span>
              )}
              {detail.year && <span>{detail.year}</span>}
              {detail.runtime != null && detail.runtime > 0 && (
                <span>{detail.runtime} min</span>
              )}
            </div>
            {detail.overview && (
              <p className="max-w-3xl text-base text-foreground/85">{detail.overview}</p>
            )}
            {detail.trailerKey && (
              <a
                href={`https://www.youtube.com/watch?v=${detail.trailerKey}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.03]"
                style={{ background: "var(--gradient-brand)" }}
              >
                <Play className="h-4 w-4 fill-white" />
                Watch trailer
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        <Stat icon={Calendar} label="Release" value={detail.releaseDate} />
        <Stat icon={Clock} label="Runtime" value={detail.runtime ? `${detail.runtime} min` : null} />
        <Stat icon={Globe} label="Language" value={detail.language?.toUpperCase()} />
        <Stat icon={Building2} label="Studio" value={detail.studios?.slice(0, 2).join(", ")} />
        <Stat icon={Film} label="Director" value={detail.director} />
        <Stat icon={Film} label="Seasons" value={detail.seasons} />
        <Stat icon={Film} label="Episodes" value={detail.episodes} />
        <Stat icon={Film} label="Source" value={detail.source} />
      </div>

      {/* Trailer embed */}
      {detail.trailerKey && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">Trailer</h2>
          <div className="aspect-video overflow-hidden rounded-2xl glass">
            <iframe
              src={`https://www.youtube.com/embed/${detail.trailerKey}`}
              title="Trailer"
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </section>
      )}

      {/* Soundtrack — below the trailer */}
      {soundtrack && <Soundtrack album={soundtrack} />}

      {/* Anime-specific: voice actors */}
      {detail.voiceActors && detail.voiceActors.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">Characters & Voice Actors</h2>
          <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2">
            {detail.voiceActors.map((c, i) => (
              <div key={i} className="w-32 shrink-0 space-y-2 text-center">
                <div className="aspect-square overflow-hidden rounded-full glass">
                  {c.profile ? (
                    <img src={c.profile} alt={c.character} className="h-full w-full object-cover" />
                  ) : null}
                </div>
                <div className="text-xs font-semibold leading-tight">{c.character}</div>
                <div className="text-[11px] text-muted-foreground">{c.actor}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Cast */}
      {detail.cast && detail.cast.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">Cast</h2>
          <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2">
            {detail.cast.map((c) => (
              <div key={c.id} className="w-28 shrink-0 space-y-2 text-center">
                <div className="aspect-square overflow-hidden rounded-full glass">
                  {c.profile ? (
                    <img src={c.profile} alt={c.name} className="h-full w-full object-cover" />
                  ) : null}
                </div>
                <div className="text-xs font-semibold leading-tight">{c.name}</div>
                {c.character && (
                  <div className="text-[11px] text-muted-foreground">{c.character}</div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Seasons */}
      {detail.seasonList && detail.seasonList.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">Seasons</h2>
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {detail.seasonList.map((s) => (
              <div key={s.number} className="glass flex gap-3 rounded-xl p-3">
                {s.poster && (
                  <img src={s.poster} alt={s.name} className="h-24 w-16 rounded-md object-cover" />
                )}
                <div className="min-w-0">
                  <div className="font-semibold">{s.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {s.episodeCount} episodes {s.airDate ? `· ${s.airDate.slice(0, 4)}` : ""}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Similar */}
      {detail.similar && detail.similar.length > 0 && (
        <MediaRow title="Similar Titles" items={detail.similar} />
      )}

      {/* Recommendations */}
      {detail.recommendations && detail.recommendations.length > 0 && (
        <MediaRow title="You Might Also Like" items={detail.recommendations} />
      )}
    </article>
  );
}
