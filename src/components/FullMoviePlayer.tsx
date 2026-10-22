// Full-movie player for videos the site owner has the right to show.
// The owner pastes a direct video link (mp4/webm) or a YouTube link per title;
// it is remembered on this device via localStorage and plays in a modal.
// Reading localStorage happens inside useEffect to stay SSR-safe.

import { useEffect, useState } from "react";
import { Play, Trash2, X } from "lucide-react";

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
  const [open, setOpen] = useState(false);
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

  // Close on Escape while the modal is open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!loaded) return null;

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

  const start = () => {
    setOpen(true);
    if (!link) {
      setEditing(true);
      setDraft("");
    }
  };

  const ytId = link ? youtubeId(link) : null;

  return (
    <>
      <button
        type="button"
        onClick={start}
        className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.03]"
        style={{ background: "var(--gradient-brand)" }}
      >
        <Play className="h-4 w-4 fill-white" />
        Watch now
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`Full movie — ${title}`}
        >
          <div
            className="glass w-full max-w-3xl space-y-3 rounded-2xl p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="truncate text-sm font-semibold">Full movie — {title}</div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {link && !editing ? (
              <div className="aspect-video overflow-hidden rounded-xl bg-black">
                {ytId ? (
                  <iframe
                    src={`https://www.youtube.com/embed/${ytId}`}
                    title={title}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <video key={link} controls playsInline src={link} className="h-full w-full bg-black" />
                )}
              </div>
            ) : null}

            {editing ? (
              <div className="space-y-3">
                <input
                  type="url"
                  autoFocus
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
                <p className="text-xs text-muted-foreground">
                  Paste a link to a movie you have the right to show — it plays right here.
                </p>
              </div>
            ) : null}

            {link && !editing ? (
              <button
                type="button"
                onClick={() => {
                  setEditing(true);
                  setDraft(link);
                }}
                className="text-xs text-muted-foreground underline hover:text-foreground"
              >
                Change video
              </button>
            ) : null}
          </div>
        </div>
      )}
    </>
  );
}
