"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { GENRES } from "../lib/genres";
import type { Track } from "./Player";
import type { SearchResultItem } from "../types/api";
import Artwork from "./Artwork";
import { AmbientBackground } from "./NowPlaying";
import { Equalizer, PlayIcon, CarIcon } from "./icons";
import { cleanTitle, resultToTrack } from "../lib/track";
import { fetchGenreTracks } from "../lib/genre";

interface HomeViewProps {
  onPlayTrack: (track: Track, trackList?: Track[], genreId?: string) => void;
  currentTrackId: string | null;
  recentlyPlayed: Track[];
  onRemoveFromHistory: (trackId: string) => void;
  isPlaying: boolean;
  onOpenCarMode: () => void;
}

interface CustomTag {
  id: string;
  label: string;
}

interface GenreSection {
  genreId: string;
  label: string;
  emoji: string;
  color: string;
  tracks: SearchResultItem[];
  isLoading: boolean;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Buenos días";
  if (hour < 19) return "Buenas tardes";
  return "Buenas noches";
}

function loadCustomTags(): CustomTag[] {
  try {
    const stored = localStorage.getItem("klarinet-custom-tags");
    if (stored) return JSON.parse(stored);
  } catch {
    // ignorar
  }
  return [];
}

function saveCustomTags(tags: CustomTag[]) {
  localStorage.setItem("klarinet-custom-tags", JSON.stringify(tags));
}

export default function HomeView({
  onPlayTrack,
  currentTrackId,
  recentlyPlayed,
  onRemoveFromHistory,
  isPlaying: playerIsPlaying,
  onOpenCarMode,
}: HomeViewProps) {
  const [userGenres, setUserGenres] = useState<string[]>([]);
  const [customTags, setCustomTags] = useState<CustomTag[]>([]);
  const [genreSections, setGenreSections] = useState<GenreSection[]>([]);
  const [newTagText, setNewTagText] = useState("");
  const [showTagInput, setShowTagInput] = useState(false);
  const tagInputRef = useRef<HTMLInputElement>(null);

  // Cargar preferencias de géneros y tags personalizados
  useEffect(() => {
    try {
      const stored = localStorage.getItem("klarinet-preferences");
      if (stored) {
        setUserGenres(JSON.parse(stored));
      }
    } catch {
      // ignorar
    }
    setCustomTags(loadCustomTags());
  }, []);

  // Focus input cuando se muestra
  useEffect(() => {
    if (showTagInput && tagInputRef.current) {
      tagInputRef.current.focus();
    }
  }, [showTagInput]);

  // Resolver la info de un tag (built-in o custom)
  const resolveTag = useCallback(
    (tagId: string) => {
      const builtIn = GENRES.find((g) => g.id === tagId);
      if (builtIn) return builtIn;
      const custom = customTags.find((t) => t.id === tagId);
      if (custom)
        return { id: custom.id, label: custom.label, emoji: "🏷️", color: "#6b7280" };
      return { id: tagId, label: tagId, emoji: "🎵", color: "#6b7280" };
    },
    [customTags]
  );

  // Buscar canciones por cada género/tag seleccionado
  useEffect(() => {
    if (userGenres.length === 0) {
      setGenreSections([]);
      return;
    }

    const sections: GenreSection[] = userGenres.map((gId) => {
      const info = resolveTag(gId);
      return {
        genreId: gId,
        label: info.label,
        emoji: info.emoji,
        color: info.color,
        tracks: [],
        isLoading: true,
      };
    });
    setGenreSections(sections);

    sections.forEach((section, i) => {
      setTimeout(() => {
        loadSection(section.genreId, section.label);
      }, i * 400);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userGenres, customTags]);

  const loadSection = useCallback(
    async (genreId: string, label: string) => {
      try {
        const merged = await fetchGenreTracks(label);

        if (merged.length > 0) {
          setGenreSections((prev) =>
            prev.map((s) =>
              s.genreId === genreId
                ? { ...s, tracks: merged, isLoading: false }
                : s
            )
          );
        } else {
          setGenreSections((prev) =>
            prev.map((s) =>
              s.genreId === genreId ? { ...s, isLoading: false } : s
            )
          );
        }
      } catch {
        setGenreSections((prev) =>
          prev.map((s) =>
            s.genreId === genreId ? { ...s, isLoading: false } : s
          )
        );
      }
    },
    []
  );

  const handleToggleGenre = (genreId: string) => {
    setUserGenres((prev) => {
      let next: string[];
      if (prev.includes(genreId)) {
        next = prev.filter((g) => g !== genreId);
      } else {
        next = [...prev, genreId];
      }
      localStorage.setItem("klarinet-preferences", JSON.stringify(next));
      return next;
    });
  };

  const handleAddCustomTag = () => {
    const label = newTagText.trim();
    if (!label) return;
    // Crear id slug
    const id = `custom-${label.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "")}`;
    // No duplicar
    if (
      customTags.some((t) => t.id === id) ||
      GENRES.some((g) => g.id === id)
    )
      return;

    const newTag: CustomTag = { id, label };
    const updatedTags = [...customTags, newTag];
    setCustomTags(updatedTags);
    saveCustomTags(updatedTags);

    // Activar automáticamente
    setUserGenres((prev) => {
      const next = [...prev, id];
      localStorage.setItem("klarinet-preferences", JSON.stringify(next));
      return next;
    });

    setNewTagText("");
    setShowTagInput(false);
  };

  const handleRemoveCustomTag = (tagId: string) => {
    setCustomTags((prev) => {
      const next = prev.filter((t) => t.id !== tagId);
      saveCustomTags(next);
      return next;
    });
    // Desactivar si estaba activo
    setUserGenres((prev) => {
      const next = prev.filter((g) => g !== tagId);
      localStorage.setItem("klarinet-preferences", JSON.stringify(next));
      return next;
    });
  };

  const handlePlayFromSection = (
    item: SearchResultItem,
    sectionTracks: SearchResultItem[],
    genreId: string
  ) => {
    const track = resultToTrack(item);
    const trackList = sectionTracks.map(resultToTrack);
    onPlayTrack(track, trackList, genreId);
  };

  const handlePlayRecentTrack = (track: Track) => {
    onPlayTrack(track, recentlyPlayed);
  };

  const hero = recentlyPlayed[0];
  const heroActive = !!hero && currentTrackId === hero.id;
  const today = new Date().toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div>
      {/* Saludo */}
      <section className="mb-5 md:mb-8 animate-fade-up">
        <p className="text-xs md:text-sm font-medium text-text-tertiary uppercase tracking-wider">{today}</p>
        <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight text-gradient pb-1">{getGreeting()}</h2>
      </section>

      {/* Destacados: continuar escuchando + modo auto */}
      <section className="grid md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-3 md:gap-4 mb-8 md:mb-10 animate-fade-up" style={{ animationDelay: "60ms" }}>
        {hero ? (
          <button
            onClick={() => handlePlayRecentTrack(hero)}
            className="force-dark group relative overflow-hidden rounded-3xl text-left min-h-[170px] md:min-h-[240px] bg-black cursor-pointer"
          >
            <AmbientBackground id={hero.id} />
            <div className="relative z-10 h-full flex items-center gap-4 md:gap-7 p-5 md:p-8">
              <Artwork
                id={hero.id}
                fallback={hero.thumbnail}
                size="lg"
                className="w-28 h-28 md:w-44 md:h-44 rounded-2xl shadow-[0_20px_50px_-12px_rgb(0_0_0/0.8)] flex-shrink-0 transition-transform duration-500 group-hover:scale-[1.04]"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] md:text-[11px] uppercase tracking-[0.2em] text-text-secondary mb-1">
                  {heroActive ? "Sonando ahora" : "Continuar escuchando"}
                </p>
                <p className="text-xl md:text-3xl font-bold leading-tight line-clamp-2">{cleanTitle(hero.title)}</p>
                <p className="text-sm md:text-base text-text-secondary truncate mt-1">{hero.artist}</p>
                <span className="mt-4 inline-flex items-center gap-2 h-10 px-5 rounded-full bg-white text-black text-sm font-semibold transition-transform group-hover:scale-105">
                  {heroActive && playerIsPlaying ? <Equalizer /> : <PlayIcon size={16} />}
                  {heroActive ? "Sonando" : "Reproducir"}
                </span>
              </div>
            </div>
          </button>
        ) : (
          <div className="relative overflow-hidden rounded-3xl min-h-[170px] p-6 md:p-8 bg-gradient-to-br from-accent to-[#7c3aed] text-white flex flex-col justify-end">
            <p className="text-2xl md:text-3xl font-bold leading-tight">Tu música, sin descargas.</p>
            <p className="text-white/80 mt-1">Busca un artista o toca una canción de abajo para empezar.</p>
          </div>
        )}
        <button
          onClick={onOpenCarMode}
          className="group rounded-3xl p-4 md:p-6 text-left bg-surface border border-border hover:bg-hover transition-colors cursor-pointer flex md:flex-col items-center md:items-start md:justify-between gap-4"
        >
          <span className="logo-mark w-12 h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center text-white flex-shrink-0">
            <CarIcon size={26} />
          </span>
          <span className="flex-1 md:flex-none min-w-0">
            <span className="block text-lg md:text-xl font-bold">Modo auto</span>
            <span className="block text-sm text-text-secondary">Botones gigantes y gestos para usar mientras manejas.</span>
          </span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="md:hidden text-text-tertiary flex-shrink-0">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </section>

      {/* Chips de géneros + tags personalizados */}
      <section className="mb-6 md:mb-8">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-text-tertiary uppercase tracking-wider">
            Tus géneros
          </h3>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          {/* Géneros predefinidos */}
          {GENRES.map((genre) => {
            const isActive = userGenres.includes(genre.id);
            return (
              <button
                key={genre.id}
                onClick={() => handleToggleGenre(genre.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer border ${
                  isActive
                    ? "border-accent bg-accent/10 text-accent"
                    : "border-border bg-surface/40 text-text-tertiary hover:border-text-tertiary hover:text-text-secondary"
                }`}
              >
                <span>{genre.emoji}</span>
                {genre.label}
              </button>
            );
          })}

          {/* Tags personalizados */}
          {customTags.map((tag) => {
            const isActive = userGenres.includes(tag.id);
            return (
              <div key={tag.id} className="relative group/tag">
                <button
                  onClick={() => handleToggleGenre(tag.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer border ${
                    isActive
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-border bg-surface/40 text-text-tertiary hover:border-text-tertiary hover:text-text-secondary"
                  }`}
                >
                  <span>🏷️</span>
                  {tag.label}
                </button>
                {/* Botón eliminar en hover */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveCustomTag(tag.id);
                  }}
                  className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white rounded-full text-[10px] leading-none flex items-center justify-center opacity-0 group-hover/tag:opacity-100 transition-opacity cursor-pointer shadow-sm"
                  title="Eliminar tag"
                >
                  ×
                </button>
              </div>
            );
          })}

          {/* Botón agregar tag / input */}
          {showTagInput ? (
            <div className="flex items-center gap-1.5">
              <input
                ref={tagInputRef}
                type="text"
                value={newTagText}
                onChange={(e) => setNewTagText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleAddCustomTag();
                  if (e.key === "Escape") {
                    setShowTagInput(false);
                    setNewTagText("");
                  }
                }}
                placeholder="Ej: Lo-Fi, Cumbia..."
                className="px-3 py-1.5 rounded-full text-xs font-medium border border-accent bg-accent/5 text-foreground placeholder:text-text-tertiary outline-none w-36 md:w-44"
                maxLength={30}
              />
              <button
                onClick={handleAddCustomTag}
                disabled={!newTagText.trim()}
                className="w-7 h-7 rounded-full bg-accent text-white flex items-center justify-center text-sm font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
              >
                ✓
              </button>
              <button
                onClick={() => {
                  setShowTagInput(false);
                  setNewTagText("");
                }}
                className="w-7 h-7 rounded-full bg-surface border border-border text-text-tertiary flex items-center justify-center text-sm cursor-pointer hover:text-foreground transition-colors"
              >
                ×
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowTagInput(true)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium border border-dashed border-text-tertiary text-text-tertiary hover:border-accent hover:text-accent transition-all cursor-pointer"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Nuevo tag
            </button>
          )}
        </div>
      </section>

      {/* Escuchado recientemente */}
      {recentlyPlayed.length > 1 && (
        <section className="mb-8 md:mb-10 animate-fade-up" style={{ animationDelay: "120ms" }}>
          <h3 className="text-xl md:text-2xl font-bold mb-3 md:mb-4">Escuchado recientemente</h3>
          <Carousel>
            {recentlyPlayed.slice(0, 20).map((track, idx) => {
              const active = currentTrackId === track.id;
              return (
                <div key={`${track.id}-${idx}`} className="group/card relative flex-shrink-0 w-32 md:w-40 snap-start">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveFromHistory(track.id);
                    }}
                    className="absolute top-1.5 right-1.5 z-10 w-6 h-6 bg-black/60 backdrop-blur-sm text-white rounded-full text-sm flex items-center justify-center opacity-0 group-hover/card:opacity-100 transition-opacity cursor-pointer hover:bg-red-500"
                    title="Eliminar del historial"
                  >
                    ×
                  </button>
                  <TrackCard
                    id={track.id}
                    thumbnail={track.thumbnail}
                    title={track.title}
                    subtitle={track.artist}
                    active={active}
                    playing={active && playerIsPlaying}
                    onClick={() => handlePlayRecentTrack(track)}
                  />
                </div>
              );
            })}
          </Carousel>
        </section>
      )}

      {/* Secciones por género */}
      {genreSections.map((section, sIdx) => (
        <section key={section.genreId} className="mb-8 md:mb-10 animate-fade-up" style={{ animationDelay: `${160 + sIdx * 60}ms` }}>
          <div className="flex items-center gap-2 mb-3 md:mb-4">
            <span className="text-xl">{section.emoji}</span>
            <h3 className="text-xl md:text-2xl font-bold flex-1">{section.label}</h3>
            {section.tracks.length > 0 && (
              <button
                onClick={() => handlePlayFromSection(section.tracks[0], section.tracks, section.genreId)}
                className="flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
              >
                <PlayIcon size={12} />
                Reproducir
              </button>
            )}
          </div>

          {section.isLoading ? (
            <Carousel>
              {[...Array(6)].map((_, i) => (
                <div key={i} className="flex-shrink-0 w-36 md:w-44">
                  <div className="skeleton aspect-square rounded-2xl mb-2" />
                  <div className="skeleton h-3 rounded w-3/4 mb-1.5" />
                  <div className="skeleton h-2.5 rounded w-1/2" />
                </div>
              ))}
            </Carousel>
          ) : section.tracks.length > 0 ? (
            <Carousel>
              {section.tracks.map((item) => {
                const active = currentTrackId === item.ID;
                return (
                  <div key={item.ID} className="flex-shrink-0 w-36 md:w-44 snap-start">
                    <TrackCard
                      id={item.ID}
                      thumbnail={item.thumbnail_src}
                      title={item.title}
                      subtitle={item.uploader.username}
                      badge={item.duration_text}
                      active={active}
                      playing={active && playerIsPlaying}
                      onClick={() => handlePlayFromSection(item, section.tracks, section.genreId)}
                    />
                  </div>
                );
              })}
            </Carousel>
          ) : (
            <p className="text-text-tertiary text-sm">No pudimos cargar canciones de este género. Intenta más tarde.</p>
          )}
        </section>
      ))}

      {/* Estado vacío si no hay géneros */}
      {userGenres.length === 0 && (
        <section className="text-center py-12">
          <p className="text-text-secondary text-lg mb-1">Activa algunos géneros</p>
          <p className="text-text-tertiary text-sm">Usa los chips de arriba para llenar tu inicio de música</p>
        </section>
      )}
    </div>
  );
}

function Carousel({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto overflow-y-hidden scrollbar-thin -mx-4 px-4 md:-mx-8 md:px-8 snap-x snap-mandatory scroll-px-4 md:scroll-px-8">
      <div className="flex gap-3 md:gap-4 pb-2 w-max">{children}</div>
    </div>
  );
}

function TrackCard({
  id,
  thumbnail,
  title,
  subtitle,
  badge,
  active,
  playing,
  onClick,
}: {
  id: string;
  thumbnail: string;
  title: string;
  subtitle: string;
  badge?: string;
  active: boolean;
  playing: boolean;
  onClick: () => void;
}) {
  return (
    <button onClick={onClick} className="group w-full text-left cursor-pointer card-lift">
      <div className="relative aspect-square rounded-2xl overflow-hidden mb-2 shadow-md group-hover:shadow-xl transition-shadow">
        <Artwork id={id} fallback={thumbnail} alt={title} className="w-full h-full" imgClassName="transition-transform duration-500 group-hover:scale-105" />
        {badge && (
          <span className="absolute top-1.5 left-1.5 bg-black/55 backdrop-blur-sm text-white text-[10px] font-medium px-1.5 py-0.5 rounded-md">{badge}</span>
        )}
        <span
          className={`absolute right-2 bottom-2 w-10 h-10 rounded-full bg-accent text-white flex items-center justify-center glow-accent transition-all ${
            active ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0"
          }`}
        >
          {active ? <Equalizer playing={playing} /> : <PlayIcon size={16} className="ml-0.5" />}
        </span>
      </div>
      <p className={`text-[13px] font-semibold leading-snug line-clamp-2 ${active ? "text-accent" : "text-foreground"}`}>{cleanTitle(title)}</p>
      <p className="text-xs text-text-secondary truncate mt-0.5">{subtitle}</p>
    </button>
  );
}
