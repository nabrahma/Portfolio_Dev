import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { site } from "@/content/site";

/**
 * Track details for the desk's music card. Artwork comes from Apple's
 * public iTunes lookup API (no key); playback is handled in the browser
 * by the card itself. A failed lookup only costs the artwork.
 */

export type Track = {
  title: string;
  artist: string;
  art: string | null;
  youtubeId: string;
  startAt: number;
};

export async function getTrack(): Promise<Track> {
  "use cache";
  cacheLife("days");
  cacheTag("music");

  const { appleTrackId, title, artist, youtubeId, startAt } = site.music;
  let art: string | null = null;
  try {
    const res = await fetch(`https://itunes.apple.com/lookup?id=${appleTrackId}&entity=song`, {
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) throw new Error(`iTunes lookup ${res.status}`);
    const t = (await res.json())?.results?.[0];
    // The API returns a 100px thumbnail; the same URL serves any size.
    if (typeof t?.artworkUrl100 === "string") art = t.artworkUrl100.replace("100x100bb", "600x600bb");
  } catch (error) {
    console.warn("[music] artwork lookup failed:", (error as Error).message);
  }
  return { title, artist, art, youtubeId, startAt };
}
