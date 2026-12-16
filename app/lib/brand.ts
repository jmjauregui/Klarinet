/**
 * Marca de Klarinet: un clarinete con ondas de sonido saliendo hacia la derecha
 * (que de paso dibujan una "K"). Todo se genera como SVG a partir del color de
 * acento, así el icono, el favicon y el splash se tiñen con el color de cada usuario.
 *
 * Sin dependencias: lo usan tanto la app como scripts/generate-icons.ts.
 */

export const DEFAULT_ACCENT = "#fc3c44";

function clampHex(hex: string): string {
  return /^#[0-9a-f]{6}$/i.test(hex) ? hex : DEFAULT_ACCENT;
}

function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(clampHex(hex).slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return [h, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const to = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`;
}

/** Segundo color del degradado: el acento girado hacia el violeta y más profundo. */
export function secondaryFrom(accent: string): string {
  const [h, s, l] = hexToHsl(accent);
  const target = 275;
  let delta = ((target - h + 540) % 360) - 180; // camino más corto hacia el violeta
  delta *= 0.6;
  if (Math.abs(delta) < 35) delta = delta < 0 ? -35 : 35;
  return hslToHex(h + delta, Math.min(1, s * 0.9 + 0.1), Math.max(0.3, l * 0.7));
}

const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

/** Trazos del glifo en un lienzo de 512×512 (centrado ópticamente). */
function glyphShapes(fill: string) {
  // Cuerpo + boquilla + campana en un solo trazo; los orificios se recortan con evenodd
  // Cuerpo con orificios (evenodd); boquilla y campana van aparte para no recortarse
  const body =
    "M197 126 h46 a6 6 0 0 1 6 6 v222 h-58 v-222 a6 6 0 0 1 6 -6z" +
    [168, 206, 244, 282].map((y) => circle(220, y, 9)).join("");
  const mouth = "M207 130 L212 92 Q220 80 228 92 L233 130 Z";
  const bell = "M191 348 h58 Q252 382 290 420 Q220 444 150 420 Q188 382 191 348z";
  const rings = `<rect x="186" y="148" width="68" height="9" rx="4.5" fill="${fill}"/><rect x="186" y="318" width="68" height="9" rx="4.5" fill="${fill}"/>`;
  const wave = (r: number, opacity: number) => {
    const a = (40 * Math.PI) / 180;
    const cx = 258;
    const cy = 230;
    const x = (cx + r * Math.cos(a)).toFixed(1);
    const y1 = (cy - r * Math.sin(a)).toFixed(1);
    const y2 = (cy + r * Math.sin(a)).toFixed(1);
    return `<path d="M${x} ${y1}A${r} ${r} 0 0 1 ${x} ${y2}" fill="none" stroke="${fill}" stroke-width="24" stroke-linecap="round" opacity="${opacity}"/>`;
  };
  return (
    `<g transform="translate(-12 0)">` +
    `<path d="${mouth}" fill="${fill}"/><path d="${bell}" fill="${fill}"/>` +
    `<path d="${body}" fill="${fill}" fill-rule="evenodd"/>` +
    rings +
    wave(64, 1) +
    wave(114, 0.78) +
    wave(164, 0.5) +
    `</g>`
  );
}

/** Solo el glifo blanco, fondo transparente (para poner sobre un degradado CSS). */
export function klarinetGlyphSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="40 40 432 432">${glyphShapes("#fff")}</svg>`;
}

/**
 * Icono completo.
 * - maskable: fondo a sangre y glifo dentro de la zona segura (Android lo recorta).
 * - rounded: esquinas redondeadas (favicon / icono "any").
 */
export function klarinetIconSvg({
  accent = DEFAULT_ACCENT,
  maskable = false,
  rounded = !maskable,
}: { accent?: string; maskable?: boolean; rounded?: boolean } = {}): string {
  const a = clampHex(accent);
  const b = secondaryFrom(a);
  const scale = maskable ? 0.74 : 0.98;
  const offset = (512 - 512 * scale) / 2;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">` +
    `<defs>` +
    `<linearGradient id="kbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>` +
    `<radialGradient id="kgl" cx="0.25" cy="0.15" r="0.8"><stop offset="0" stop-color="#fff" stop-opacity="0.35"/><stop offset="0.6" stop-color="#fff" stop-opacity="0"/></radialGradient>` +
    `<filter id="ksh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="10" stdDeviation="14" flood-color="#000" flood-opacity="0.28"/></filter>` +
    `</defs>` +
    `<rect width="512" height="512" rx="${rounded ? 114 : 0}" fill="url(#kbg)"/>` +
    `<rect width="512" height="512" rx="${rounded ? 114 : 0}" fill="url(#kgl)"/>` +
    `<g filter="url(#ksh)" transform="translate(${offset} ${offset}) scale(${scale})">${glyphShapes("#fff")}</g>` +
    `</svg>`
  );
}

export function svgDataUrl(svg: string): string {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
