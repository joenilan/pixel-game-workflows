#!/usr/bin/env node
// Render effects to review images and engine-ready sheets.
//
//   node tools/render.mjs impacts/spark-hit                 -> records/impacts/spark-hit/contact.png (+ sheets)
//   node tools/render.mjs fire/torch --gif --seed 3
//   node tools/render.mjs arcane/orb-a arcane/orb-b arcane/orb-c   -> also records/_compare.png
//
// Options: --seed N  --zoom N (contact zoom, default 3)  --cols N  --every N (contact frame step)
//          --palette name|#hex,#hex,...  --flip  --gif  --light-steps N  --fps N  --out DIR
//
// contact.png layout, top to bottom:
//   1. every frame at 1x on the dark review backdrop   (does it read at native size?)
//   2. every frame at 1x on a light backdrop          (does it survive bright scenes?)
//   3. sampled frames at --zoom on the dark backdrop  (pixel-level diagnosis)
// Look at the image. Passing checks is not the same as looking good.

import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { renderFrames, composite, lightLayer, PAL, hex } from '../core/index.mjs';
import { encodePNG, canvas } from '../core/png.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const BACKDROPS = { dark: [20, 18, 28], night: [12, 16, 30], grass: [46, 74, 52], light: [196, 190, 176] };

export function parseArgs(argv) {
  const ids = [], o = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const v = argv[i + 1];
      if (v === undefined || v.startsWith('--')) o[k] = true; else { o[k] = v; i++; }
    } else ids.push(a);
  }
  return { ids, o };
}

export function checkId(id) {
  if (!/^[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+$/.test(id))
    throw new Error('Expected category/name with letters, digits, underscores or hyphens');
}

export async function loadFx(id) {
  checkId(id.replace(/\.mjs$/, ''));
  const file = join(ROOT, 'fx', id.endsWith('.mjs') ? id : id + '.mjs');
  const mod = await import(pathToFileURL(file).href);
  if (!mod.meta) throw new Error(`${id}: missing export const meta`);
  return { mod, file };
}

export function resolvePalette(v) {
  if (!v || v === true) return undefined;
  if (PAL[v]) return PAL[v];
  return String(v).split(',').map((s) => (s.startsWith('#') ? s : '#' + s));
}

function contact(frames, meta, { zoom, cols, every, lightSteps }) {
  const [w, h] = meta.size;
  const bgName = meta.bg ?? 'dark';
  const dark = BACKDROPS[bgName] ?? BACKDROPS.dark;
  const gap = 2;
  const n = frames.length;
  const stripCols = Math.min(n, Math.max(1, Math.floor(1600 / (w + gap))));
  const stripRows = Math.ceil(n / stripCols);
  const sampled = frames.filter((_, i) => i % every === 0);
  const zc = Math.min(cols, sampled.length);
  const zr = Math.ceil(sampled.length / zc);
  const W = Math.max(stripCols * (w + gap), zc * (w * zoom + gap)) + gap;
  const H = gap + 2 * stripRows * (h + gap) + 6 + zr * (h * zoom + gap);
  const c = canvas(W, H, [8, 8, 10, 255]);
  let y = gap;
  for (const bg of [dark, BACKDROPS.light]) {
    frames.forEach((f, i) => {
      const x = gap + (i % stripCols) * (w + gap), yy = y + Math.floor(i / stripCols) * (h + gap);
      c.blit(composite(f.frame, bg, { lightSteps }), w, h, x, yy, 1);
    });
    y += stripRows * (h + gap);
  }
  c.rect(0, y + 2, W, 1, [60, 60, 70, 255]);
  y += 6;
  sampled.forEach((f, i) => {
    const x = gap + (i % zc) * (w * zoom + gap), yy = y + Math.floor(i / zc) * (h * zoom + gap);
    c.blit(composite(f.frame, dark, { lightSteps }), w, h, x, yy, zoom);
  });
  return c;
}

function sheet(frames, meta, layer, lightSteps) {
  const [w, h] = meta.size;
  const cols = Math.min(frames.length, 8), rows = Math.ceil(frames.length / cols);
  const c = canvas(cols * w, rows * h, [0, 0, 0, layer === 'light' ? 255 : 0]);
  frames.forEach((f, i) => {
    const img = layer === 'light' ? lightLayer(f.frame, { lightSteps })
      : layer === 'color' ? f.frame.color : composite(f.frame, null, { lightSteps });
    c.blit(img, w, h, (i % cols) * w, Math.floor(i / cols) * h, 1);
  });
  return { c, cols };
}

export async function renderOne(id, o) {
  const { mod } = await loadFx(id);
  const meta = mod.meta;
  const seed = Number(o.seed ?? 1);
  const fps = Number(o.fps ?? meta.fps ?? 24);
  if (!(fps > 0 && fps <= 1000)) throw new Error('Expected 0 < fps <= 1000');
  const lightSteps = Number(o['light-steps'] ?? meta.lightSteps ?? 0);
  const frames = renderFrames(mod, { seed, fps, palette: resolvePalette(o.palette), flip: !!o.flip });
  const zoom = Number(o.zoom ?? 3);
  const every = Number(o.every ?? Math.max(1, Math.ceil(frames.length / 24)));
  const cols = Number(o.cols ?? 8);
  const out = resolve(o.out ?? join(ROOT, 'records', id));
  mkdirSync(out, { recursive: true });

  const cs = contact(frames, meta, { zoom, cols, every, lightSteps });
  writeFileSync(join(out, 'contact.png'), encodePNG(cs.w, cs.h, cs.data));

  const [w, h] = meta.size;
  let cols8 = 1;
  for (const layer of ['merged', 'color', 'light']) {
    const { c, cols: k } = sheet(frames, meta, layer, lightSteps);
    cols8 = k;
    writeFileSync(join(out, layer === 'merged' ? 'sheet.png' : `sheet-${layer}.png`), encodePNG(c.w, c.h, c.data));
  }
  // Aseprite-style JSON (array form), readable by Phaser / Godot / Unity Aseprite importers.
  // Round boundaries, not holds. At 12 fps, 12 × 83 ms would shorten every loop.
  const boundary = i => Math.round(i * 1000 / fps);
  const json = {
    frames: frames.map((_, i) => ({
      filename: `${id}/${i}`,
      frame: { x: (i % cols8) * w, y: Math.floor(i / cols8) * h, w, h },
      rotated: false, trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w, h }, sourceSize: { w, h }, duration: boundary(i + 1) - boundary(i),
    })),
    meta: {
      app: 'pixel-vfx-lab', image: 'sheet.png', format: 'RGBA8888', size: { w: cols8 * w, h: Math.ceil(frames.length / cols8) * h }, scale: '1',
      pixelvfx: {
        id, seed, fps, loop: !!meta.loop, columns: cols8, pivot: { x: o.flip ? w - 1 - meta.origin[0] : meta.origin[0], y: meta.origin[1] },
        layers: { merged: 'sheet.png', color: 'sheet-color.png (normal blend)', light: 'sheet-light.png (additive blend, black = none)' },
        cues: meta.cues ?? [],
      },
    },
  };
  writeFileSync(join(out, 'sheet.json'), JSON.stringify(json, null, 2));

  if (o.gif) {
    const tmp = mkdtempSync(join(out, '.gif-frames-'));
    try {
      const bg = BACKDROPS[meta.bg ?? 'dark'] ?? BACKDROPS.dark;
      frames.forEach((f, i) => {
        const c = canvas(w * 4, h * 4); c.blit(composite(f.frame, bg, { lightSteps }), w, h, 0, 0, 4);
        writeFileSync(join(tmp, String(i).padStart(4, '0') + '.png'), encodePNG(c.w, c.h, c.data));
      });
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', join(tmp, '%04d.png'),
        '-vf', 'split[a][b];[a]palettegen=reserve_transparent=0[p];[b][p]paletteuse=dither=none', '-loop', '0', join(out, 'anim.gif')]);
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
      console.warn('  (gif skipped: ffmpeg not available)');
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  }
  console.log(`${id}: ${frames.length} frames @ ${fps} fps, ${w}x${h} -> ${out}/contact.png`);
  return { id, meta, frames, lightSteps };
}

async function main() {
  const { ids, o } = parseArgs(process.argv.slice(2));
  if (!ids.length) {
    console.log('usage: node tools/render.mjs <category/name> [...more] [--seed N] [--gif] [--zoom N] [--palette name]');
    process.exit(1);
  }
  const results = [];
  for (const id of ids) results.push(await renderOne(id, o));
  if (results.length > 1) {
    // Side-by-side draft comparison: one row per effect, sampled frames at zoom 2.
    const zoom = Number(o['compare-zoom'] ?? 2), per = Number(o.cols ?? 10), gap = 3;
    const rows = results.map((r) => {
      const step = Math.max(1, Math.floor(r.frames.length / per));
      return { ...r, pick: r.frames.filter((_, i) => i % step === 0).slice(0, per) };
    });
    const W = Math.max(...rows.map((r) => r.pick.length * (r.meta.size[0] * zoom + gap))) + gap;
    const H = rows.reduce((s, r) => s + r.meta.size[1] * zoom + gap, gap);
    const c = canvas(W, H, [8, 8, 10, 255]);
    let y = gap;
    for (const r of rows) {
      const [w, h] = r.meta.size, bg = BACKDROPS[r.meta.bg ?? 'dark'] ?? BACKDROPS.dark;
      r.pick.forEach((f, i) => c.blit(composite(f.frame, bg, { lightSteps: r.lightSteps }), w, h, gap + i * (w * zoom + gap), y, zoom));
      y += h * zoom + gap;
    }
    const file = join(ROOT, 'records', '_compare.png');
    writeFileSync(file, encodePNG(c.w, c.h, c.data));
    console.log(`compare (${results.map((r) => r.id).join(' | ')}) -> ${file}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => { console.error(e); process.exit(1); });
