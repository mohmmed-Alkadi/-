import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const OUT_DIR = path.resolve('public/icons');
const SIZE = 512;

/**
 * A warm kitchen-pot mark drawn with simple geometry so it renders
 * identically offline and needs no font files.
 */
function markSvg({ rounded = false, scale = 1 } = {}) {
  const contentScale = scale;
  const offset = (SIZE - SIZE * contentScale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#7B4B32"/>
      <stop offset="0.55" stop-color="#70452E"/>
      <stop offset="1" stop-color="#5A3521"/>
    </linearGradient>
    <linearGradient id="pot" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFDF9"/>
      <stop offset="1" stop-color="#F7E7D6"/>
    </linearGradient>
    <linearGradient id="rim" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#F5D7C5"/>
      <stop offset="1" stop-color="#E8C39D"/>
    </linearGradient>
  </defs>
  <rect width="${SIZE}" height="${SIZE}" ${rounded ? 'rx="112"' : ''} fill="url(#bg)"/>
  <circle cx="256" cy="248" r="196" fill="#FFF8EF" opacity="0.07"/>
  <circle cx="256" cy="248" r="150" fill="#FFF8EF" opacity="0.05"/>
  <g transform="translate(${offset} ${offset}) scale(${contentScale})">
    <!-- steam -->
    <path d="M206 168c-18-26 16-38 0-66" fill="none" stroke="#E8C39D" stroke-width="14" stroke-linecap="round" opacity="0.9"/>
    <path d="M256 154c-20-30 18-44 0-76" fill="none" stroke="#F5D7C5" stroke-width="14" stroke-linecap="round" opacity="0.95"/>
    <path d="M306 168c-18-26 16-38 0-66" fill="none" stroke="#E8C39D" stroke-width="14" stroke-linecap="round" opacity="0.9"/>
    <!-- side handles -->
    <rect x="118" y="286" width="26" height="54" rx="13" fill="#E8C39D"/>
    <rect x="368" y="286" width="26" height="54" rx="13" fill="#E8C39D"/>
    <!-- pot body -->
    <rect x="142" y="252" width="228" height="146" rx="44" fill="url(#pot)"/>
    <!-- rim -->
    <rect x="126" y="236" width="260" height="34" rx="17" fill="url(#rim)"/>
    <!-- lid knob -->
    <circle cx="256" cy="206" r="24" fill="#F5D7C5"/>
    <rect x="232" y="206" width="48" height="30" rx="10" fill="#C69A6D"/>
    <!-- heart on the pot -->
    <path d="M256 352c-3 0-5-1-7-3l-31-29c-9-8-12-20-8-30 4-11 16-17 27-13 7 2 13 7 19 14 6-7 12-12 19-14 11-4 23 2 27 13 4 10 1 22-8 30l-31 29c-2 2-4 3-7 3z" fill="#B3413A"/>
    <!-- small shine -->
    <path d="M182 292c8-10 20-14 32-13" fill="none" stroke="#FFF8EF" stroke-width="10" stroke-linecap="round" opacity="0.65"/>
  </g>
</svg>`;
}

async function renderPng(svg, size, filename) {
  await sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9 }).toFile(path.join(OUT_DIR, filename));
  console.log(`  ✓ ${filename}`);
}

await fs.mkdir(OUT_DIR, { recursive: true });

const regularSvg = markSvg({ rounded: false });
const maskableSvg = markSvg({ rounded: false, scale: 0.84 });

console.log('Generating PWA icons…');
await renderPng(regularSvg, 192, 'icon-192.png');
await renderPng(regularSvg, 512, 'icon-512.png');
await renderPng(maskableSvg, 512, 'icon-maskable-512.png');
await renderPng(regularSvg, 180, 'apple-touch-icon.png');
await fs.writeFile(path.resolve('public/favicon.svg'), markSvg({ rounded: true }), 'utf8');
console.log('  ✓ favicon.svg');
console.log('Done.');
