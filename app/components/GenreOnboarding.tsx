"use client";

import { useState } from "react";
import { Logo } from "./icons";

const GENRES = [
  { id: "pop", label: "Pop", emoji: "🎤", color: "#e11d48" },
  { id: "rock", label: "Rock", emoji: "🎸", color: "#7c3aed" },
  { id: "hip-hop", label: "Hip Hop", emoji: "🎧", color: "#d97706" },
  { id: "electronica", label: "Electrónica", emoji: "🎛️", color: "#0891b2" },
  { id: "jazz", label: "Jazz", emoji: "🎷", color: "#059669" },
  { id: "clasica", label: "Clásica", emoji: "🎻", color: "#4338ca" },
  { id: "rnb", label: "R&B", emoji: "🎵", color: "#be185d" },
  { id: "latina", label: "Latina", emoji: "💃", color: "#ea580c" },
  { id: "reggaeton", label: "Reggaeton", emoji: "🔥", color: "#dc2626" },
  { id: "indie", label: "Indie", emoji: "🌿", color: "#16a34a" },
  { id: "metal", label: "Metal", emoji: "🤘", color: "#374151" },
  { id: "kpop", label: "K-Pop", emoji: "💜", color: "#a855f7" },
  { id: "country", label: "Country", emoji: "🤠", color: "#b45309" },
  { id: "blues", label: "Blues", emoji: "🎺", color: "#1d4ed8" },
  { id: "soul", label: "Soul", emoji: "✨", color: "#9333ea" },
  { id: "punk", label: "Punk", emoji: "⚡", color: "#65a30d" },
];

interface GenreOnboardingProps {
  onComplete: (genres: string[]) => void;
}

export default function GenreOnboarding({ onComplete }: GenreOnboardingProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleContinue = () => {
    if (selected.size < 1) return;
    const genres = [...selected];
    localStorage.setItem("klarinet-preferences", JSON.stringify(genres));
    onComplete(genres);
  };

  return (
    <div className="relative min-h-screen min-h-dvh overflow-y-auto overflow-x-hidden bg-background px-4 py-12 flex" style={{ height: "100dvh" }}>
      {/* Orbes de color animados */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
        <div className="onboard-orb" style={{ "--orb": "var(--klarinet-accent)", top: "-10%", left: "-15%" } as React.CSSProperties} />
        <div className="onboard-orb" style={{ "--orb": "#7c3aed", bottom: "-15%", right: "-10%", animationDelay: "-6s" } as React.CSSProperties} />
        <div className="onboard-orb" style={{ "--orb": "#0891b2", top: "40%", left: "55%", animationDelay: "-12s", width: "30vmax", height: "30vmax" } as React.CSSProperties} />
      </div>

      <div className="relative w-full max-w-2xl text-center m-auto">
        <div className="animate-fade-up">
          <Logo size={72} className="mb-6" />
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-3">
            Bienvenido a <span className="text-gradient">Klarinet</span>
          </h1>
          <p className="text-text-secondary text-base md:text-lg mb-10 max-w-md mx-auto">
            Elige lo que te mueve y armamos tu inicio con música para ti.
          </p>
        </div>

        {/* Géneros */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-10">
          {GENRES.map((genre, i) => {
            const isSelected = selected.has(genre.id);
            return (
              <button
                key={genre.id}
                onClick={() => toggle(genre.id)}
                aria-pressed={isSelected}
                className={`animate-fade-up relative h-20 rounded-2xl px-4 flex items-center gap-3 text-left font-semibold cursor-pointer transition-all duration-300 overflow-hidden border ${
                  isSelected ? "text-white scale-[1.03] border-transparent shadow-xl" : "bg-surface/70 backdrop-blur border-border hover:bg-hover text-foreground"
                }`}
                style={{
                  animationDelay: `${120 + i * 30}ms`,
                  ...(isSelected
                    ? { background: `linear-gradient(135deg, ${genre.color}, color-mix(in srgb, ${genre.color} 55%, #000))`, boxShadow: `0 12px 30px -10px ${genre.color}` }
                    : {}),
                }}
              >
                <span className="text-2xl">{genre.emoji}</span>
                <span className="text-sm md:text-base leading-tight">{genre.label}</span>
                {isSelected && (
                  <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-white/90 text-black flex items-center justify-center animate-pop">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                    </svg>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          onClick={handleContinue}
          disabled={selected.size < 1}
          className={`w-full max-w-sm mx-auto py-4 px-8 rounded-full font-bold text-base transition-all cursor-pointer ${
            selected.size >= 1
              ? "bg-accent text-white hover:bg-accent-hover glow-accent hover:scale-[1.02] active:scale-[0.98]"
              : "bg-surface text-text-tertiary cursor-not-allowed"
          }`}
        >
          {selected.size === 0
            ? "Selecciona al menos 1 género"
            : `Empezar a escuchar · ${selected.size} género${selected.size > 1 ? "s" : ""}`}
        </button>
      </div>
    </div>
  );
}

export { GENRES };
