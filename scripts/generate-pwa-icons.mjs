import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) {
    c = (c >>> 8) ^ CRC_TABLE[(c ^ buf[i]) & 0xff];
  }
  return (c ^ -1) >>> 0;
}

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

// Rasterizes the geometric chess knight silhouette onto a clean RGBA PNG buffer
function pointInPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

const KNIGHT_BODY = [
  [20.5, 43.5], [45.5, 43.5], [42.5, 29.5], [40.5, 22.0], [37.0, 17.0],
  [32.2, 14.3], [33.4, 9.0], [27.0, 12.8], [24.5, 11.0], [23.2, 15.6],
  [14.0, 23.5], [17.5, 30.4], [26.2, 27.2], [28.3, 31.8]
];

function renderPng(size, maskable = false) {
  const raw = Buffer.alloc(size * (1 + size * 4));
  const bg = [16, 46, 36, 255];     // #102E24
  const fg = [197, 229, 160, 255];  // #C5E5A0
  const padScale = maskable ? 0.68 : 0.86;
  const offset = (1 - padScale) / 2;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    raw[rowStart] = 0; // filter none
    for (let x = 0; x < size; x++) {
      const nx = (x / size - offset) / padScale;
      const ny = (y / size - offset) / padScale;
      const gx = nx * 64;
      const gy = ny * 64;

      let isFg = false;
      if (gx >= 0 && gx <= 64 && gy >= 0 && gy <= 64) {
        const inBase = gx >= 18 && gx <= 48 && gy >= 47 && gy <= 54;
        const inBody = pointInPoly(gx, gy, KNIGHT_BODY);
        const distEye = Math.hypot(gx - 28.2, gy - 20.9);
        const inEye = distEye <= 2.1;
        isFg = (inBase || inBody) && !inEye;
      }

      const color = isFg ? fg : bg;
      const idx = rowStart + 1 + x * 4;
      raw[idx] = color[0];
      raw[idx + 1] = color[1];
      raw[idx + 2] = color[2];
      raw[idx + 3] = color[3];
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

const pubDir = path.resolve(process.cwd(), 'public');
fs.mkdirSync(pubDir, { recursive: true });
fs.writeFileSync(path.join(pubDir, 'pwa-192x192.png'), renderPng(192, false));
fs.writeFileSync(path.join(pubDir, 'pwa-512x512.png'), renderPng(512, false));
fs.writeFileSync(path.join(pubDir, 'pwa-maskable-512x512.png'), renderPng(512, true));
fs.writeFileSync(path.join(pubDir, 'apple-touch-icon.png'), renderPng(180, false));
console.log('Generated PWA PNG icons in public/');
