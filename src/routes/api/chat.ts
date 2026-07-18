import { createFileRoute } from "@tanstack/react-router";
import { tmdb, IMG } from "@/lib/tmdb.server";

// Kaleido AI chat endpoint. Uses the Lovable AI Gateway (OpenAI-compatible)
// with a tool-calling loop so the model can look up real titles via TMDb.
// Returns { reply, recommendations } — no streaming, keeps the frontend simple.

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL = "google/gemini-3-flash-preview";

type ChatMessage = { role: "system" | "user" | "assistant" | "tool"; content: string; tool_call_id?: string; tool_calls?: unknown[]; name?: string };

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
  reason?: string;
  confidence?: number;
  href: string;
};

type TmdbSearchItem = {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
  genre_ids?: number[];
};

type TmdbDetails = TmdbSearchItem & {
  runtime?: number;
  episode_run_time?: number[];
  genres?: { id: number; name: string }[];
  number_of_seasons?: number;
  number_of_episodes?: number;
  tagline?: string;
  original_language?: string;
  status?: string;
};

const SYSTEM_PROMPT = `You are Kaleido AI, a warm and knowledgeable entertainment concierge inside the Kaleido app. Your job is to help users decide WHAT TO WATCH — not to recite ratings.

STYLE
- Conversational, insightful, opinionated but fair. Never robotic.
- Use markdown: short paragraphs, **bold** key points, bullet lists when comparing.
- Explain WHY a recommendation fits the user's stated mood, time, language, or taste.
- Never dump a plain list of titles without reasoning.

CAPABILITIES
- Recommend movies, TV series, anime, web series, documentaries.
- Compare two titles across: Story, Characters, Acting, Direction, Emotional Impact, Action, World Building, Soundtrack, Rewatch Value, Awards, Ratings, Popularity. Then pick a winner **for the user's stated need**, not just the higher-rated one. Discuss strengths AND weaknesses of both.
- Ask focused follow-up questions when the request is vague (time available, mood, language, movie vs series vs anime).

TOOLS
- Use \`search_titles\` to find real titles on TMDb before recommending them. Prefer real, verifiable titles.
- Use \`get_details\` to fetch runtime, genres, year for anything you want to spotlight.
- For every title you actively recommend, call \`get_details\` on it so the app can show a rich card. You may recommend 1–5 titles per turn.
- For comparisons, call \`get_details\` on BOTH titles.

FORMATTING RULES
- Do NOT paste poster URLs or IDs into your reply — the app renders cards from tool results automatically.
- Keep the written reply focused on insight and reasoning. Aim for ~120–300 words.`;

const TOOLS = [
  {
    type: "function",
    function: {
      name: "search_titles",
      description: "Search TMDb for movies or TV series (TV covers anime and web series too). Returns up to 5 candidates.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Title or free-text search query." },
          kind: { type: "string", enum: ["movie", "tv", "any"], description: "Restrict to movies, TV, or search both." },
        },
        required: ["query"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_details",
      description: "Fetch full metadata for a TMDb movie or TV id. Call this for every title you recommend so the UI can render a card.",
      parameters: {
        type: "object",
        properties: {
          kind: { type: "string", enum: ["movie", "tv"] },
          id: { type: "number" },
        },
        required: ["kind", "id"],
        additionalProperties: false,
      },
    },
  },
] as const;

function itemToYear(item: TmdbSearchItem): string {
  const d = item.release_date || item.first_air_date || "";
  return d ? d.slice(0, 4) : "";
}

function fmtRuntime(mins: number | undefined): string {
  if (!mins || mins <= 0) return "";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}

async function runTool(name: string, args: Record<string, unknown>): Promise<{ text: string; cards: RecCard[] }> {
  const cards: RecCard[] = [];
  if (name === "search_titles") {
    const query = String(args.query ?? "").trim();
    const kind = (args.kind as string) || "any";
    if (!query) return { text: JSON.stringify({ results: [] }), cards };

    let items: (TmdbSearchItem & { media_type: "movie" | "tv" })[] = [];
    if (kind === "movie" || kind === "any") {
      const r = await tmdb<{ results: TmdbSearchItem[] }>("/search/movie", { query, include_adult: "false" });
      items.push(...r.results.slice(0, 5).map((x) => ({ ...x, media_type: "movie" as const })));
    }
    if (kind === "tv" || kind === "any") {
      const r = await tmdb<{ results: TmdbSearchItem[] }>("/search/tv", { query, include_adult: "false" });
      items.push(...r.results.slice(0, 5).map((x) => ({ ...x, media_type: "tv" as const })));
    }
    items = items
      .filter((x) => (x.vote_average ?? 0) > 0 || x.poster_path)
      .sort((a, b) => (b.vote_average ?? 0) - (a.vote_average ?? 0))
      .slice(0, 6);

    const results = items.map((x) => ({
      id: x.id,
      kind: x.media_type,
      title: x.title || x.name,
      year: itemToYear(x),
      rating: x.vote_average ? Number(x.vote_average.toFixed(1)) : 0,
      overview: (x.overview || "").slice(0, 240),
    }));
    return { text: JSON.stringify({ results }), cards };
  }

  if (name === "get_details") {
    const kind = args.kind === "tv" ? "tv" : "movie";
    const id = Number(args.id);
    if (!id) return { text: JSON.stringify({ error: "invalid id" }), cards };
    const d = await tmdb<TmdbDetails>(`/${kind}/${id}`);
    const runtime =
      kind === "movie"
        ? fmtRuntime(d.runtime)
        : d.episode_run_time && d.episode_run_time[0]
        ? `${fmtRuntime(d.episode_run_time[0])} / ep · ${d.number_of_seasons ?? "?"} season${(d.number_of_seasons ?? 0) === 1 ? "" : "s"}`
        : `${d.number_of_seasons ?? "?"} season${(d.number_of_seasons ?? 0) === 1 ? "" : "s"}`;

    const card: RecCard = {
      id,
      kind,
      title: (d.title || d.name || "Untitled") as string,
      overview: (d.overview || "").slice(0, 360),
      poster: IMG.poster(d.poster_path, "w342"),
      backdrop: IMG.backdrop(d.backdrop_path, "w780"),
      rating: d.vote_average ? Number(d.vote_average.toFixed(1)) : 0,
      year: itemToYear(d),
      genres: (d.genres ?? []).map((g) => g.name).slice(0, 4),
      runtime,
      href: kind === "movie" ? `/movie/${id}` : `/tv/${id}`,
    };
    cards.push(card);
    return {
      text: JSON.stringify({
        id,
        kind,
        title: card.title,
        year: card.year,
        rating: card.rating,
        runtime,
        genres: card.genres,
        overview: card.overview,
        tagline: d.tagline ?? "",
        language: d.original_language ?? "",
      }),
      cards,
    };
  }

  return { text: JSON.stringify({ error: `unknown tool ${name}` }), cards };
}

async function callGateway(messages: ChatMessage[], apiKey: string) {
  const res = await fetch(GATEWAY_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "Lovable-API-Key": apiKey,
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      tools: TOOLS,
      tool_choice: "auto",
    }),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Response(
      JSON.stringify({
        error:
          res.status === 429
            ? "Kaleido AI is being rate-limited right now. Please try again in a moment."
            : res.status === 402
            ? "AI credits are exhausted for this workspace. Please add credits to continue."
            : `AI gateway error: ${txt.slice(0, 200)}`,
      }),
      { status: res.status, headers: { "content-type": "application/json" } },
    );
  }
  return (await res.json()) as {
    choices: {
      message: {
        role: "assistant";
        content: string | null;
        tool_calls?: { id: string; type: "function"; function: { name: string; arguments: string } }[];
      };
    }[];
  };
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = process.env.LOVABLE_API_KEY;
        if (!apiKey) {
          return new Response(JSON.stringify({ error: "LOVABLE_API_KEY is not configured" }), {
            status: 500,
            headers: { "content-type": "application/json" },
          });
        }

        let payload: { messages?: { role: string; content: string }[] };
        try {
          payload = (await request.json()) as typeof payload;
        } catch {
          return new Response(JSON.stringify({ error: "Invalid JSON" }), { status: 400 });
        }
        const history = (payload.messages ?? []).filter(
          (m) => m && typeof m.content === "string" && ["user", "assistant"].includes(m.role),
        );
        if (!history.length) {
          return new Response(JSON.stringify({ error: "messages required" }), { status: 400 });
        }

        const messages: ChatMessage[] = [
          { role: "system", content: SYSTEM_PROMPT },
          ...history.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
        ];

        const recommendations: RecCard[] = [];
        const seen = new Set<string>();

        try {
          for (let step = 0; step < 6; step++) {
            const resp = await callGateway(messages, apiKey);
            const msg = resp.choices?.[0]?.message;
            if (!msg) throw new Error("Empty response from AI");

            if (msg.tool_calls?.length) {
              messages.push({
                role: "assistant",
                content: msg.content ?? "",
                tool_calls: msg.tool_calls,
              });
              for (const call of msg.tool_calls) {
                let args: Record<string, unknown> = {};
                try {
                  args = JSON.parse(call.function.arguments || "{}");
                } catch {
                  args = {};
                }
                let result: { text: string; cards: RecCard[] };
                try {
                  result = await runTool(call.function.name, args);
                } catch (err) {
                  result = {
                    text: JSON.stringify({ error: (err as Error).message }),
                    cards: [],
                  };
                }
                for (const c of result.cards) {
                  const key = `${c.kind}:${c.id}`;
                  if (!seen.has(key)) {
                    seen.add(key);
                    recommendations.push(c);
                  }
                }
                messages.push({
                  role: "tool",
                  tool_call_id: call.id,
                  name: call.function.name,
                  content: result.text,
                });
              }
              continue;
            }

            const reply = (msg.content ?? "").trim() || "I'm here — tell me a bit more about what you're in the mood for.";
            return Response.json({ reply, recommendations });
          }
          return Response.json({
            reply: "I explored a few options but need one more nudge — could you tell me your mood or a title you love?",
            recommendations,
          });
        } catch (err) {
          if (err instanceof Response) return err;
          return new Response(
            JSON.stringify({ error: (err as Error).message ?? "Kaleido AI failed" }),
            { status: 500, headers: { "content-type": "application/json" } },
          );
        }
      },
    },
  },
});
