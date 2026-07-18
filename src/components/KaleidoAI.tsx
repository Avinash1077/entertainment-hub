import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import ReactMarkdown from "react-markdown";
import { Sparkles, Send, X, Loader2, Star, Play, Wand2 } from "lucide-react";

type RecCard = {
  id: number;
  kind: "movie" | "tv";
  title: string;
  overview: string;
  poster: string | null;
  backdrop: string | null;
  rating: number;
  year: string;
  genres: string[];
  runtime: string;
  href: string;
};

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  cards?: RecCard[];
};

const QUICK_PROMPTS: { emoji: string; label: string; prompt: string }[] = [
  { emoji: "🎬", label: "Movie pick", prompt: "Recommend me a great movie I probably haven't seen." },
  { emoji: "📺", label: "TV series", prompt: "Recommend a binge-worthy TV series." },
  { emoji: "🌸", label: "Anime", prompt: "Recommend an anime I should watch next." },
  { emoji: "😂", label: "Comedy", prompt: "I want to laugh. Recommend a comedy." },
  { emoji: "😭", label: "Make me cry", prompt: "Recommend something deeply emotional that will make me cry." },
  { emoji: "🤯", label: "Mind blowing", prompt: "Recommend a mind-blowing sci-fi or thriller with a twist." },
  { emoji: "👨‍👩‍👧", label: "Family", prompt: "Recommend a family movie everyone can enjoy." },
  { emoji: "❤️", label: "Romantic", prompt: "Recommend a romantic movie for date night." },
  { emoji: "👻", label: "Horror night", prompt: "Recommend a genuinely scary horror movie for tonight." },
  { emoji: "🍿", label: "Weekend binge", prompt: "I have the whole weekend free. Recommend a binge-worthy series." },
  { emoji: "⚔", label: "Compare titles", prompt: "__compare__" },
];

const INTRO: ChatMessage = {
  role: "assistant",
  content:
    "Hey — I'm **Kaleido AI**, your entertainment concierge. Tell me your mood, how much time you have, or a title you love and I'll find your next watch. Try a quick prompt below, or ask me to compare two titles.",
};

export function KaleidoAI() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INTRO]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [cmpA, setCmpA] = useState("");
  const [cmpB, setCmpB] = useState("");
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setError(null);
    const next: ChatMessage[] = [...messages, { role: "user", content: trimmed }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          messages: next.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        recommendations?: RecCard[];
        error?: string;
      };
      if (!res.ok || data.error) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply ?? "", cards: data.recommendations ?? [] },
      ]);
    } catch (err) {
      setError((err as Error).message);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Sorry — I ran into a problem: ${(err as Error).message}`,
        },
      ]);
    } finally {
      setLoading(false);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  };

  const handleQuick = (prompt: string) => {
    if (prompt === "__compare__") {
      setCompareOpen(true);
      return;
    }
    void send(prompt);
  };

  const submitCompare = () => {
    const a = cmpA.trim();
    const b = cmpB.trim();
    if (!a || !b) return;
    setCompareOpen(false);
    setCmpA("");
    setCmpB("");
    void send(
      `Compare **${a}** vs **${b}**. Cover Story, Characters, Acting, Direction, Emotional Impact, Action, World Building, Soundtrack, Rewatch Value, Awards, Ratings, and Popularity. Then recommend which one I should watch first and explain why — don't just pick the higher-rated one.`,
    );
  };

  return (
    <>
      {/* Floating launcher */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Open Kaleido AI"
          className="fixed bottom-5 right-5 z-50 grid h-14 w-14 place-items-center rounded-full text-white shadow-2xl transition-transform hover:scale-110 sm:h-16 sm:w-16 animate-fade-in"
          style={{ background: "var(--gradient-brand)", boxShadow: "var(--shadow-glow)" }}
        >
          <Sparkles className="h-6 w-6" />
          <span className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-white/20" />
          <span className="pointer-events-none absolute -top-1 -right-1 rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold text-black">
            AI
          </span>
        </button>
      )}

      {/* Chat window */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-end p-0 sm:p-5 animate-fade-in"
          role="dialog"
          aria-label="Kaleido AI assistant"
        >
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm sm:hidden"
            onClick={() => setOpen(false)}
          />
          <div
            className="glass-strong relative flex h-full w-full flex-col overflow-hidden shadow-2xl sm:h-[640px] sm:w-[420px] sm:rounded-2xl animate-scale-in"
            style={{ boxShadow: "var(--shadow-glow)" }}
          >
            {/* Header */}
            <header className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
              <div
                className="grid h-10 w-10 place-items-center rounded-full"
                style={{ background: "var(--gradient-brand)" }}
              >
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-gradient">Kaleido AI</div>
                <div className="text-[11px] text-muted-foreground">
                  Your entertainment concierge · online
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="rounded-full p-2 text-muted-foreground hover:bg-white/10 hover:text-foreground"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
              {messages.map((m, i) => (
                <MessageBubble key={i} msg={m} />
              ))}
              {loading && <TypingBubble />}
              {error && (
                <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-2 text-xs text-destructive">
                  {error}
                </div>
              )}
            </div>

            {/* Quick prompts */}
            {messages.length <= 2 && !loading && (
              <div className="no-scrollbar flex gap-2 overflow-x-auto border-t border-white/10 px-3 py-2">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q.label}
                    onClick={() => handleQuick(q.prompt)}
                    className="glass shrink-0 rounded-full px-3 py-1.5 text-xs hover:bg-white/10"
                  >
                    <span className="mr-1">{q.emoji}</span>
                    {q.label}
                  </button>
                ))}
              </div>
            )}

            {/* Compare interface */}
            {compareOpen && (
              <div className="border-t border-white/10 bg-black/20 p-3 animate-fade-in">
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-gradient">
                  <Wand2 className="h-3.5 w-3.5" /> Compare two titles
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={cmpA}
                    onChange={(e) => setCmpA(e.target.value)}
                    placeholder="Title 1 — e.g. Interstellar"
                    className="glass rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--brand)]/60"
                  />
                  <input
                    value={cmpB}
                    onChange={(e) => setCmpB(e.target.value)}
                    placeholder="Title 2 — e.g. Inception"
                    className="glass rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--brand)]/60"
                  />
                </div>
                <div className="mt-2 flex justify-end gap-2">
                  <button
                    onClick={() => setCompareOpen(false)}
                    className="rounded-full px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={submitCompare}
                    disabled={!cmpA.trim() || !cmpB.trim()}
                    className="rounded-full px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                    style={{ background: "var(--gradient-brand)" }}
                  >
                    Compare
                  </button>
                </div>
              </div>
            )}

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void send(input);
              }}
              className="flex items-end gap-2 border-t border-white/10 p-3"
            >
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void send(input);
                  }
                }}
                rows={1}
                placeholder="Ask for a recommendation…"
                className="glass max-h-32 min-h-[40px] flex-1 resize-none rounded-2xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--brand)]/60"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-white disabled:opacity-50"
                style={{ background: "var(--gradient-brand)" }}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

function MessageBubble({ msg }: { msg: ChatMessage }) {
  const isUser = msg.role === "user";
  return (
    <div className={`flex gap-2 ${isUser ? "flex-row-reverse" : ""} animate-fade-in`}>
      <div
        className={
          "grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold " +
          (isUser ? "bg-white/10 text-foreground" : "text-white")
        }
        style={isUser ? undefined : { background: "var(--gradient-brand)" }}
      >
        {isUser ? "You" : <Sparkles className="h-4 w-4" />}
      </div>
      <div className={`min-w-0 max-w-[85%] ${isUser ? "items-end" : ""} flex flex-col gap-2`}>
        <div
          className={
            "rounded-2xl px-3 py-2 text-sm leading-relaxed " +
            (isUser
              ? "bg-white/10 text-foreground"
              : "glass text-foreground")
          }
        >
          <div className="prose prose-invert prose-sm max-w-none prose-p:my-1.5 prose-ul:my-1.5 prose-strong:text-foreground prose-headings:text-foreground">
            <ReactMarkdown>{msg.content}</ReactMarkdown>
          </div>
        </div>
        {msg.cards && msg.cards.length > 0 && (
          <div className="grid grid-cols-1 gap-2">
            {msg.cards.map((c) => (
              <RecommendationCard key={`${c.kind}-${c.id}`} card={c} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function RecommendationCard({ card }: { card: RecCard }) {
  return (
    <Link
      to={card.kind === "movie" ? "/movie/$id" : "/tv/$id"}
      params={{ id: String(card.id) }}
      className="glass group relative flex gap-3 overflow-hidden rounded-xl p-2 transition-transform hover:scale-[1.01] hover:bg-white/10"
    >
      <div
        className="relative h-24 w-16 shrink-0 overflow-hidden rounded-lg bg-muted"
        style={
          card.backdrop
            ? { backgroundImage: `url(${card.backdrop})`, backgroundSize: "cover", backgroundPosition: "center" }
            : undefined
        }
      >
        {card.poster && (
          <img
            src={card.poster}
            alt={card.title}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{card.title}</div>
            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
              <span className="uppercase">{card.kind}</span>
              {card.year && <span>· {card.year}</span>}
              {card.runtime && <span>· {card.runtime}</span>}
            </div>
          </div>
          {card.rating > 0 && (
            <div className="flex shrink-0 items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 text-[11px] font-semibold">
              <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
              {card.rating}
            </div>
          )}
        </div>
        {card.genres.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1">
            {card.genres.slice(0, 3).map((g) => (
              <span
                key={g}
                className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] text-muted-foreground"
              >
                {g}
              </span>
            ))}
          </div>
        )}
        <div className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold text-gradient opacity-0 transition-opacity group-hover:opacity-100">
          <Play className="h-3 w-3" /> Open details
        </div>
      </div>
    </Link>
  );
}

function TypingBubble() {
  return (
    <div className="flex items-center gap-2 animate-fade-in">
      <div
        className="grid h-8 w-8 place-items-center rounded-full text-white"
        style={{ background: "var(--gradient-brand)" }}
      >
        <Sparkles className="h-4 w-4" />
      </div>
      <div className="glass rounded-2xl px-3 py-2.5">
        <div className="flex gap-1">
          <span className="h-2 w-2 animate-bounce rounded-full bg-white/70 [animation-delay:0ms]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-white/70 [animation-delay:150ms]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-white/70 [animation-delay:300ms]" />
        </div>
      </div>
    </div>
  );
}
