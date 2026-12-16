"use client";

import { useEffect, useRef, useState } from "react";
import type { PlayerApi } from "./Player";
import Artwork from "./Artwork";
import { AmbientBackground } from "./NowPlaying";
import { cleanTitle, formatTime } from "../lib/track";
import { PlayIcon, PauseIcon, NextIcon, PrevIcon, HeartIcon, ShuffleIcon, CloseIcon, CarIcon } from "./icons";

export interface QuickStart {
  id: string;
  label: string;
  sublabel?: string;
  emoji: string;
  onStart: () => void | Promise<void>;
}

type Flash = { key: number; kind: "next" | "prev" | "play" | "pause" | "fav" };

function haptic() {
  try {
    navigator.vibrate?.(18);
  } catch {
    // ignorar
  }
}

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 10_000);
    return () => clearInterval(id);
  }, []);
  return now.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
}

/**
 * Modo auto: interfaz de alto contraste con botones enormes para usar el
 * teléfono en el soporte del auto. Desliza a la izquierda/derecha para cambiar
 * de canción; la pantalla se mantiene encendida mientras está abierto.
 */
export default function CarMode({
  api,
  quickStarts,
  onClose,
}: {
  api: PlayerApi | null;
  quickStarts: QuickStart[];
  onClose: () => void;
}) {
  const clock = useClock();
  const [flash, setFlash] = useState<Flash | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const touchRef = useRef<{ x: number; y: number; t: number } | null>(null);

  // Pantalla completa (si el navegador lo permite)
  useEffect(() => {
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      el.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
    }
    return () => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);

  const trigger = (kind: Flash["kind"], fn: () => void) => {
    haptic();
    fn();
    setFlash({ kind, key: Date.now() });
  };

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchRef.current = { x: t.clientX, y: t.clientY, t: Date.now() };
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchRef.current;
    touchRef.current = null;
    if (!start || !api) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - start.t < 700) {
      if (dx < 0 && api.hasNext) trigger("next", api.next);
      else if (dx > 0) trigger("prev", api.prev);
    }
  };

  const shownBusy = api ? null : busyId;

  return (
    <div className="force-dark fixed inset-0 z-[60] bg-black text-white select-none flex flex-col animate-fade-in" role="dialog" aria-label="Modo auto">
      {api && <AmbientBackground id={api.track.id} className="opacity-45" />}

      {/* Barra superior */}
      <header
        className="relative z-10 flex items-center justify-between px-4 sm:px-6 flex-shrink-0"
        style={{ paddingTop: "max(env(safe-area-inset-top), 10px)" }}
      >
        <button
          onClick={onClose}
          className="h-14 pl-3 pr-5 flex items-center gap-2 rounded-2xl bg-white/10 active:bg-white/25 text-lg font-semibold cursor-pointer"
        >
          <CloseIcon size={24} />
          Salir
        </button>
        <div className="flex items-center gap-2 text-white/70">
          <CarIcon size={22} />
          <span className="text-3xl font-bold tabular-nums text-white">{clock}</span>
        </div>
      </header>

      {api ? (
        <main
          className="relative z-10 flex-1 min-h-0 flex flex-col landscape:flex-row landscape:items-center gap-4 sm:gap-6 px-4 sm:px-6 pt-4"
          style={{ paddingBottom: "max(env(safe-area-inset-bottom), 16px)" }}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {/* Carátula + info */}
          <section className="flex-1 min-h-0 flex flex-col items-center justify-center gap-4 landscape:flex-row landscape:justify-start landscape:gap-6 landscape:min-w-0">
            <div
              className={`aspect-square h-full max-h-[34vh] landscape:max-h-[58vh] rounded-3xl overflow-hidden shadow-[0_24px_60px_-12px_rgb(0_0_0/0.9)] transition-transform duration-500 ${
                api.isPlaying ? "scale-100" : "scale-90"
              }`}
            >
              <Artwork id={api.track.id} fallback={api.track.thumbnail} size="lg" className="w-full h-full" />
            </div>
            <div className="w-full min-w-0 text-center landscape:text-left">
              <p className="text-3xl sm:text-4xl font-extrabold leading-tight line-clamp-2 tracking-tight">{cleanTitle(api.track.title)}</p>
              <p className="text-xl sm:text-2xl text-white/70 truncate mt-1">{api.track.artist}</p>
              {/* Progreso (solo lectura para evitar toques accidentales) */}
              <div className="mt-4 h-2 rounded-full bg-white/15 overflow-hidden">
                <div className="h-full rounded-full bg-accent transition-[width] duration-1000 ease-linear" style={{ width: `${api.played * 100}%` }} />
              </div>
              <div className="flex justify-between text-base text-white/60 tabular-nums mt-1.5">
                <span>{formatTime(api.played * api.duration)}</span>
                <span>{formatTime(api.duration)}</span>
              </div>
            </div>
          </section>

          {/* Controles gigantes */}
          <section className="flex-shrink-0 flex flex-col gap-3 landscape:w-[46%] landscape:max-w-[520px]">
            <div className="grid grid-cols-3 gap-3 h-[22vh] min-h-[104px] max-h-[180px] landscape:h-[36vh]">
              <BigButton label="Anterior" onClick={() => trigger("prev", api.prev)}>
                <PrevIcon size={52} />
              </BigButton>
              <BigButton
                label={api.isPlaying ? "Pausar" : "Reproducir"}
                primary
                onClick={() => trigger(api.isPlaying ? "pause" : "play", api.togglePlay)}
              >
                {api.isPlaying ? <PauseIcon size={60} /> : <PlayIcon size={60} className="ml-1.5" />}
              </BigButton>
              <BigButton label="Siguiente" onClick={() => trigger("next", api.next)} disabled={!api.hasNext}>
                <NextIcon size={52} />
              </BigButton>
            </div>
            <div className="grid grid-cols-2 gap-3 h-16">
              <button
                onClick={() => trigger("fav", api.toggleFavorite)}
                className={`rounded-2xl flex items-center justify-center gap-3 text-lg font-semibold cursor-pointer transition-colors active:scale-[0.97] ${
                  api.isFavorite ? "bg-accent/25 text-white" : "bg-white/10 active:bg-white/25"
                }`}
              >
                <HeartIcon filled={api.isFavorite} size={26} />
                {api.isFavorite ? "Guardada" : "Me gusta"}
              </button>
              <button
                onClick={() => {
                  haptic();
                  api.toggleShuffle();
                }}
                aria-pressed={api.shuffle}
                className={`rounded-2xl flex items-center justify-center gap-3 text-lg font-semibold cursor-pointer transition-colors active:scale-[0.97] ${
                  api.shuffle ? "bg-white text-black" : "bg-white/10 active:bg-white/25"
                }`}
              >
                <ShuffleIcon size={24} />
                Aleatorio
              </button>
            </div>
            <p className="text-center text-sm text-white/45">Desliza ← → sobre la pantalla para cambiar de canción</p>
          </section>

          {flash && <FlashFeedback key={flash.key} kind={flash.kind} />}
        </main>
      ) : (
        <main className="relative z-10 flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pt-6 pb-8">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-2">¿Qué escuchamos?</h2>
          <p className="text-lg text-white/60 mb-6">Toca una opción y arrancamos. La música sigue sola.</p>
          {quickStarts.length === 0 ? (
            <p className="text-xl text-white/70">Busca algo o marca canciones como favoritas para tener accesos rápidos aquí.</p>
          ) : (
            <div className="grid grid-cols-2 landscape:grid-cols-3 lg:grid-cols-4 gap-3">
              {quickStarts.map((q, i) => (
                <button
                  key={q.id}
                  disabled={shownBusy !== null}
                  onClick={async () => {
                    haptic();
                    setBusyId(q.id);
                    try {
                      await q.onStart();
                    } finally {
                      setTimeout(() => setBusyId(null), 4000);
                    }
                  }}
                  className="relative min-h-[120px] rounded-3xl p-5 text-left bg-white/10 active:bg-white/25 active:scale-[0.97] transition-all cursor-pointer disabled:opacity-50 animate-fade-up overflow-hidden"
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <span className="text-4xl block mb-3">{q.emoji}</span>
                  <span className="block text-xl font-bold leading-tight">{q.label}</span>
                  {q.sublabel && <span className="block text-sm text-white/60 mt-0.5">{q.sublabel}</span>}
                  {shownBusy === q.id && (
                    <span className="absolute top-4 right-4 w-6 h-6 border-[3px] border-white/30 border-t-white rounded-full animate-spin" />
                  )}
                </button>
              ))}
            </div>
          )}
        </main>
      )}
    </div>
  );
}

function BigButton({
  children,
  onClick,
  label,
  primary,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
  primary?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`h-full rounded-3xl flex items-center justify-center cursor-pointer transition-all active:scale-[0.94] disabled:opacity-30 ${
        primary ? "bg-accent text-white glow-accent active:brightness-110" : "bg-white/10 active:bg-white/25"
      }`}
    >
      {children}
    </button>
  );
}

function FlashFeedback({ kind }: { kind: Flash["kind"] }) {
  const icon =
    kind === "next" ? <NextIcon size={64} /> :
    kind === "prev" ? <PrevIcon size={64} /> :
    kind === "play" ? <PlayIcon size={64} /> :
    kind === "pause" ? <PauseIcon size={64} /> :
    <HeartIcon size={64} filled />;
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <div className="car-flash w-36 h-36 rounded-full bg-black/60 backdrop-blur-md flex items-center justify-center text-white">{icon}</div>
    </div>
  );
}
