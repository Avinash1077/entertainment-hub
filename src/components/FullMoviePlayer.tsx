// Full-movie player for videos the site owner has the right to show.
// The owner pastes a direct video link (mp4/webm) or a YouTube link per title;
// it is remembered on this device via localStorage and rendered inline.
// Reading localStorage happens inside useEffect to stay SSR-safe.

import { useEffect, useState } from "react";
import { Film, Link2, Trash2 } from "lucide-react";

const storageKey = (href: string) => `kinema-video:${href}`;

function youtubeId(url: string): string | null {
  const m = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/,
  );
  return m ? m[1] : null;
}

export function FullMoviePlayer({ href, title }: { href: string; title: string }) {
  const [link, setLink] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(storageKey(href));
    } catch {
      stored = null;
    }
    setLink(stored);
    setLoaded(true);
    setEditing(false);
  }, [href]);

  const save = () => {
    const value = draft.trim();
    let parsed: URL;
    try {
      parsed = new URL(value);
    } catch {
      setError("That doesn't look like a link. Paste a full URL like https://…");
      return;
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      setError("Only http and https links are supported.");
      return;
    }
    setError(null);
    try {
      localStorage.setItem(storageKey(href), value);
    } catch {
      setError("Couldn't save the link on this device.");
      return;
    }
    setLink(value);
    setEditing(false);
    setDraft("");
  };

  const remove = () => {
    try {
      localStorage.removeItem(storageKey(href));
    } catch {
      /* ignore */
    }
    setLink(null);
    setEditing(false);
    setDraft("");
  };

  if (!loaded) return null;

  const ytId = link ? youtubeId(link) : null;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="inline-flex items-center gap-2 text-xl font-bold">
          <Film className="h-5 w-5 text-[var(--brand)]" />
          Full movie
        </h2>
        {link && (
          <button
            type="button"
            onClick={() => {
              setEditing(true);
              setDraft(link);
            }}
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground underline hover:text-foreground"
          >
            <Link2 className="h-3 w-3" />
            Change video
          </button>
        )}
      </div>

      {link && !editing ? (
        <div className="aspect-video overflow-hidden rounded-2xl glass bg-black">
          {ytId ? (
            <iframe
              src={`https://www.youtube.com/embed/${ytId}`}
              title={title}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <video
              key={link}
              controls
              playsInline
              src={link}
              className="h-full w-full bg-black"
            />
          )}
        </div>
      ) : null}

      {!link && !editing ? (
        <div className="glass flex flex-col items-center gap-3 rounded-2xl p-8 text-center">
          <button
            type="button"
            onClick={() => {
              setEditing(true);
              setDraft("");
            }}
            className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.03]"
            style={{ background: "var(--gradient-brand)" }}
          >
            Play full movie
          </button>
          <p className="max-w-md text-xs text-muted-foreground">
            No video added yet for this title. Paste a link to a movie you have the
            right to show — it plays right here on the page.
          </p>
        </div>
      ) : null}

      {editing ? (
        <div className="glass space-y-3 rounded-2xl p-4">
          <div className="text-sm font-semibold">Paste video link</div>
          <input
            type="url"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setError(null);
            }}
            placeholder="https://… (direct mp4/webm link or YouTube link)"
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:border-[var(--brand)]"
            onKeyDown={(e) => {
              if (e.key === "Enter") save();
            }}
          />
          {error && <div className="text-xs text-red-400">{error}</div>}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={save}
              disabled={!draft.trim()}
              className="rounded-full px-5 py-2 text-xs font-semibold text-white transition disabled:opacity-40"
              style={{ background: "var(--gradient-brand)" }}
            >
              Save & play
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setDraft("");
                setError(null);
              }}
              className="rounded-full border border-white/10 px-4 py-2 text-xs text-muted-foreground hover:text-foreground"
            >
              Cancel
            </button>
            {link && (
              <button
                type="button"
                onClick={remove}
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs text-red-400 hover:text-red-300"
              >
                <Trash2 className="h-3 w-3" />
                Remove
              </button>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
