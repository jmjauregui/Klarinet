/**
 * Genera los iconos de la PWA a partir de app/lib/brand.ts.
 * Uso: npm run icons   (requiere Node ≥ 23 para ejecutar TypeScript directamente)
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import sharp from "sharp";
import { klarinetIconSvg } from "../app/lib/brand.ts";

const root = join(import.meta.dirname, "..");
const icons = join(root, "public", "icons");
mkdirSync(icons, { recursive: true });

const anySvg = klarinetIconSvg();
const maskableSvg = klarinetIconSvg({ maskable: true });
const fullBleedSvg = klarinetIconSvg({ rounded: false });

writeFileSync(join(icons, "icon.svg"), anySvg);
writeFileSync(join(icons, "icon-maskable.svg"), maskableSvg);

const png = (svg: string, size: number, file: string) =>
  sharp(Buffer.from(svg), { density: 300 }).resize(size, size).png({ compressionLevel: 9 }).toFile(file);

for (const size of [72, 96, 128, 144, 152, 192, 384, 512]) {
  await png(anySvg, size, join(icons, `icon-${size}x${size}.png`));
}
for (const size of [192, 512]) {
  await png(maskableSvg, size, join(icons, `icon-maskable-${size}x${size}.png`));
}
// iOS redondea las esquinas por su cuenta: fondo a sangre
await png(fullBleedSvg, 180, join(root, "public", "apple-touch-icon.png"));

// favicon.ico multi-tamaño (16/32/48) con ImageMagick
const tmp = [16, 32, 48].map((s) => join(icons, `.fav-${s}.png`));
await Promise.all(tmp.map((file, i) => png(anySvg, [16, 32, 48][i], file)));
execFileSync("magick", [...tmp, join(root, "app", "favicon.ico")]);
execFileSync("rm", tmp);

console.log("Iconos generados ✔");
