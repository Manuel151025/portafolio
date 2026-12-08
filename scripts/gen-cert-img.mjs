/**
 * gen-cert-img.mjs — Prepara la imagen de un certificado para la sección
 * Formación: recorta los márgenes blancos y escribe dos WebP en
 * public/img/certificados/:
 *   <slug>.webp       720 px de ancho (la tarjeta)
 *   <slug>-full.webp  ancho original (el visor en grande)
 *
 * Uso:
 *   node scripts/gen-cert-img.mjs <slug> <código-coursera>
 *     Baja la imagen pública que Coursera genera para el certificado
 *     (el código es el final de coursera.org/verify/professional-cert/…).
 *   node scripts/gen-cert-img.mjs <slug> <ruta-a-imagen.png|jpg>
 *     Usa una imagen local (p. ej. un diploma del SENA ya tapado: su
 *     cédula y su código de verificación NO se publican).
 *
 * Imprime ancho y alto de la versión grande: van en `imagen` de
 * src/data/formacion.js. Requiere sharp (devDependency).
 */
import { existsSync, mkdirSync } from "node:fs";
import sharp from "sharp";

const [slug, source] = process.argv.slice(2);
if (!slug || !source) {
  console.error("Uso: node scripts/gen-cert-img.mjs <slug> <código-coursera | imagen>");
  process.exit(1);
}

async function load(src) {
  if (existsSync(src)) return sharp(src).toBuffer();
  const code = src.trim();
  const url = `https://s3.amazonaws.com/coursera_assets/meta_images/generated/CERTIFICATE_LANDING_PAGE/CERTIFICATE_LANDING_PAGE~${code}/CERTIFICATE_LANDING_PAGE~${code}.jpeg`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Coursera respondió ${res.status} para ${code}`);
  return Buffer.from(await res.arrayBuffer());
}

/** Columnas y filas con contenido (lo que no es casi blanco). */
async function contentBox(buffer) {
  const { data, info } = await sharp(buffer).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h, channels: c } = info;
  const ink = (x, y) => {
    const i = (y * w + x) * c;
    return data[i] < 245 || data[i + 1] < 245 || data[i + 2] < 245;
  };
  const cols = Array.from({ length: w }, (_, x) => {
    let n = 0;
    for (let y = 0; y < h; y += 2) if (ink(x, y)) n++;
    return n > 3;
  });
  const rows = Array.from({ length: h }, (_, y) => {
    let n = 0;
    for (let x = 0; x < w; x += 2) if (ink(x, y)) n++;
    return n > 3;
  });
  const left = cols.indexOf(true);
  const right = cols.lastIndexOf(true);
  const top = rows.indexOf(true);
  const bottom = rows.lastIndexOf(true);
  return { left, top, width: right - left + 1, height: bottom - top + 1 };
}

const input = await load(source);
const box = await contentBox(input);
const cropped = await sharp(input).extract(box).toBuffer();

mkdirSync("public/img/certificados", { recursive: true });
const base = `public/img/certificados/${slug}`;
await sharp(cropped).webp({ quality: 82 }).toFile(`${base}-full.webp`);
await sharp(cropped).resize({ width: 720 }).webp({ quality: 80 }).toFile(`${base}.webp`);

console.log(`✓ ${base}.webp y ${base}-full.webp`);
console.log(`  imagen: { ancho: ${box.width}, alto: ${box.height} }`);
