#!/usr/bin/env node
// Mechanical checks for effects. Catches technical defects; it does NOT judge taste.
//   node tools/check.mjs impacts/spark-hit fire/torch
//   node tools/check.mjs --all
// Exit code 1 if any effect FAILs. Warnings are prompts to look, not auto-fixes.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderFrames, composite } from '../core/index.mjs';
import { loadFx, parseArgs, BACKDROPS } from './render.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const RESERVED = ['x', 'y', 'flip', 'angle'];

function listAll(dir = join(ROOT, 'fx')) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? listAll(p) : n.endsWith('.mjs') ? [relative(join(ROOT, 'fx'), p).replace(/\.mjs$/, '')] : [];
  });
}

const drawn = (f) => { let n = 0; for (let i = 3; i < f.color.length; i += 4) if (f.color[i] > 0) n++; for (const v of f.light) if (v > 0.02) { n++; } return n; };
function diff(a, b) {
  const A = composite(a, [0, 0, 0]), B = composite(b, [0, 0, 0]);
  let n = 0;
  for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 24) n++;
  return n;
}
/** Opaque pixels with no opaque 8-neighbour. Sparks may be intentional; speckle inside shapes is not. */
function lonely(f) {
  const { w, h, color } = f;
  const op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && color[(y * w + x) * 4 + 3] >= 250;
  let n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!op(x, y)) continue;
    let k = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ((i || j) && op(x + i, y + j)) k++;
    if (!k) n++;
  }
  return n;
}
function opaqueColors(f) {
  const s = new Set();
  for (let i = 0; i < f.color.length; i += 4) if (f.color[i + 3] === 255) s.add((f.color[i] << 16) | (f.color[i + 1] << 8) | f.color[i + 2]);
  return s;
}

async function checkOne(id) {
  const errs = [], warns = [], info = [];
  const { mod, file } = await loadFx(id);
  const m = mod.meta;
  const src = readFileSync(file, 'utf8').replace(/\/\/.*$/gm, '');

  // --- contract
  if (!m.name) errs.push('meta.name missing');
  if (!m.desc || m.desc.length < 12) errs.push('meta.desc missing or too short');
  if (!Array.isArray(m.size) || m.size.length !== 2 || !m.size.every((v) => Number.isInteger(v) && v >= 8 && v <= 512)) errs.push('meta.size must be [w,h] whole px 8..512');
  if (!Array.isArray(m.origin) || m.origin.length !== 2) errs.push('meta.origin must be [x,y]');
  if (!(m.duration > 0 && m.duration <= 12)) errs.push('meta.duration must be in (0, 12] s');
  const fps = m.fps ?? 24;
  if (!(fps > 0 && fps <= 1000)) errs.push('Expected 0 < fps <= 1000');
  const count = m.duration * fps;
  if (count < 1 || Math.abs(count - Math.round(count)) > 1e-8)
    warns.push('duration × fps should be a whole number of frames to preserve timing');
  if (!mod.create && !mod.draw) errs.push('export create(o) (simulated) or draw(p,t,o) (pure)');
  if (m.loop && mod.create) warns.push('loop with a simulated effect: seams are likely; prefer a pure draw(p,t,o)');
  if (/Math\.random|Date\.now|new Date|performance\.now/.test(src)) errs.push('non-deterministic source (Math.random/Date): use rng(o.seed) or hash()');
  for (const k of RESERVED) if (m.defaults && k in m.defaults) errs.push(`option name "${k}" is reserved`);
  if (!/o\.palette|palette/.test(src)) warns.push('effect never reads o.palette: palette swaps will not work');
  if (errs.length) return { id, errs, warns, info };

  // --- render-based
  const t0 = process.hrtime.bigint();
  const A = renderFrames(mod, { seed: 1 });
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / A.length;
  const B = renderFrames(mod, { seed: 1 });
  if (A.some((f, i) => diff(f.frame, B[i].frame) > 0)) errs.push('same seed rendered different frames (hidden randomness or shared state)');
  if (A.every((f) => drawn(f.frame) === 0)) errs.push('draws nothing');

  for (const seed of [1, 2, 7]) {
    const fr = seed === 1 ? A : renderFrames(mod, { seed });
    const spill = fr.reduce((s, f) => s + f.frame.spill, 0);
    if (spill > 0) { warns.push(`seed ${seed}: ${spill} pixel draws fell outside the ${m.size.join('x')} canvas (grow size or move origin)`); break; }
  }

  // tiny palette: must not produce undefined colors
  try {
    const tiny = renderFrames(mod, { seed: 1, palette: ['#000000', '#555555', '#aaaaaa', '#ffffff'] });
    if (tiny.some((f) => f.frame.color.some((v) => Number.isNaN(v)))) errs.push('4-colour palette produced NaN colours (use fit(o.palette, n))');
  } catch (e) { errs.push('4-colour palette crashed: ' + e.message); }

  if (!m.loop) {
    const end = renderFrames(mod, { seed: 1, times: [m.duration] })[0];
    const left = drawn(end.frame);
    if (left > 0) warns.push(`one-shot still draws ${left} px at t = duration (should end empty)`);
    const first = drawn(A[0].frame);
    if (first === 0) warns.push('frame 0 is empty: the contact frame should hit immediately (no dead lead-in)');
  } else {
    const d = A.slice(1).map((f, i) => diff(A[i].frame, f.frame)).sort((a, b) => a - b);
    const typical = d[Math.floor(d.length / 2)] ?? 0;
    const seam = diff(A[A.length - 1].frame, A[0].frame);
    if (seam > Math.max(typical * 2, 12)) warns.push(`loop seam: last->first changes ${seam} px vs typical ${typical}`);
    info.push(`loop motion: median ${typical} px changed per frame`);
  }

  const lone = A.map((f) => lonely(f.frame)).sort((a, b) => a - b);
  const medLone = lone[Math.floor(lone.length / 2)];
  info.push(`isolated opaque pixels (median/frame): ${medLone}${medLone > 20 ? '  <- check for speckle' : ''}`);
  const cols = new Set();
  for (const f of A) for (const c of opaqueColors(f.frame)) cols.add(c);
  const pal = (m.palette ?? []).length;
  info.push(`opaque colours used: ${cols.size}${pal ? ` (palette has ${pal})` : ''}`);
  if (pal && cols.size > pal + 4) warns.push(`opaque pixels use ${cols.size} colours vs a ${pal}-step palette: off-ramp colours are leaking in`);

  // light-to-color ratio: lots of light vs little structure reads as a washed-out blur
  let lightPx = 0, colorPx = 0;
  for (const f of A) { for (let i = 0; i < f.frame.light.length; i += 3) if (f.frame.light[i] + f.frame.light[i + 1] + f.frame.light[i + 2] > 0.6) lightPx++; for (let i = 3; i < f.frame.color.length; i += 4) if (f.frame.color[i] > 128) colorPx++; }
  if (colorPx > 0 && lightPx > colorPx * 3) warns.push(`strong light covers ${(lightPx / colorPx).toFixed(1)}x the solid pixels: may read as washed out`);
  info.push(`${A.length} frames, ${ms.toFixed(2)} ms/frame`);
  if (ms > 4) warns.push(`slow: ${ms.toFixed(1)} ms per frame`);
  void BACKDROPS;
  return { id, errs, warns, info };
}

const { ids, o } = parseArgs(process.argv.slice(2));
const targets = o.all || !ids.length ? listAll() : ids;
let fail = 0;
for (const id of targets) {
  let r;
  try { r = await checkOne(id); } catch (e) { r = { id, errs: ['crashed: ' + e.message], warns: [], info: [] }; }
  const tag = r.errs.length ? 'FAIL' : r.warns.length ? 'warn' : 'ok  ';
  if (r.errs.length) fail++;
  console.log(`${tag} ${r.id}`);
  for (const e of r.errs) console.log(`     x ${e}`);
  for (const w of r.warns) console.log(`     ! ${w}`);
  for (const i of r.info) console.log(`     · ${i}`);
}
console.log(`\n${targets.length} checked, ${fail} failed`);
process.exit(fail ? 1 : 0);
