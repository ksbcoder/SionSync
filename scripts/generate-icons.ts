// Genera los íconos de SionSync. Uso: bun scripts/generate-icons.ts
//
// - App instalada (manifest, iPhone, Android): diseño "BCD" — anillo de puntos,
//   barras de sonido suaves y la S blanca al centro, sobre el fondo oscuro.
// - Pestaña del navegador: diseño "C" — la S de onda en degradado ocean.
// - Badge de notificaciones: la S en blanco sobre transparente (Android solo
//   usa la silueta).
// Colores ocean de distortion-waves (onda) y border-beam (borde).
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'fs';

const CIAN = '#78e6f0';
const CELESTE = '#5ac8ff';
const AZUL = '#2878ff';
const VIOLETA = '#7850ff';
const FONDO = '#0b1020';

// La S de onda, dibujada en un lienzo de 512 × 512 (centro aprox. 257, 267).
const S_D =
  'M350 166 C334 124 296 106 254 106 C198 106 160 140 160 188 C160 238 202 254 258 268 ' +
  'C318 283 356 302 356 352 C356 402 314 428 258 428 C210 428 172 406 158 364';

const ese = (trazo: string, ancho: number, escala = 1) =>
  `<path d="${S_D}" transform="translate(256 256) scale(${escala}) translate(-257 -267)" ` +
  `fill="none" stroke="${trazo}" stroke-width="${ancho}" stroke-linecap="round"/>`;

const defsFondo = `
  <radialGradient id="fondo" cx="50%" cy="34%" r="75%">
    <stop offset="0" stop-color="#18295c"/><stop offset="1" stop-color="${FONDO}"/>
  </radialGradient>
  <linearGradient id="ocean" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${CIAN}"/><stop offset=".45" stop-color="${CELESTE}"/>
    <stop offset=".75" stop-color="${AZUL}"/><stop offset="1" stop-color="${VIOLETA}"/>
  </linearGradient>
  <linearGradient id="vertical" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${CIAN}"/><stop offset=".55" stop-color="${AZUL}"/>
    <stop offset="1" stop-color="${VIOLETA}"/>
  </linearGradient>`;

// Anillo de 28 puntos que alterna tamaño y opacidad, del cian al violeta.
function halo(radio = 210, cuantos = 28) {
  const colores = [CIAN, CELESTE, AZUL, VIOLETA];
  return Array.from({ length: cuantos }, (_, k) => {
    const a = (k / cuantos) * Math.PI * 2 - Math.PI / 2;
    const x = (256 + Math.cos(a) * radio).toFixed(1);
    const y = (256 + Math.sin(a) * radio).toFixed(1);
    const color = colores[Math.floor((k / cuantos) * 4)];
    return `<circle cx="${x}" cy="${y}" r="${k % 2 ? 7 : 11}" fill="${color}" opacity="${k % 2 ? 0.6 : 0.95}"/>`;
  }).join('');
}

function barras(alturas = [96, 170, 236, 178, 104], x0 = 140, paso = 48, ancho = 34) {
  return alturas
    .map((h, j) => `<rect x="${x0 + j * paso}" y="${256 - h / 2}" width="${ancho}" height="${h}" rx="${ancho / 2}" fill="url(#vertical)"/>`)
    .join('');
}

/**
 * Ícono de la app (BCD). `maskable` achica el dibujo para que quepa en la zona
 * segura de Android (un círculo del 80 % del ancho), que recorta los bordes.
 */
function svgApp(tamano: number, maskable = false) {
  const contenido = `${halo()}<g opacity=".35">${barras()}</g>${ese('#ffffff', 52, 0.72)}`;
  const dibujo = maskable ? `<g transform="translate(256 256) scale(.86) translate(-256 -256)">${contenido}</g>` : contenido;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${tamano}" height="${tamano}" viewBox="0 0 512 512">
  <defs>${defsFondo}</defs>
  <rect width="512" height="512" fill="url(#fondo)"/>
  ${dibujo}
</svg>`;
}

/** Ícono de la pestaña (C): la S de onda, con esquinas redondeadas. */
function svgPestana(tamano?: number) {
  const medidas = tamano ? ` width="${tamano}" height="${tamano}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg"${medidas} viewBox="0 0 512 512">
  <defs>${defsFondo}</defs>
  <rect width="512" height="512" rx="112" fill="url(#fondo)"/>
  ${ese('url(#ocean)', 66)}
  <circle cx="356" cy="164" r="14" fill="${CIAN}" opacity=".9"/>
</svg>`;
}

/** Badge de notificaciones: solo la silueta de la S, en blanco. */
function svgBadge(tamano: number) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${tamano}" height="${tamano}" viewBox="0 0 512 512">
  ${ese('#ffffff', 76, 1.12)}
</svg>`;
}

mkdirSync('public/icons', { recursive: true });
const png = (svg: string, ruta: string) => sharp(Buffer.from(svg)).png().toFile(ruta).then(() => console.log(`✓ ${ruta}`));

writeFileSync('public/favicon.svg', svgPestana() + '\n');
console.log('✓ public/favicon.svg');

await png(svgApp(192), 'public/icons/icon-192.png');
await png(svgApp(512), 'public/icons/icon-512.png');
await png(svgApp(192, true), 'public/icons/icon-maskable-192.png');
await png(svgApp(512, true), 'public/icons/icon-maskable-512.png');
await png(svgApp(180), 'public/icons/apple-touch-icon.png');
await png(svgPestana(32), 'public/icons/favicon-32.png');
await png(svgBadge(96), 'public/icons/badge.png');
