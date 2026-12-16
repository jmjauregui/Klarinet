"use client";

import type { Track } from "./Player";
import type { Playlist } from "./AddToPlaylistModal";
import Artwork from "./Artwork";
import { cleanTitle } from "../lib/track";
import { HeartIcon, PlayIcon, Equalizer } from "./icons";

interface LibraryViewProps {
  playlists: Playlist[];
  favorites: Track[];
  recentlyPlayed: Track[];
  currentTrackId: string | null;
  isPlaying: boolean;
  onSelectPlaylist: (id: string) => void;
  onCreatePlaylist: () => void;
  onOpenFavorites: () => void;
  onPlay: (track: Track, list: Track[]) => void;
}

/** Mosaico 2×2 con las primeras carátulas de una lista. */
export function Mosaic({ tracks, className = "" }: { tracks: Track[]; className?: string }) {
  const covers = tracks.slice(0, 4);
  if (covers.length === 0) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-surface to-hover text-text-tertiary ${className}`}>
        <svg width="40%" height="40%" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
      </div>
    );
  }
  if (covers.length < 4) {
    return <Artwork id={covers[0].id} fallback={covers[0].thumbnail} className={className} />;
  }
  return (
    <div className={`grid grid-cols-2 grid-rows-2 ${className}`}>
      {covers.map((t) => (
        <Artwork key={t.id} id={t.id} fallback={t.thumbnail} className="w-full h-full" />
      ))}
    </div>
  );
}

export default function LibraryView({
  playlists,
  favorites,
  recentlyPlayed,
  currentTrackId,
  isPlaying,
  onSelectPlaylist,
  onCreatePlaylist,
  onOpenFavorites,
  onPlay,
}: LibraryViewProps) {
  return (
    <div className="animate-fade-up">
      <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-6">Tu biblioteca</h2>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6 mb-10">
        {/* Favoritos */}
        <button onClick={onOpenFavorites} className="group text-left cursor-pointer card-lift">
          <div className="relative aspect-square rounded-2xl overflow-hidden mb-2 shadow-lg bg-gradient-to-br from-accent via-accent to-[#7c3aed] flex items-center justify-center">
            <HeartIcon size={56} filled className="[&_path]:fill-white [&_path]:stroke-white drop-shadow-lg" />
            <span className="absolute bottom-3 left-3 right-3 text-white">
              <span className="block text-lg font-bold leading-tight">Favoritos</span>
              <span className="block text-xs text-white/80">{favorites.length} {favorites.length === 1 ? "canción" : "canciones"}</span>
            </span>
          </div>
        </button>

        {playlists.map((pl) => (
          <div key={pl.id} className="group relative card-lift">
            <button onClick={() => onSelectPlaylist(pl.id)} className="w-full text-left cursor-pointer">
              <Mosaic tracks={pl.tracks} className="aspect-square rounded-2xl overflow-hidden mb-2 shadow-lg" />
              <p className="text-sm font-semibold truncate">{pl.name}</p>
              <p className="text-xs text-text-secondary">
                {pl.tracks.length} {pl.tracks.length === 1 ? "canción" : "canciones"}
              </p>
            </button>
            {pl.tracks.length > 0 && (
              <div className="absolute inset-x-0 top-0 aspect-square pointer-events-none">
                <button
                  onClick={() => onPlay(pl.tracks[0], pl.tracks)}
                  className="pointer-events-auto absolute right-2.5 bottom-2.5 w-11 h-11 rounded-full bg-accent text-white flex items-center justify-center glow-accent md:opacity-0 md:translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all cursor-pointer"
                  aria-label={`Reproducir ${pl.name}`}
                >
                  <PlayIcon size={18} className="ml-0.5" />
                </button>
              </div>
            )}
          </div>
        ))}

        <button onClick={onCreatePlaylist} className="text-left cursor-pointer group">
          <div className="aspect-square rounded-2xl mb-2 border-2 border-dashed border-border group-hover:border-accent flex flex-col items-center justify-center gap-2 text-text-tertiary group-hover:text-accent transition-colors">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span className="text-sm font-medium">Nueva playlist</span>
          </div>
        </button>
      </div>

      {recentlyPlayed.length > 0 && (
        <section>
          <h3 className="text-xl font-bold mb-3">Historial</h3>
          <ul className="divide-y divide-border/60">
            {recentlyPlayed.slice(0, 15).map((t) => {
              const active = currentTrackId === t.id;
              return (
                <li key={t.id}>
                  <button
                    onClick={() => onPlay(t, recentlyPlayed)}
                    className="w-full flex items-center gap-3 py-2.5 px-2 -mx-2 rounded-xl hover:bg-hover text-left cursor-pointer"
                  >
                    <Artwork id={t.id} fallback={t.thumbnail} className="w-12 h-12 rounded-lg flex-shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className={`block text-sm font-medium truncate ${active ? "text-accent" : ""}`}>{cleanTitle(t.title)}</span>
                      <span className="block text-xs text-text-secondary truncate">{t.artist}</span>
                    </span>
                    {active && <Equalizer playing={isPlaying} className="text-accent mr-2" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
