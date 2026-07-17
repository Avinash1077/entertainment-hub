// Server-only Spotify helper using client credentials flow.

let cachedToken: { token: string; expires: number } | null = null;

async function getSpotifyToken(): Promise<string | null> {
  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  console.log("[spotify] token check id?", !!id, "secret?", !!secret);
  if (!id || !secret) return null;
  if (cachedToken && cachedToken.expires > Date.now() + 30_000) return cachedToken.token;
  try {
    const res = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${btoa(`${id}:${secret}`)}`,
      },
      body: "grant_type=client_credentials",
    });
    if (!res.ok) return null;
    const j = (await res.json()) as { access_token: string; expires_in: number };
    cachedToken = { token: j.access_token, expires: Date.now() + j.expires_in * 1000 };
    return j.access_token;
  } catch {
    return null;
  }
}

export interface SoundtrackAlbum {
  id: string;
  name: string;
  url: string;
  image: string | null;
  artists: string[];
  releaseDate: string | null;
  tracks: { name: string; url: string; durationMs: number; preview: string | null }[];
}

interface SpotifyAlbumHit {
  id: string;
  name: string;
  release_date?: string;
  images?: { url: string }[];
  external_urls?: { spotify?: string };
  artists?: { name: string }[];
  album_type?: string;
}

export async function findSoundtrack(
  title: string,
  year?: string | null,
): Promise<SoundtrackAlbum | null> {
  const token = await getSpotifyToken();
  if (!token) return null;
  try {
    const query = `${title} soundtrack`;
    const url = `https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=album&limit=10`;
    const searchRes = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    console.log("[spotify] search", query, "status", searchRes.status);
    if (!searchRes.ok) {
      console.log("[spotify] search body", await searchRes.text().catch(() => ""));
      return null;
    }
    const data = (await searchRes.json()) as { albums?: { items?: SpotifyAlbumHit[] } };
    const items = data.albums?.items ?? [];
    console.log("[spotify] items", items.length);
    if (items.length === 0) return null;

    // Prefer album types that look like soundtracks; then match year if provided.
    const scored = items
      .map((a) => {
        const name = a.name.toLowerCase();
        let score = 0;
        if (name.includes("soundtrack") || name.includes("original score") || name.includes("motion picture")) score += 5;
        if (year && a.release_date?.startsWith(year)) score += 3;
        if (name.includes(title.toLowerCase())) score += 2;
        if (a.album_type === "album") score += 1;
        return { a, score };
      })
      .sort((x, y) => y.score - x.score);

    const pick = scored[0].a;
    const tracksRes = await fetch(
      `https://api.spotify.com/v1/albums/${pick.id}/tracks?limit=50`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    if (!tracksRes.ok) return null;
    const t = (await tracksRes.json()) as {
      items?: {
        name: string;
        duration_ms: number;
        preview_url: string | null;
        external_urls?: { spotify?: string };
      }[];
    };
    return {
      id: pick.id,
      name: pick.name,
      url: pick.external_urls?.spotify ?? `https://open.spotify.com/album/${pick.id}`,
      image: pick.images?.[0]?.url ?? null,
      artists: pick.artists?.map((a) => a.name) ?? [],
      releaseDate: pick.release_date ?? null,
      tracks: (t.items ?? []).map((tr) => ({
        name: tr.name,
        url: tr.external_urls?.spotify ?? "",
        durationMs: tr.duration_ms,
        preview: tr.preview_url,
      })),
    };
  } catch {
    return null;
  }
}
