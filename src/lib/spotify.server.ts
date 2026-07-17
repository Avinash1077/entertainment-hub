// Soundtrack lookup via iTunes Search API (free, no auth, native 30s previews).
// File name kept for backwards compatibility with existing imports.

export interface SoundtrackAlbum {
  id: string;
  name: string;
  url: string;
  image: string | null;
  artists: string[];
  releaseDate: string | null;
  tracks: { name: string; url: string; durationMs: number; preview: string | null }[];
}

interface ITunesAlbum {
  collectionId: number;
  collectionName: string;
  artistName: string;
  collectionViewUrl: string;
  artworkUrl100?: string;
  releaseDate?: string;
  primaryGenreName?: string;
  trackCount?: number;
}

interface ITunesTrack {
  trackId: number;
  trackName: string;
  trackViewUrl: string;
  previewUrl?: string;
  trackTimeMillis?: number;
  trackNumber?: number;
  discNumber?: number;
}

export async function findSoundtrack(
  title: string,
  year?: string | null,
): Promise<SoundtrackAlbum | null> {
  try {
    const term = encodeURIComponent(`${title} soundtrack`);
    const searchUrl = `https://itunes.apple.com/search?term=${term}&entity=album&limit=20&media=music`;
    const res = await fetch(searchUrl);
    if (!res.ok) return null;
    const data = (await res.json()) as { results?: ITunesAlbum[] };
    const items = data.results ?? [];
    if (items.length === 0) return null;

    const t = title.toLowerCase();
    const scored = items
      .map((a) => {
        const n = a.collectionName.toLowerCase();
        let score = 0;
        if (n.includes("soundtrack") || n.includes("original score") || n.includes("motion picture") || n.includes("original motion picture"))
          score += 5;
        if (n.includes(t)) score += 3;
        if (year && a.releaseDate?.startsWith(year)) score += 2;
        if ((a.primaryGenreName ?? "").toLowerCase().includes("soundtrack")) score += 2;
        return { a, score };
      })
      .sort((x, y) => y.score - x.score);

    const pick = scored[0].a;

    // Fetch tracks for the picked album.
    const lookupUrl = `https://itunes.apple.com/lookup?id=${pick.collectionId}&entity=song&limit=200`;
    const trackRes = await fetch(lookupUrl);
    if (!trackRes.ok) return null;
    const trackData = (await trackRes.json()) as {
      results?: (ITunesAlbum | (ITunesTrack & { wrapperType: string; kind?: string }))[];
    };
    const rawTracks = (trackData.results ?? []).filter(
      (r): r is ITunesTrack & { wrapperType: string; kind?: string } =>
        (r as { wrapperType?: string }).wrapperType === "track" &&
        (r as { kind?: string }).kind === "song",
    );
    rawTracks.sort(
      (a, b) => (a.discNumber ?? 1) - (b.discNumber ?? 1) || (a.trackNumber ?? 0) - (b.trackNumber ?? 0),
    );

    // Upscale artwork.
    const image = pick.artworkUrl100 ? pick.artworkUrl100.replace("100x100", "600x600") : null;

    return {
      id: String(pick.collectionId),
      name: pick.collectionName,
      url: pick.collectionViewUrl,
      image,
      artists: pick.artistName ? [pick.artistName] : [],
      releaseDate: pick.releaseDate ?? null,
      tracks: rawTracks.map((tr) => ({
        name: tr.trackName,
        url: tr.trackViewUrl,
        durationMs: tr.trackTimeMillis ?? 0,
        preview: tr.previewUrl ?? null,
      })),
    };
  } catch {
    return null;
  }
}
