"use client";

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import ReactPlayer from "react-player/youtube";
import type { OnProgressProps } from "react-player/base";
import Artwork, { artworkUrl } from "./Artwork";
import SeekBar from "./SeekBar";
import NowPlaying from "./NowPlaying";
import CarMode, { type QuickStart } from "./CarMode";
import { cleanTitle, shuffled } from "../lib/track";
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
  ExpandIcon,
  MusicNoteIcon,
} from "./icons";

export interface Track {
  title: string;
  artist: string;
  thumbnail: string;
  duration: number;
  url: string;
  id: string;
}

export type RepeatMode = "off" | "all" | "one";

/** Estado + acciones del reproductor que comparten las distintas vistas. */
export interface PlayerApi {
  track: Track;
  isPlaying: boolean;
  isReady: boolean;
  played: number;
  duration: number;
  hasNext: boolean;
  hasPrev: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number;
  isMuted: boolean;
  isFavorite: boolean;
  upNext: Track[];
  togglePlay: () => void;
  next: () => void;
  prev: () => void;
  seek: (fraction: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  toggleFavorite: () => void;
  playFromQueue: (track: Track) => void;
}

interface PlayerProps {
  currentTrack: Track | null;
  queue: Track[];
  onTrackChange: (track: Track) => void;
  onTrackError: (track: Track) => void;
  onTrackReady: (track: Track) => void;
  /** Se llama cuando la pista actual es la última de la cola (para cargar más). */
  onReachEnd: (track: Track) => void;
  onPlayingChange?: (playing: boolean) => void;
  favoriteTracks: Track[];
  onToggleFavorite: (track: Track) => void;
  navVisible: boolean;
  carMode: boolean;
  onCarModeChange: (open: boolean) => void;
  carQuickStarts: QuickStart[];
}

function loadVolume(): number {
  try {
    const v = parseFloat(localStorage.getItem("klarinet-volume") ?? "");
    if (Number.isFinite(v) && v >= 0 && v <= 1) return v;
  } catch {
    // ignorar
  }
  return 0.8;
}

export default function Player({
  currentTrack,
  queue,
  onTrackChange,
  onTrackError,
  onTrackReady,
  onReachEnd,
  onPlayingChange,
  favoriteTracks,
  onToggleFavorite,
  navVisible,
  carMode,
  onCarModeChange,
  carQuickStarts,
}: PlayerProps) {
  const playerRef = useRef<ReactPlayer | null>(null);
  const pendingRemovalRef = useRef<Track | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const stallCheckRef = useRef<number>(-1);
  const reachedEndForRef = useRef<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [played, setPlayed] = useState(0);
  const [playedSeconds, setPlayedSeconds] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [showNowPlaying, setShowNowPlaying] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [shuffleIds, setShuffleIds] = useState<string[]>([]);
  const [repeat, setRepeat] = useState<RepeatMode>("off");
  const [lastTrackId, setLastTrackId] = useState<string | null>(null);

  useEffect(() => {
    setVolumeState(loadVolume());
    try {
      setShuffle(localStorage.getItem("klarinet-shuffle") === "1");
      const r = localStorage.getItem("klarinet-repeat");
      if (r === "all" || r === "one") setRepeat(r);
    } catch {
      // ignorar
    }
  }, []);

  // Reinicia el estado de reproducción al cambiar de canción (patrón de estado derivado)
  if (currentTrack && currentTrack.id !== lastTrackId) {
    setLastTrackId(currentTrack.id);
    setIsPlaying(true);
    setPlayed(0);
    setPlayedSeconds(0);
    setDuration(0);
    setIsReady(false);
  }

  // ---- Orden de reproducción (respeta aleatorio) ----
  const order = useMemo(() => {
    if (!shuffle) return queue;
    const byId = new Map(queue.map((t) => [t.id, t]));
    const seen = new Set<string>();
    const out: Track[] = [];
    for (const id of shuffleIds) {
      const t = byId.get(id);
      if (t && !seen.has(id)) {
        out.push(t);
        seen.add(id);
      }
    }
    for (const t of queue) if (!seen.has(t.id)) out.push(t);
    return out;
  }, [shuffle, shuffleIds, queue]);

  // Mantener el orden aleatorio al cambiar la cola: lista nueva → rebarajar; pistas nuevas → al final barajadas
  useEffect(() => {
    if (!shuffle) return;
    setShuffleIds((prev) => {
      const known = new Set(prev);
      const fresh = queue.filter((t) => !known.has(t.id)).map((t) => t.id);
      if (fresh.length === 0) return prev;
      if (currentTrack && !known.has(currentTrack.id)) {
        return [currentTrack.id, ...shuffled(queue.map((t) => t.id).filter((id) => id !== currentTrack.id))];
      }
      return [...prev, ...shuffled(fresh)];
    });
  }, [queue, shuffle, currentTrack]);

  const currentIndex = currentTrack ? order.findIndex((t) => t.id === currentTrack.id) : -1;
  const hasNext = currentIndex >= 0 && (currentIndex < order.length - 1 || (repeat === "all" && order.length > 1));
  const hasPrev = currentIndex > 0 || (repeat === "all" && order.length > 1);
  const upNext = currentIndex >= 0 ? order.slice(currentIndex + 1) : order;

  // Avisar cuando llegamos a la última pista para que se carguen similares (radio infinita)
  useEffect(() => {
    if (!currentTrack || currentIndex < 0) return;
    if (currentIndex === order.length - 1 && reachedEndForRef.current !== currentTrack.id) {
      reachedEndForRef.current = currentTrack.id;
      onReachEnd(currentTrack);
    }
  }, [currentTrack, currentIndex, order.length, onReachEnd]);

  const isFavorite = currentTrack ? favoriteTracks.some((t) => t.id === currentTrack.id) : false;

  // ---- Acciones ----
  const next = useCallback(() => {
    if (currentIndex < 0 || order.length === 0) return;
    if (currentIndex < order.length - 1) onTrackChange(order[currentIndex + 1]);
    else if (repeat === "all" && order.length > 1) onTrackChange(order[0]);
  }, [currentIndex, order, repeat, onTrackChange]);

  const prev = useCallback(() => {
    if (playedSeconds > 3 && playerRef.current) {
      playerRef.current.seekTo(0, "fraction");
      setPlayed(0);
      setPlayedSeconds(0);
      return;
    }
    if (currentIndex > 0) onTrackChange(order[currentIndex - 1]);
    else if (repeat === "all" && order.length > 1) onTrackChange(order[order.length - 1]);
    else playerRef.current?.seekTo(0, "fraction");
  }, [playedSeconds, currentIndex, order, repeat, onTrackChange]);

  const togglePlay = useCallback(() => {
    if (currentTrack) setIsPlaying((p) => !p);
  }, [currentTrack]);

  const seek = useCallback(
    (fraction: number) => {
      playerRef.current?.seekTo(fraction, "fraction");
      setPlayed(fraction);
      setPlayedSeconds(fraction * duration);
    },
    [duration]
  );

  const setVolume = useCallback((v: number) => {
    const clamped = Math.min(1, Math.max(0, v));
    setVolumeState(clamped);
    setIsMuted(false);
    try {
      localStorage.setItem("klarinet-volume", String(clamped));
    } catch {
      // ignorar
    }
  }, []);

  const toggleShuffle = useCallback(() => {
    setShuffle((on) => {
      const nextOn = !on;
      if (nextOn) {
        const ids = queue.map((t) => t.id).filter((id) => id !== currentTrack?.id);
        setShuffleIds(currentTrack ? [currentTrack.id, ...shuffled(ids)] : shuffled(ids));
      }
      try {
        localStorage.setItem("klarinet-shuffle", nextOn ? "1" : "0");
      } catch {
        // ignorar
      }
      return nextOn;
    });
  }, [queue, currentTrack]);

  const cycleRepeat = useCallback(() => {
    setRepeat((r) => {
      const nextMode: RepeatMode = r === "off" ? "all" : r === "all" ? "one" : "off";
      try {
        localStorage.setItem("klarinet-repeat", nextMode);
      } catch {
        // ignorar
      }
      return nextMode;
    });
  }, []);

  // ---- Eventos del reproductor ----
  const handleProgress = useCallback((state: OnProgressProps) => {
    setPlayed(state.played);
    setPlayedSeconds(state.playedSeconds);
  }, []);

  const handleReady = useCallback(() => {
    setIsReady(true);
    if (pendingRemovalRef.current) {
      onTrackError(pendingRemovalRef.current);
      pendingRemovalRef.current = null;
    }
    if (currentTrack) onTrackReady(currentTrack);
  }, [onTrackError, onTrackReady, currentTrack]);

  const handleEnded = useCallback(() => {
    if (repeat === "one") {
      playerRef.current?.seekTo(0, "fraction");
      const internal = playerRef.current?.getInternalPlayer() as { playVideo?: () => void } | null;
      internal?.playVideo?.();
      setIsPlaying(true);
      return;
    }
    if (hasNext) {
      next();
    } else {
      setIsPlaying(false);
      setPlayed(0);
      setPlayedSeconds(0);
    }
  }, [repeat, hasNext, next]);

  const handleError = useCallback(
    (e: unknown) => {
      console.warn("ReactPlayer error:", e);
      if (!currentTrack) return;
      if (currentIndex >= 0 && currentIndex < order.length - 1) {
        pendingRemovalRef.current = currentTrack;
        next();
      } else {
        onTrackError(currentTrack);
        setIsPlaying(false);
      }
    },
    [currentTrack, currentIndex, order.length, next, onTrackError]
  );

  // Watchdog: si "reproduce" pero el tiempo no avanza en 20s, forzar un seek para desatascar
  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      const t = playerRef.current?.getCurrentTime() ?? 0;
      if (t === stallCheckRef.current && playerRef.current) {
        playerRef.current.seekTo(t, "seconds");
      }
      stallCheckRef.current = t;
    }, 20000);
    return () => clearInterval(interval);
  }, [isPlaying]);

  // Wake Lock: pantalla encendida mientras suena o en modo auto
  const keepAwake = isPlaying || carMode;
  useEffect(() => {
    if (!("wakeLock" in navigator)) return;
    let cancelled = false;
    const acquire = async () => {
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (cancelled) lock.release();
        else wakeLockRef.current = lock;
      } catch {
        // permisos denegados o no soportado
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible" && keepAwake) acquire();
    };
    if (keepAwake) acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      wakeLockRef.current?.release().catch(() => {});
      wakeLockRef.current = null;
    };
  }, [keepAwake]);

  // ---- Media Session: pantalla de bloqueo, auriculares y botones del volante vía Bluetooth ----
  useEffect(() => {
    if (!("mediaSession" in navigator) || !currentTrack) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: cleanTitle(currentTrack.title),
      artist: currentTrack.artist,
      album: "Klarinet",
      artwork: [
        { src: artworkUrl(currentTrack.id, "sm"), sizes: "320x180", type: "image/jpeg" },
        { src: currentTrack.thumbnail, sizes: "480x360", type: "image/jpeg" },
        { src: artworkUrl(currentTrack.id, "lg"), sizes: "1280x720", type: "image/jpeg" },
      ],
    });
  }, [currentTrack]);

  useEffect(() => {
    onPlayingChange?.(isPlaying && !!currentTrack);
  }, [isPlaying, currentTrack, onPlayingChange]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.playbackState = currentTrack ? (isPlaying ? "playing" : "paused") : "none";
  }, [isPlaying, currentTrack]);

  const mediaActionsRef = useRef({ next, prev, seek, duration, playedSeconds });
  useEffect(() => {
    mediaActionsRef.current = { next, prev, seek, duration, playedSeconds };
  });

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ["play", () => setIsPlaying(true)],
      ["pause", () => setIsPlaying(false)],
      ["nexttrack", () => mediaActionsRef.current.next()],
      ["previoustrack", () => mediaActionsRef.current.prev()],
      [
        "seekto",
        (d) => {
          const { duration: dur, seek: doSeek } = mediaActionsRef.current;
          if (d.seekTime != null && dur > 0) doSeek(d.seekTime / dur);
        },
      ],
      [
        "seekforward",
        (d) => {
          const { duration: dur, seek: doSeek, playedSeconds: pos } = mediaActionsRef.current;
          if (dur > 0) doSeek(Math.min(0.999, (pos + (d.seekOffset ?? 10)) / dur));
        },
      ],
      [
        "seekbackward",
        (d) => {
          const { duration: dur, seek: doSeek, playedSeconds: pos } = mediaActionsRef.current;
          if (dur > 0) doSeek(Math.max(0, (pos - (d.seekOffset ?? 10)) / dur));
        },
      ],
    ];
    for (const [action, handler] of handlers) {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // acción no soportada por el navegador
      }
    }
    return () => {
      for (const [action] of handlers) {
        try {
          ms.setActionHandler(action, null);
        } catch {
          // ignorar
        }
      }
    };
  }, []);

  useEffect(() => {
    if (!("mediaSession" in navigator) || !duration) return;
    try {
      navigator.mediaSession.setPositionState({
        duration,
        position: Math.min(playedSeconds, duration),
        playbackRate: 1,
      });
    } catch {
      // ignorar
    }
  }, [playedSeconds, duration]);

  // Atajos de teclado (escritorio): espacio, flechas
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, [contenteditable]") || !currentTrack) return;
      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.code === "ArrowRight" && e.shiftKey) next();
      else if (e.code === "ArrowLeft" && e.shiftKey) prev();
      else if (e.code === "Escape") setShowNowPlaying(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [currentTrack, togglePlay, next, prev]);

  const totalDuration = duration || currentTrack?.duration || 0;

  const api: PlayerApi | null = currentTrack
    ? {
        track: currentTrack,
        isPlaying,
        isReady,
        played,
        duration: totalDuration,
        hasNext,
        hasPrev,
        shuffle,
        repeat,
        volume,
        isMuted,
        isFavorite,
        upNext,
        togglePlay,
        next,
        prev,
        seek,
        toggleShuffle,
        cycleRepeat,
        setVolume,
        toggleMute: () => setIsMuted((m) => !m),
        toggleFavorite: () => onToggleFavorite(currentTrack),
        playFromQueue: (t) => onTrackChange(t),
      }
    : null;

  const effectiveVolume = isMuted ? 0 : volume;

  return (
    <>
      {/* ReactPlayer oculto: reproduce el audio de YouTube */}
      {currentTrack && (
        <div className="absolute top-0 left-0 w-0 h-0 overflow-hidden pointer-events-none">
          <ReactPlayer
            ref={playerRef}
            url={currentTrack.url}
            playing={isPlaying}
            volume={effectiveVolume}
            onProgress={handleProgress}
            onDuration={setDuration}
            onReady={handleReady}
            onEnded={handleEnded}
            onError={handleError}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            width="0"
            height="0"
            config={{ playerVars: { autoplay: 1, controls: 0, modestbranding: 1, rel: 0, playsinline: 1 } }}
          />
        </div>
      )}

      {/* ===== Barra de escritorio (≥768px) ===== */}
      <footer className="hidden md:grid fixed bottom-0 left-0 right-0 h-[var(--player-height)] grid-cols-[minmax(200px,1fr)_minmax(360px,600px)_minmax(200px,1fr)] items-center gap-4 px-4 z-20 border-t border-border bg-player/80 backdrop-blur-2xl">
        {/* Halo de la carátula detrás de la barra */}
        {currentTrack && (
          <div className="absolute inset-0 -z-10 overflow-hidden opacity-25 pointer-events-none">
            <img src={artworkUrl(currentTrack.id, "sm")} alt="" className="w-full h-full object-cover blur-3xl scale-150 saturate-150" />
          </div>
        )}

        {/* Info */}
        <div className="flex items-center gap-3 min-w-0">
          {currentTrack ? (
            <>
              <button
                onClick={() => setShowNowPlaying(true)}
                className="group relative w-14 h-14 rounded-lg overflow-hidden flex-shrink-0 shadow-md cursor-pointer"
                title="Abrir reproductor"
              >
                <Artwork id={currentTrack.id} fallback={currentTrack.thumbnail} className="w-full h-full" />
                <span className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white">
                  <ExpandIcon size={18} />
                </span>
                {!isReady && <LoadingOverlay />}
              </button>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{cleanTitle(currentTrack.title)}</p>
                <p className="text-xs text-text-secondary truncate">{currentTrack.artist}</p>
              </div>
              <button
                key={isFavorite ? "fav" : "nofav"}
                onClick={() => onToggleFavorite(currentTrack)}
                className={`ml-1 flex-shrink-0 cursor-pointer transition-colors ${isFavorite ? "animate-pop" : "text-text-tertiary hover:text-foreground"}`}
                title={isFavorite ? "Quitar de favoritos" : "Agregar a favoritos"}
              >
                <HeartIcon filled={isFavorite} size={18} />
              </button>
            </>
          ) : (
            <>
              <div className="w-14 h-14 rounded-lg bg-surface flex items-center justify-center flex-shrink-0 text-text-tertiary">
                <MusicNoteIcon />
              </div>
              <p className="text-sm text-text-tertiary">Elige una canción para empezar</p>
            </>
          )}
        </div>

        {/* Controles */}
        <div className="flex flex-col items-center gap-1 min-w-0">
          <div className="flex items-center gap-5">
            <ToggleButton active={shuffle} onClick={toggleShuffle} title="Aleatorio" disabled={!currentTrack}>
              <ShuffleIcon size={16} />
            </ToggleButton>
            <button onClick={prev} disabled={!currentTrack} className="text-foreground/80 hover:text-foreground disabled:opacity-30 transition-colors cursor-pointer" title="Anterior">
              <PrevIcon size={20} />
            </button>
            <button
              onClick={togglePlay}
              disabled={!currentTrack}
              className="w-10 h-10 rounded-full bg-foreground text-background flex items-center justify-center transition-transform hover:scale-105 active:scale-95 disabled:opacity-30 disabled:hover:scale-100 cursor-pointer"
              title={isPlaying ? "Pausar (espacio)" : "Reproducir (espacio)"}
            >
              {isPlaying ? <PauseIcon size={18} /> : <PlayIcon size={18} className="ml-0.5" />}
            </button>
            <button onClick={next} disabled={!hasNext} className="text-foreground/80 hover:text-foreground disabled:opacity-30 transition-colors cursor-pointer" title="Siguiente">
              <NextIcon size={20} />
            </button>
            <ToggleButton active={repeat !== "off"} onClick={cycleRepeat} title={repeatLabel(repeat)} disabled={!currentTrack}>
              <RepeatIcon size={16} one={repeat === "one"} />
            </ToggleButton>
          </div>
          <SeekBar played={played} duration={totalDuration} onSeek={seek} className="w-full" />
        </div>

        {/* Derecha */}
        <div className="flex items-center gap-3 justify-end">
          <button
            onClick={() => setShowNowPlaying(true)}
            disabled={!currentTrack}
            className="text-text-secondary hover:text-foreground disabled:opacity-30 transition-colors cursor-pointer"
            title="A continuación"
          >
            <QueueIcon size={18} />
          </button>
          <button onClick={() => setIsMuted((m) => !m)} className="text-text-secondary hover:text-foreground transition-colors cursor-pointer" title={isMuted ? "Activar sonido" : "Silenciar"}>
            <VolumeIcon size={18} level={effectiveVolume} />
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={effectiveVolume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            onWheel={(e) => setVolume(effectiveVolume + (e.deltaY < 0 ? 0.05 : -0.05))}
            aria-label="Volumen"
            className="k-range !w-24"
            style={{ "--fill": `${effectiveVolume * 100}%` } as React.CSSProperties}
          />
          <button
            onClick={() => setShowNowPlaying(true)}
            disabled={!currentTrack}
            className="text-text-secondary hover:text-foreground disabled:opacity-30 transition-colors cursor-pointer"
            title="Pantalla completa"
          >
            <ExpandIcon size={17} />
          </button>
        </div>
      </footer>

      {/* ===== Mini-player móvil (<768px) ===== */}
      {currentTrack && (
        <div
          className="md:hidden fixed left-2 right-2 z-20 transition-[bottom] duration-300"
          style={{ bottom: navVisible ? "calc(var(--bottom-nav-height) + env(safe-area-inset-bottom, 0px) + 6px)" : "calc(env(safe-area-inset-bottom, 0px) + 8px)" }}
        >
          <div className="relative overflow-hidden rounded-2xl border border-border shadow-[0_12px_32px_-8px_rgb(0_0_0/0.45)] bg-player/85 backdrop-blur-2xl">
            <div className="absolute inset-0 -z-10 opacity-40 pointer-events-none">
              <img src={artworkUrl(currentTrack.id, "sm")} alt="" className="w-full h-full object-cover blur-2xl scale-150 saturate-150" />
            </div>
            <div className="flex items-center h-[var(--player-height)] pl-2 pr-1 gap-3">
              <button className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer" onClick={() => setShowNowPlaying(true)}>
                <span className="relative w-11 h-11 rounded-lg overflow-hidden flex-shrink-0 shadow">
                  <Artwork id={currentTrack.id} fallback={currentTrack.thumbnail} className="w-full h-full" />
                  {!isReady && <LoadingOverlay />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold truncate leading-tight">{cleanTitle(currentTrack.title)}</span>
                  <span className="block text-xs text-text-secondary truncate leading-tight mt-0.5">{currentTrack.artist}</span>
                </span>
              </button>
              <button
                key={isFavorite ? "fav" : "nofav"}
                onClick={() => onToggleFavorite(currentTrack)}
                className={`w-10 h-10 flex items-center justify-center cursor-pointer ${isFavorite ? "animate-pop" : "text-foreground/80"}`}
                aria-label="Favorito"
              >
                <HeartIcon filled={isFavorite} size={20} />
              </button>
              <button onClick={togglePlay} className="w-11 h-11 flex items-center justify-center cursor-pointer text-foreground active:scale-90 transition-transform" aria-label={isPlaying ? "Pausar" : "Reproducir"}>
                {isPlaying ? <PauseIcon size={24} /> : <PlayIcon size={24} />}
              </button>
              <button onClick={next} disabled={!hasNext} className="w-10 h-10 flex items-center justify-center cursor-pointer text-foreground disabled:opacity-30 active:scale-90 transition-transform" aria-label="Siguiente">
                <NextIcon size={22} />
              </button>
            </div>
            {/* Progreso */}
            <div className="absolute left-3 right-3 bottom-0 h-[3px] rounded-full bg-foreground/10 overflow-hidden">
              <div className="h-full bg-accent rounded-full" style={{ width: `${played * 100}%` }} />
            </div>
          </div>
        </div>
      )}

      {/* ===== Reproduciendo ahora (pantalla completa) ===== */}
      {/* Las acciones de `api` solo leen refs dentro de manejadores de eventos, no al renderizar. */}
      {/* eslint-disable-next-line react-hooks/refs */}
      {showNowPlaying && api && (
        <NowPlaying
          api={api}
          onClose={() => setShowNowPlaying(false)}
          onOpenCarMode={() => {
            setShowNowPlaying(false);
            onCarModeChange(true);
          }}
        />
      )}

      {/* ===== Modo auto ===== */}
      {carMode && <CarMode api={api} quickStarts={carQuickStarts} onClose={() => onCarModeChange(false)} />}
    </>
  );
}

export function repeatLabel(mode: RepeatMode) {
  return mode === "off" ? "Repetir: no" : mode === "all" ? "Repetir: todo" : "Repetir: una";
}

function ToggleButton({
  active,
  onClick,
  title,
  disabled,
  children,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-pressed={active}
      className={`relative transition-colors cursor-pointer disabled:opacity-30 ${active ? "text-accent" : "text-text-secondary hover:text-foreground"}`}
    >
      {children}
      {active && <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-accent" />}
    </button>
  );
}

function LoadingOverlay() {
  return (
    <span className="absolute inset-0 bg-black/55 flex items-center justify-center">
      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
    </span>
  );
}
