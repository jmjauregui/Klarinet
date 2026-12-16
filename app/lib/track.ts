import type { SearchResultItem } from "../types/api";
import type { Track } from "../components/Player";

export function resultToTrack(item: SearchResultItem): Track {
  return {
    title: item.title,
    artist: item.uploader.username,
    thumbnail: item.thumbnail_src,
    duration: item.duration,
    url: item.url,
    id: item.ID,
  };
}

const NOISE =
  /\s*[([](?:[^)\]]*\b(?:official|oficial|video|v[ií]deo|audio|lyrics?|letra|visuali[sz]er|hd|hq|4k|mv|clip)\b[^)\]]*)[)\]]/gi;

/** Quita el ruido típico de títulos de YouTube: "(Official Music Video)", "[Audio]", etc. */
export function cleanTitle(title: string): string {
  const cleaned = title.replace(NOISE, "").replace(/\s{2,}/g, " ").trim();
  return cleaned || title;
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Fisher–Yates sobre una copia. */
export function shuffled<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
