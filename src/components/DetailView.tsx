import { MediaRow } from "./MediaRow";
import { useRef, useState } from "react";
import { Star, Clock, Calendar, Globe, Building2, Film, Play, Pause, ExternalLink, ChevronDown } from "lucide-react";
import type { MediaDetail } from "@/lib/types";
import type { SoundtrackAlbum } from "@/lib/spotify.server";
import { getSeasonEpisodes } from "@/lib/tmdb.functions";
import { FullMoviePlayer } from "./FullMoviePlayer";

function fmtDuration(ms: number) {
  const s = Math.round(ms / 1000);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

function TrackRow({
  index,
  name,
  artists,
  durationMs,
  preview,
  url,
  playingId,
  setPlayingId,
  id,
}: {
  index: number;
  name: string;
  artists: string;
  durationMs: number;
  preview: string | null;
  url: string;
  playingId: string | null;
  setPlayingId: (id: string | null) => void;
  id: string;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isPlaying = playingId === id;

  const toggle = () => {
    if (!preview) return;
    if (!audioRef.current) {
      audioRef.current = new Audio(preview);
      audioRef.current.addEventListener("ended", () => setPlayingId(null));
    }
    if (isPlaying) {
      audioRef.current.pause();
      setPlayingId(null);
    } else {
      audioRef.current.currentTime = 0;
      void audioRef.current.play();
      setPlayingId(id);
    }
  };

  return (
    <li className="group flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/[0.04]">
      <button
        onClick={toggle}
        disabled={!preview}
        aria-label={preview ? (isPlaying ? "Pause preview" : "Play 30 second preview") : "No preview"}
        className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/10 transition ${
          preview ? "bg-white/5 hover:bg-[var(--brand)] hover:text-black" : "bg-white/5 opacity-40"
        } ${isPlaying ? "bg-[var(--brand)] text-black" : ""}`}
      >
        {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
      </button>
      <div className="min-w-0 flex-1">
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="block truncate text-sm font-semibold hover:text-[var(--brand)]"
        >
          {name}
        </a>
        <div className="truncate text-xs text-muted-foreground">{artists}</div>
      </div>
      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
        {fmtDuration(durationMs)}
      </span>
    </li>
  );
}

function Soundtrack({ album, title }: { album: SoundtrackAlbum; title: string }) {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const query = encodeURIComponent(`${title} soundtrack`);
  const spotifyUrl = `https://open.spotify.com/search/${query}`;
  const ytmUrl = `https://music.youtube.com/search?q=${query}`;

  return (
    <section className="space-y-4">
      <div className="glass rounded-2xl p-4 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row">
          {album.image && (
            <img
              src={album.image}
              alt={album.name}
              className="h-44 w-44 shrink-0 rounded-xl object-cover shadow-lg"
            />
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                Soundtrack
              </div>
              <div className="mt-1 text-2xl font-bold leading-tight">{album.name}</div>
              <div className="text-sm text-muted-foreground">
                {album.artists.length > 0 ? album.artists.join(", ") : "Various Artists"}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={album.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-black transition-transform hover:scale-[1.03]"
              >
                Apple Music <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={spotifyUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1DB954] px-4 py-1.5 text-xs font-semibold text-black transition-transform hover:scale-[1.03]"
              >
                Spotify <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={ytmUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#FF0033] px-4 py-1.5 text-xs font-semibold text-white transition-transform hover:scale-[1.03]"
              >
                YouTube Music <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>

        {album.tracks.length > 0 && (
          <div className="mt-6">
            <div className="mb-2 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              Tracklist ({album.tracks.length}) · 30 sec previews
            </div>
            <ol className="divide-y divide-white/5">
              {album.tracks.map((tr, i) => (
                <TrackRow
                  key={i}
                  id={`t-${i}`}
                  index={i + 1}
                  name={tr.name}
                  artists={album.artists.join(", ") || "Various Artists"}
                  durationMs={tr.durationMs}
                  preview={tr.preview}
                  url={tr.url || album.url}
                  playingId={playingId}
                  setPlayingId={setPlayingId}
                />
              ))}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}

type EpisodeItem = {
  number: number;
  name: string;
  overview: string | null;
  airDate: string | null;
  runtime: number | null;
  rating: number | null;
  still: string | null;
};

type SeasonMeta = {
  number: number;
  name: string;
  episodeCount: number;
  airDate: string | null;
  poster: string | null;
};

function SeasonItem({ tvId, season }: { tvId: number; season: SeasonMeta }) {
  const [open, setOpen] = useState(false);
  const [episodes, setEpisodes] = useState<EpisodeItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && !episodes && !loading) {
      setLoading(true);
      setError(null);
      try {
        const eps = await getSeasonEpisodes({ data: { tvId, season: season.number } });
        setEpisodes(eps);
      } catch {
        setError("Couldn't load episodes for this season.");
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="glass overflow-hidden rounded-xl">
      <button
        onClick={toggle}
        aria-expanded={open}
        className="flex w-full items-center gap-3 p-3 text-left transition hover:bg-white/[0.04]"
      >
        {season.poster && (
          <img src={season.poster} alt={season.name} className="h-24 w-16 rounded-md object-cover" />
        )}
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{season.name}</div>
          <div className="text-xs text-muted-foreground">
            {season.episodeCount} episodes {season.airDate ? `· ${season.airDate.slice(0, 4)}` : ""}
          </div>
        </div>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="border-t border-white/5 px-3 py-2">
          {loading && <div className="py-3 text-sm text-muted-foreground">Loading episodes…</div>}
          {error && <div className="py-3 text-sm text-red-400">{error}</div>}
          {episodes && episodes.length === 0 && !loading && (
            <div className="py-3 text-sm text-muted-foreground">No episodes listed.</div>
          )}
          <ul className="divide-y divide-white/5">
            {episodes?.map((e) => (
              <li key={e.number} className="flex gap-3 py-3">
                {e.still ? (
                  <img
                    src={e.still}
                    alt={e.name}
                    loading="lazy"
                    className="h-16 w-28 shrink-0 rounded-md object-cover"
                  />
                ) : (
                  <div className="h-16 w-28 shrink-0 rounded-md bg-white/5" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs tabular-nums text-muted-foreground">
                      E{String(e.number).padStart(2, "0")}
                    </span>
                    <span className="truncate text-sm font-semibold">{e.name}</span>
                    {e.rating != null && e.rating > 0 && (
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs text-yellow-400">
                        <Star className="h-3 w-3 fill-yellow-400" />
                        {e.rating.toFixed(1)}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground">
                    {[e.airDate, e.runtime ? `${e.runtime} min` : null].filter(Boolean).join(" · ")}
                  </div>
                  {e.overview && (
                    <p className="mt-1 line-clamp-2 text-xs text-foreground/70">{e.overview}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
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
            <div className="flex flex-wrap items-center gap-3">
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
              <FullMoviePlayer href={detail.href} title={detail.title} />
            </div>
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
      {soundtrack && <Soundtrack album={soundtrack} title={detail.title} />}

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
          <div className="grid gap-3">
            {detail.seasonList.map((s) => (
              <SeasonItem key={s.number} tvId={Number(detail.id)} season={s} />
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
