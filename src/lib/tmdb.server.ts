// Server-only TMDb helper. Supports both v4 read tokens (JWT) and v3 API keys.
const TMDB_BASE = "https://api.themoviedb.org/3";

export const IMG = {
  poster: (p: string | null | undefined, size: "w185" | "w342" | "w500" = "w342") =>
    p ? `https://image.tmdb.org/t/p/${size}${p}` : null,
  backdrop: (p: string | null | undefined, size: "w780" | "w1280" | "original" = "w1280") =>
    p ? `https://image.tmdb.org/t/p/${size}${p}` : null,
  profile: (p: string | null | undefined, size: "w185" | "h632" = "w185") =>
    p ? `https://image.tmdb.org/t/p/${size}${p}` : null,
};

export async function tmdb<T = unknown>(
  path: string,
  params: Record<string, string | number | undefined> = {},
): Promise<T> {
  const token = process.env.TMDB_API_READ_TOKEN;
  if (!token) throw new Error("TMDB_API_READ_TOKEN is not configured");

  const url = new URL(TMDB_BASE + path);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
  }

  const isJwt = token.startsWith("eyJ");
  const headers: Record<string, string> = { accept: "application/json" };
  if (isJwt) {
    headers.Authorization = `Bearer ${token}`;
  } else {
    url.searchParams.set("api_key", token);
  }

  const res = await fetch(url.toString(), { headers });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`TMDb ${res.status}: ${text.slice(0, 200)}`);
  }
  return (await res.json()) as T;
}
