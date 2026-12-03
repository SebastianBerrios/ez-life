import { mkdirSync, writeFileSync, statSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crcBuf]);
}

function renderIcon(size, maskable) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const bg = [0x14, 0x20, 0x1a];
  const cream = [0xf8, 0xfa, 0xf8];
  const green = [0x82, 0xce, 0xa6];
  const scale = maskable ? 0.68 : 0.82;
  const cx = size / 2;
  const cy = size / 2;
  const arcCx = cx;
  const arcCy = cy - size * 0.02 * scale;
  const arcR = size * 0.34 * scale;
  const strokeHalf = size * 0.055 * scale;
  const d1x = cx - size * 0.14 * scale;
  const d1y = cy - size * 0.13 * scale;
  const d1r = size * 0.115 * scale;
  const d2x = cx + size * 0.17 * scale;
  const d2y = cy - size * 0.17 * scale;
  const d2r = size * 0.095 * scale;
  const cornerR = maskable ? 0 : size * 0.22;
  const half = size / 2;

  const sample = (x, y) => {
    if (cornerR > 0) {
      const dx = Math.max(Math.abs(x - half) - (half - cornerR), 0);
      const dy = Math.max(Math.abs(y - half) - (half - cornerR), 0);
      if (dx * dx + dy * dy > cornerR * cornerR) return [0, 0, 0, 0];
    }
    if ((x - d1x) ** 2 + (y - d1y) ** 2 <= d1r * d1r) return [...cream, 255];
    if ((x - d2x) ** 2 + (y - d2y) ** 2 <= d2r * d2r) return [...green, 255];
    const ax = x - arcCx;
    const ay = y - arcCy;
    const dist = Math.hypot(ax, ay);
    const angle = Math.atan2(ay, ax);
    const aStart = 0.08;
    const aEnd = 2.62;
    let onArc = false;
    if (angle >= aStart && angle <= aEnd && Math.abs(dist - arcR) <= strokeHalf) {
      onArc = true;
    } else {
      const sx = arcCx + Math.cos(aStart) * arcR;
      const sy = arcCy + Math.sin(aStart) * arcR;
      const ex = arcCx + Math.cos(aEnd) * arcR;
      const ey = arcCy + Math.sin(aEnd) * arcR;
      if ((x - sx) ** 2 + (y - sy) ** 2 <= strokeHalf * strokeHalf) onArc = true;
      if ((x - ex) ** 2 + (y - ey) ** 2 <= strokeHalf * strokeHalf) onArc = true;
    }
    if (onArc) return [...green, 255];
    return [...bg, 255];
  };

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0;
    for (let x = 0; x < size; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0.25; sy < 1; sy += 0.5) {
        for (let sx = 0.25; sx < 1; sx += 0.5) {
          const [sr, sg, sb, sa] = sample(x + sx, y + sy);
          r += sr * sa;
          g += sg * sa;
          b += sb * sa;
          a += sa;
        }
      }
      const idx = rowStart + 1 + x * 4;
      if (a > 0) {
        raw[idx] = Math.round(r / a);
        raw[idx + 1] = Math.round(g / a);
        raw[idx + 2] = Math.round(b / a);
        raw[idx + 3] = Math.round(a / 4);
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', deflateSync(raw, { level: 9 })), pngChunk('IEND', Buffer.alloc(0))]);
}

mkdirSync('public/icons', { recursive: true });
for (const [name, size, maskable] of [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['icon-maskable-512.png', 512, true],
]) {
  const path = `public/icons/${name}`;
  writeFileSync(path, renderIcon(size, maskable));
  console.log(`${path} (${statSync(path).size} bytes)`);
}
