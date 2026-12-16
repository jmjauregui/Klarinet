"use client";

import { useState } from "react";
import type { PlayerApi } from "./Player";
import { repeatLabel } from "./Player";
import Artwork, { artworkUrl } from "./Artwork";
import SeekBar from "./SeekBar";
import { cleanTitle } from "../lib/track";
import {
  PlayIcon,
  PauseIcon,
  NextIcon,
  PrevIcon,
  ShuffleIcon,
  RepeatIcon,
  HeartIcon,
  QueueIcon,
  VolumeIcon,
  CarIcon,
  ChevronDownIcon,
} from "./icons";

/** Fondo animado con la carátula difuminada girando lentamente. */
export function AmbientBackground({ id, className = "" }: { id: string; className?: string }) {
  const src = artworkUrl(id, "sm");
  return (
    <div className={`ambient ${className}`} aria-hidden>
      <img src={src} alt="" />
      <img src={src} alt="" />
    </div>
  );
}

export default function NowPlaying({
  api,
  onClose,
  onOpenCarMode,
}: {
  api: PlayerApi;
  onClose: () => void;
  onOpenCarMode: () => void;
}) {
  const [showQueue, setShowQueue] = useState(false);
  const { track, isPlaying } = api;
  const volume = api.isMuted ? 0 : api.volume;

  return (
    <div className="force-dark fixed inset-0 z-50 bg-black text-foreground animate-slide-up flex flex-col">
      <AmbientBackground id={track.id} />

      <div
        className="relative z-10 flex flex-col flex-1 min-h-0 w-full max-w-6xl mx-auto px-6 md:px-10"
        style={{ paddingTop: "max(env(safe-area-inset-top), 10px)", paddingBottom: "max(env(safe-area-inset-bottom), 16px)" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between py-2 flex-shrink-0">
          <button onClick={onClose} className="w-11 h-11 -ml-2 flex items-center justify-center rounded-full hover:bg-hover cursor-pointer" aria-label="Cerrar">
            <ChevronDownIcon size={26} />
          </button>
          <div className="text-center">
            <p className="text-[11px] uppercase tracking-[0.2em] text-text-tertiary">Reproduciendo</p>
            <p className="text-sm font-semibold">{api.upNext.length > 0 ? `${api.upNext.length} en cola` : "Radio Klarinet"}</p>
          </div>
          <button
            onClick={onOpenCarMode}
            className="h-11 px-3 -mr-2 flex items-center gap-2 rounded-full hover:bg-hover cursor-pointer text-sm font-medium"
            aria-label="Modo auto"
          >
            <CarIcon size={20} />
            <span className="hidden sm:inline">Modo auto</span>
          </button>
        </div>

        <div className="flex-1 min-h-0 grid lg:grid-cols-[minmax(0,1fr)_380px] gap-10">
          {/* Columna principal */}
          <div className="flex flex-col min-h-0">
            {/* Carátula o cola (móvil) */}
            <div className="flex-1 min-h-0 flex items-center justify-center py-4">
              {showQueue ? (
                <QueueList api={api} className="lg:hidden w-full h-full" />
              ) : null}
              <div
                className={`${showQueue ? "hidden lg:block" : ""} aspect-square h-full max-h-[min(70vw,460px)] lg:max-h-[min(52vh,520px)] max-w-full rounded-2xl overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] shadow-[0_30px_80px_-20px_rgb(0_0_0/0.8)] ${
                  isPlaying ? "scale-100" : "scale-[0.86] opacity-90"
                }`}
              >
                <Artwork id={track.id} fallback={track.thumbnail} size="lg" alt={track.title} className="w-full h-full" />
              </div>
            </div>

            <div className="flex-shrink-0 w-full max-w-xl mx-auto">
              {/* Título */}
              <div className="flex items-center gap-4 mb-4">
                <div className="min-w-0 flex-1">
                  <p className="text-2xl md:text-3xl font-bold tracking-tight truncate">{cleanTitle(track.title)}</p>
                  <p className="text-lg text-text-secondary truncate">{track.artist}</p>
                </div>
                <button
                  key={api.isFavorite ? "fav" : "nofav"}
                  onClick={api.toggleFavorite}
                  className={`w-12 h-12 flex items-center justify-center rounded-full bg-surface hover:bg-hover cursor-pointer flex-shrink-0 ${api.isFavorite ? "animate-pop" : ""}`}
                  aria-label={api.isFavorite ? "Quitar de favoritos" : "Agregar a favoritos"}
                >
                  <HeartIcon filled={api.isFavorite} size={24} />
                </button>
              </div>

              <SeekBar played={api.played} duration={api.duration} onSeek={api.seek} timesBelow className="mb-4" />

              {/* Controles */}
              <div className="flex items-center justify-between mb-6">
                <RoundToggle active={api.shuffle} onClick={api.toggleShuffle} label="Aleatorio">
                  <ShuffleIcon size={20} />
                </RoundToggle>
                <button onClick={api.prev} className="w-16 h-16 flex items-center justify-center rounded-full hover:bg-hover active:scale-90 transition-transform cursor-pointer" aria-label="Anterior">
                  <PrevIcon size={34} />
                </button>
                <button
                  onClick={api.togglePlay}
                  className="w-20 h-20 rounded-full bg-white text-black flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                  aria-label={isPlaying ? "Pausar" : "Reproducir"}
                >
                  {isPlaying ? <PauseIcon size={36} /> : <PlayIcon size={36} className="ml-1" />}
                </button>
                <button onClick={api.next} disabled={!api.hasNext} className="w-16 h-16 flex items-center justify-center rounded-full hover:bg-hover active:scale-90 transition-transform disabled:opacity-30 cursor-pointer" aria-label="Siguiente">
                  <NextIcon size={34} />
                </button>
                <RoundToggle active={api.repeat !== "off"} onClick={api.cycleRepeat} label={repeatLabel(api.repeat)}>
                  <RepeatIcon size={20} one={api.repeat === "one"} />
                </RoundToggle>
              </div>

              {/* Volumen + cola */}
              <div className="flex items-center gap-3">
                <button onClick={api.toggleMute} className="text-text-secondary hover:text-foreground cursor-pointer" aria-label="Silenciar">
                  <VolumeIcon size={18} level={volume} />
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={volume}
                  onChange={(e) => api.setVolume(parseFloat(e.target.value))}
                  aria-label="Volumen"
                  className="k-range flex-1"
                  style={{ "--fill": `${volume * 100}%` } as React.CSSProperties}
                />
                <button
                  onClick={() => setShowQueue((s) => !s)}
                  className={`lg:hidden ml-2 w-10 h-10 flex items-center justify-center rounded-full cursor-pointer ${showQueue ? "bg-white text-black" : "text-text-secondary hover:text-foreground"}`}
                  aria-label="A continuación"
                  aria-pressed={showQueue}
                >
                  <QueueIcon size={18} />
                </button>
              </div>
            </div>
          </div>

          {/* Cola (escritorio) */}
          <QueueList api={api} className="hidden lg:flex min-h-0" />
        </div>
      </div>
    </div>
  );
}

function RoundToggle({ active, onClick, label, children }: { active: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={`w-11 h-11 flex items-center justify-center rounded-full transition-colors cursor-pointer ${
        active ? "bg-white/90 text-black" : "text-text-secondary hover:text-foreground hover:bg-hover"
      }`}
    >
      {children}
    </button>
  );
}

function QueueList({ api, className = "" }: { api: PlayerApi; className?: string }) {
  return (
    <div className={`flex-col rounded-3xl bg-black/25 backdrop-blur-xl border border-border overflow-hidden ${className}`}>
      <div className="px-5 pt-5 pb-3 flex items-baseline justify-between">
        <h3 className="text-lg font-bold">A continuación</h3>
        <span className="text-xs text-text-tertiary">{api.shuffle ? "Aleatorio" : "En orden"}</span>
      </div>
      {api.upNext.length === 0 ? (
        <p className="px-5 pb-6 text-sm text-text-secondary">
          No hay más canciones en la cola. Al terminar buscaremos música similar automáticamente.
        </p>
      ) : (
        <ol className="flex-1 overflow-y-auto px-2 pb-3">
          {api.upNext.slice(0, 60).map((t, i) => (
            <li key={t.id}>
              <button
                onClick={() => api.playFromQueue(t)}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-hover text-left cursor-pointer animate-fade-up"
                style={{ animationDelay: `${Math.min(i, 12) * 25}ms` }}
              >
                <Artwork id={t.id} fallback={t.thumbnail} className="w-11 h-11 rounded-md flex-shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium truncate">{cleanTitle(t.title)}</span>
                  <span className="block text-xs text-text-secondary truncate">{t.artist}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
