import type { Track } from "../components/Player";

/**
 * Estadísticas locales de escucha para personalizar la app (splash, favicon…).
 * Formato compacto porque el script del splash las lee antes de que cargue React:
 *   klarinet-playcounts: { [videoId]: { c: veces, t: título, a: artista, l: última vez } }
 *   klarinet-genre-plays: { [genreId]: veces }
 */

const PLAYS_KEY = "klarinet-playcounts";
const GENRES_KEY = "klarinet-genre-plays";
const MAX_TRACKS = 150;

type PlayCounts = Record<string, { c: number; t: string; a: string; l: number }>;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // almacenamiento lleno o bloqueado
  }
}

export function recordPlay(track: Track) {
  const counts = read<PlayCounts>(PLAYS_KEY, {});
  const prev = counts[track.id];
  counts[track.id] = { c: (prev?.c ?? 0) + 1, t: track.title, a: track.artist, l: Date.now() };

  const ids = Object.keys(counts);
  if (ids.length > MAX_TRACKS) {
    // Conservar las más escuchadas (y, a igualdad, las más recientes)
    ids
      .sort((x, y) => counts[y].c - counts[x].c || counts[y].l - counts[x].l)
      .slice(MAX_TRACKS)
      .forEach((id) => delete counts[id]);
  }
  write(PLAYS_KEY, counts);
}

export function recordGenrePlay(genreId: string) {
  const counts = read<Record<string, number>>(GENRES_KEY, {});
  counts[genreId] = (counts[genreId] ?? 0) + 1;
  write(GENRES_KEY, counts);
}
