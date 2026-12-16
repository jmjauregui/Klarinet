"use client";

import { useState } from "react";
import { formatTime } from "../lib/track";

/**
 * Barra de progreso arrastrable. Mientras se arrastra muestra el valor local
 * y solo hace seek al soltar, para no saturar al reproductor de YouTube.
 */
export default function SeekBar({
  played,
  duration,
  onSeek,
  showTimes = true,
  timesBelow = false,
  className = "",
  barColor,
}: {
  played: number;
  duration: number;
  onSeek: (fraction: number) => void;
  showTimes?: boolean;
  timesBelow?: boolean;
  className?: string;
  barColor?: string;
}) {
  const [dragValue, setDragValue] = useState<number | null>(null);
  const value = dragValue ?? played;

  const commit = () => {
    if (dragValue !== null) {
      onSeek(dragValue);
      setDragValue(null);
    }
  };

  const input = (
    <input
      type="range"
      min={0}
      max={0.999999}
      step="any"
      value={value}
      aria-label="Progreso de la canción"
      onChange={(e) => setDragValue(parseFloat(e.target.value))}
      onPointerUp={commit}
      onTouchEnd={commit}
      onKeyUp={commit}
      onBlur={commit}
      className="k-range flex-1 cursor-pointer"
      style={{ "--fill": `${value * 100}%`, ...(barColor ? { "--bar": barColor } : {}) } as React.CSSProperties}
    />
  );

  if (!showTimes) return <div className={`flex items-center ${className}`}>{input}</div>;

  if (timesBelow) {
    return (
      <div className={className}>
        <div className="flex items-center">{input}</div>
        <div className="flex justify-between text-xs text-text-tertiary tabular-nums mt-0.5">
          <span>{formatTime(value * duration)}</span>
          <span>-{formatTime(Math.max(0, duration - value * duration))}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <span className="text-[11px] text-text-tertiary w-10 text-right tabular-nums">{formatTime(value * duration)}</span>
      {input}
      <span className="text-[11px] text-text-tertiary w-10 tabular-nums">{formatTime(duration)}</span>
    </div>
  );
}
