import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SoundtrackAlbum } from "./spotify.server";

export const getSoundtrack = createServerFn({ method: "GET" })
  .inputValidator((i: { title: string; year?: string | null }) =>
    z.object({ title: z.string(), year: z.string().nullable().optional() }).parse(i),
  )
  .handler(async ({ data }): Promise<SoundtrackAlbum | null> => {
    const { findSoundtrack } = await import("./spotify.server");
    return findSoundtrack(data.title, data.year ?? null);
  });
