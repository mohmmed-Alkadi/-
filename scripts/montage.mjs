import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const dir = 'public/images';
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.jpg')).sort();
const cell = 240;
const cols = 5;
const rows = Math.ceil(files.length / cols);

const composites = [];
for (let i = 0; i < files.length; i++) {
  const img = await sharp(path.join(dir, files[i]))
    .resize(cell, cell, { fit: 'cover' })
    .toBuffer();
  const label = Buffer.from(
    `<svg width="${cell}" height="30"><rect width="100%" height="100%" fill="rgba(0,0,0,.6)"/><text x="8" y="21" fill="white" font-size="16" font-family="Arial">${files[i].replace('.jpg', '')}</text></svg>`,
  );
  const x = (i % cols) * cell;
  const y = Math.floor(i / cols) * cell;
  composites.push({ input: img, left: x, top: y });
  composites.push({ input: label, left: x, top: y + cell - 30 });
}

await sharp({
  create: { width: cell * cols, height: cell * rows, channels: 3, background: '#1a1a1a' },
})
  .composite(composites)
  .jpeg({ quality: 80 })
  .toFile('E:/tmp/montage.jpg');

console.log('montage written');
