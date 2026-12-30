// Minimal lossless RGBA PNG encoder (Node zlib only).
import { deflateSync } from 'node:zlib';

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

export function encodePNG(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** Simple RGBA canvas for laying out sheets. */
export function canvas(w, h, fill = [0, 0, 0, 0]) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set(fill, i * 4);
  return {
    w, h, data,
    /** Blit src (w×h RGBA) at (x,y) scaled by integer zoom, alpha-over. */
    blit(src, sw, sh, x, y, zoom = 1) {
      for (let j = 0; j < sh * zoom; j++) for (let i = 0; i < sw * zoom; i++) {
        const X = x + i, Y = y + j;
        if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const s = (Math.floor(j / zoom) * sw + Math.floor(i / zoom)) * 4, d = (Y * w + X) * 4;
        const a = src[s + 3] / 255;
        if (a <= 0) continue;
        // Porter-Duff "over" with destination alpha (straight, non-premultiplied colour).
        const da = data[d + 3] / 255, oa = a + da * (1 - a);
        for (let k = 0; k < 3; k++) data[d + k] = (src[s + k] * a + data[d + k] * da * (1 - a)) / oa;
        data[d + 3] = oa * 255;
      }
    },
    rect(x, y, rw, rh, c) {
      for (let j = y; j < y + rh; j++) for (let i = x; i < x + rw; i++)
        if (i >= 0 && j >= 0 && i < w && j < h) data.set(c, (j * w + i) * 4);
    },
  };
}
