// Wall torch: a seamless loop. Original example effect for pixel-vfx-lab.
// Pure effect: every frame is a function of t alone, and every motion term completes a whole
// number of cycles per loop, so the last frame flows into the first with no seam.
import { ramp, fit, PAL, hash, TAU, clamp, hex } from '../../core/index.mjs';

export const meta = {
  name: 'wall torch',
  desc: 'Looping wall torch: hard-stepped flame tongues on scrolling looped noise, rising embers and a flickering light pool.',
  tags: ['fire', 'torch', 'loop', 'light', 'dungeon'],
  size: [32, 48],
  origin: [16, 40], // top of the torch handle, where the flame sits
  duration: 1,
  fps: 12,
  loop: true,
  bg: 'night',
  palette: PAL.ember,
};

const P = 12; // noise period in px along y; scroll covers exactly k*P per loop

/** Value noise that tiles every P cells in y, so a scroll of P cells loops exactly. */
function tileNoise(x, y, seed) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const v = (i, j) => hash(i, ((j % P) + P) % P, seed);
  const a = v(x0, y0), b = v(x0 + 1, y0), c = v(x0, y0 + 1), d = v(x0 + 1, y0 + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

export function draw(p, t, o) {
  const ph = (t / meta.duration) % 1; // 0..1 loop phase
  const pal = ramp(fit(o.palette, 7));
  const wood = [hex('#2a1a14'), hex('#4a2e1e'), hex('#6e4528')];
  const iron = [hex('#1c1c24'), hex('#3a3a46'), hex('#5c5c6a')];
  const seed = o.seed ?? 1;

  // Flicker: sum of integer-frequency sines (loops cleanly) — used for height and light.
  const flick = 0.5 + 0.28 * Math.sin(ph * TAU * 2 + seed) + 0.22 * Math.sin(ph * TAU * 5 + seed * 2);
  const H = 15 + 3 * flick; // flame height in px
  const sway = Math.sin(ph * TAU) * 0.8;

  // Light first (it's additive, order doesn't matter, but keep it readable).
  p.glow(0, -6, 22, pal(0.7), 0.14 + 0.06 * flick);
  p.glow(0, -4, 8, pal(0.9), 0.22 + 0.08 * flick);

  // Handle and iron cup, lit from the flame above (top pixels brighter).
  for (let y = 1; y <= 7; y++) for (let x = -1; x <= 1; x++) p.px(x, y, wood[x === -1 ? 2 : x === 0 ? 1 : 0]);
  for (let x = -3; x <= 3; x++) p.px(x, 0, iron[Math.abs(x) === 3 ? 0 : 2]);
  for (let x = -2; x <= 2; x++) p.px(x, 1, iron[1]);

  // Flame: heat = tapered tongue shape minus scrolling noise, then HARD ramp steps.
  for (let y = -Math.ceil(H) - 2; y <= -1; y++) {
    const up = -y / H; // 0 at base, 1 at tip
    for (let x = -6; x <= 6; x++) {
      // Rows near the tip get pushed sideways by looped noise, which splits the tip into tongues.
      const lick = (tileNoise(1.5, -(y + ph * P * 2) * 0.5 + 9, seed + 4) - 0.5) * 5 * up * up;
      const cx = x - sway * up * up * 3 - lick;
      const width = 5.6 * Math.max(0, 1 - up) ** 0.65 + 0.3;
      const shape = 1 - Math.abs(cx) / width;
      if (shape <= -0.3) continue;
      const n = tileNoise(x * 0.45 + 7, -(y + ph * P * 2) + 40, seed) * 0.6
              + tileNoise(x * 0.9 + 3, -(y + ph * P * 3) + 20, seed + 9) * 0.4;
      const heat = shape * 1.2 - up * up * 0.7 - n * 0.6 + 0.22;
      if (heat < 0.14) continue;
      // ramp index 2..6: deep red edges, white only in the hottest core
      p.px(x, y, pal(clamp(0.28 + heat * 0.85, 0.28, 1)));
    }
  }

  // Embers: each lives on its own loop with an integer number of rises per cycle.
  for (let i = 0; i < 5; i++) {
    const cyc = 1 + (i % 2); // 1 or 2 rises per loop
    const u = (ph * cyc + hash(i, 3, seed)) % 1;
    const ex = (hash(i, 5, seed) - 0.5) * 6 + Math.sin(u * TAU * 1 + i) * 2;
    const ey = -H * 0.6 - u * 20;
    if (u > 0.85) continue;
    p.px(ex, ey, pal(0.75 - u * 0.5));
    p.light(ex, ey, pal(0.6), 0.2 * (1 - u));
  }
}
