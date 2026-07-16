// Server-only optional AniList enrichment. NEVER throws — returns null on any failure.

export interface AniListExtras {
  japaneseTitle: string | null;
  englishTitle: string | null;
  source: string | null;
  season: string | null;
  studios: string[];
  voiceActors: { character: string; actor: string; profile: string | null }[];
  openingThemes?: string[];
  endingThemes?: string[];
}

interface AniListResp {
  data?: {
    Media?: {
      title?: { romaji?: string; english?: string; native?: string };
      source?: string | null;
      season?: string | null;
      seasonYear?: number | null;
      studios?: { nodes?: { name: string; isAnimationStudio: boolean }[] };
      characters?: {
        edges?: {
          node?: { name?: { full?: string }; image?: { medium?: string | null } | null };
          voiceActors?: { name?: { full?: string }; image?: { medium?: string | null } | null }[];
        }[];
      };
    } | null;
  };
  errors?: unknown;
}

export async function getAniListExtras(
  title: string,
  year?: string | null,
): Promise<AniListExtras | null> {
  const query = `query($s:String,$y:Int){
    Media(search:$s, type:ANIME, seasonYear:$y){
      title { romaji english native }
      source season seasonYear
      studios(isMain:true) { nodes { name isAnimationStudio } }
      characters(sort: ROLE, perPage: 12) {
        edges {
          node { name { full } image { medium } }
          voiceActors(language: JAPANESE) { name { full } image { medium } }
        }
      }
    }
  }`;
  const variables: Record<string, unknown> = { s: title };
  if (year) variables.y = Number(year);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", accept: "application/json" },
      body: JSON.stringify({ query, variables }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = (await res.json()) as AniListResp;
    if (json.errors || !json.data?.Media) return null;
    const m = json.data.Media;
    return {
      japaneseTitle: m.title?.native ?? null,
      englishTitle: m.title?.english ?? null,
      source: m.source ?? null,
      season: [m.season, m.seasonYear].filter(Boolean).join(" ") || null,
      studios: (m.studios?.nodes ?? []).filter((s) => s.isAnimationStudio).map((s) => s.name),
      voiceActors: (m.characters?.edges ?? []).map((e) => ({
        character: e.node?.name?.full ?? "",
        actor: e.voiceActors?.[0]?.name?.full ?? "Unknown",
        profile: e.voiceActors?.[0]?.image?.medium ?? e.node?.image?.medium ?? null,
      })),
    };
  } catch {
    return null;
  }
}
