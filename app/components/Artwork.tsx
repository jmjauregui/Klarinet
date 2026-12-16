"use client";

import { useState } from "react";

/**
 * Carátula cuadrada a partir de un video de YouTube.
 * Las miniaturas "hqdefault" traen franjas negras (4:3 con video 16:9), así que
 * pedimos versiones 16:9 (mqdefault / hq720) y recortamos al centro.
 * Si la versión grande no existe (YouTube devuelve un placeholder de 120px),
 * se usa la miniatura original ampliada para ocultar las franjas.
 */
export default function Artwork({
  id,
  fallback,
  size = "sm",
  alt = "",
  className = "",
  imgClassName = "",
}: {
  id: string;
  fallback: string;
  size?: "sm" | "lg";
  alt?: string;
  className?: string;
  imgClassName?: string;
}) {
  const primary = `https://i.ytimg.com/vi/${id}/${size === "lg" ? "hq720" : "mqdefault"}.jpg`;
  const [failedFor, setFailedFor] = useState<string | null>(null);
  const failed = failedFor === primary;

  return (
    <span className={`block overflow-hidden bg-surface ${className}`}>
      <img
        src={failed ? fallback : primary}
        alt={alt}
        loading="lazy"
        draggable={false}
        onError={() => setFailedFor(primary)}
        onLoad={(e) => {
          if (!failed && e.currentTarget.naturalWidth <= 120) setFailedFor(primary);
        }}
        className={`w-full h-full object-cover ${failed ? "scale-[1.34]" : ""} ${imgClassName}`}
      />
    </span>
  );
}

/** URL de la mejor carátula disponible (para fondos y Media Session). */
export function artworkUrl(id: string, size: "sm" | "lg" = "lg") {
  return `https://i.ytimg.com/vi/${id}/${size === "lg" ? "hq720" : "mqdefault"}.jpg`;
}
