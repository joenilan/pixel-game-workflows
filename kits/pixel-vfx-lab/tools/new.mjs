#!/usr/bin/env node
// Scaffold a working effect so drafts start from the contract, not a blank file.
//   node tools/new.mjs arcane/blink-out            (simulated one-shot)
//   node tools/new.mjs water/drip-loop --loop      (pure, seamless loop)
//   node tools/new.mjs arcane/blink-out --drafts 4 (blink-out-a .. -d, for comparing directions)
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkId, parseArgs } from './render.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { ids, o } = parseArgs(process.argv.slice(2));
if (!ids.length) { console.log('usage: node tools/new.mjs <category/name> [--loop] [--drafts N]'); process.exit(1); }

const oneshot = (name) => `// ${name}: describe the effect in ONE line of art direction here.
// Phases: anticipation -> hero frame -> spread -> decay to nothing.
import { Particles, rng, ramp, fit, PAL, ease, span, hex } from '../../core/index.mjs';

export const meta = {
  name: '${name}',
  desc: 'TODO: one-line art direction (what it is, what it feels like).',
  tags: [],
  size: [64, 48],
  origin: [32, 30],
  duration: 0.6,
  fps: 20,
  loop: false,
  bg: 'dark',
  palette: PAL.arcane,
  cues: [{ t: 0, type: 'contact', hitStop: 0.06, shake: 1 }],
};

export function create(o) {
  const r = rng(o.seed);
  const pal = ramp(fit(o.palette, 7));
  const WHITE = hex('#ffffff');
  const parts = new Particles();
  for (let i = 0; i < 12; i++) {
    const a = r.range(0, Math.PI * 2), sp = r.range(40, 110);
    parts.add({ vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: r.range(3, 6), life: r.range(0.2, 0.45) });
  }
  let t = 0;
  return {
    update(dt) { t += dt; parts.update(dt); },
    draw(p) {
      const flash = 1 - span(t, 0, 0.08);
      if (flash > 0) p.disc(0, 0, 1 + 3 * flash, WHITE);
      p.glow(0, 0, 12, pal(0.7), 0.5 * (1 - span(t, 0, 0.3)));
      parts.each((q, u) => { p.px(q.x, q.y, pal(1 - 0.7 * u)); p.light(q.x, q.y, pal(0.8), 0.4 * (1 - u)); });
    },
  };
}
`;

const loop = (name) => `// ${name}: describe the loop in ONE line of art direction here.
// Pure: a function of t only. Every motion term must complete WHOLE cycles per loop.
import { ramp, fit, PAL, hash, TAU } from '../../core/index.mjs';

export const meta = {
  name: '${name}',
  desc: 'TODO: one-line art direction (what it is, what it feels like).',
  tags: ['loop'],
  size: [48, 48],
  origin: [24, 24],
  duration: 1,
  fps: 12,
  loop: true,
  bg: 'dark',
  palette: PAL.arcane,
};

export function draw(p, t, o) {
  const ph = (t / meta.duration) % 1;
  const pal = ramp(fit(o.palette, 7));
  const pulse = 0.5 + 0.5 * Math.sin(ph * TAU); // 1 cycle per loop
  p.glow(0, 0, 14, pal(0.6), 0.2 + 0.1 * pulse);
  for (let i = 0; i < 6; i++) {
    const a = ph * TAU + (i / 6) * TAU; // 1 revolution per loop
    p.px(Math.cos(a) * 9, Math.sin(a) * 9 * 0.6, pal(0.6 + 0.4 * hash(i, 1, o.seed)));
  }
}
`;

for (const id of ids) {
  checkId(id);
  const n = Number(o.drafts ?? 1);
  if (!Number.isInteger(n) || n < 1 || n > 26) throw new Error('Expected 1 to 26 drafts');
  const names = n > 1 ? Array.from({ length: n }, (_, i) => `${id}-${String.fromCharCode(97 + i)}`) : [id];
  for (const nm of names) {
    const file = join(ROOT, 'fx', nm + '.mjs');
    if (existsSync(file)) { console.log(`exists, skipped: ${file}`); continue; }
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, (o.loop ? loop : oneshot)(nm.split('/').pop().replace(/-/g, ' ')));
    console.log(`created ${file}`);
  }
}
