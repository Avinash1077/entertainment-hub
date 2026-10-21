export type MediaKind = "movie" | "tv" | "anime" | "classic";

export interface MediaSummary {
  id: string | number;
  kind: MediaKind;
  title: string;
  originalTitle?: string | null;
  poster: string | null;
  backdrop?: string | null;
  overview?: string | null;
  rating?: number | null;
  year?: string | null;
  genres?: string[];
  href: string;
}

export interface CastMember {
  id: number | string;
  name: string;
  character?: string | null;
  profile: string | null;
}

export interface Video {
  key: string;
  site: string;
  name: string;
  type: string;
}

export interface MediaDetail extends MediaSummary {
  status?: string | null;
  runtime?: number | null;
  language?: string | null;
  studios?: string[];
  releaseDate?: string | null;
  trailerKey?: string | null;
  cast?: CastMember[];
  director?: string | null;
  similar?: MediaSummary[];
  recommendations?: MediaSummary[];
  // TV / web series
  seasons?: number | null;
  episodes?: number | null;
  episodeRuntime?: number[];
  seasonList?: { number: number; name: string; episodeCount: number; airDate: string | null; poster: string | null }[];
  // Anime specific
  japaneseTitle?: string | null;
  englishTitle?: string | null;
  source?: string | null;
  season?: string | null;
  openingThemes?: string[];
  endingThemes?: string[];
  voiceActors?: { character: string; actor: string; profile: string | null }[];
}
