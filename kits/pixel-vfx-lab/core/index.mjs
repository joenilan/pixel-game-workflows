// pixel-vfx-lab core: deterministic, dependency-free pixel effect runtime.
//
// An effect draws into two buffers:
//   color  – RGBA, normal "over" blending (opaque pixels, Bayer-dithered alpha, true translucency)
//   light  – RGB floats, ADDITIVE glow composited on top (hot cores, sparks, flashes)
// Keeping light separate is what makes hot things look hot without flooding the art
// with soft gradients, and lets engines draw the light layer with additive blending.

export const TAU = Math.PI * 2;

// ---------------------------------------------------------------- random (seeded)

/** Mulberry32. Every random number in an effect must come from here. */
export function rng(seed = 1) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + (hi - lo) * next();
  next.int = (lo, hi) => Math.floor(lo + (hi + 1 - lo) * next());
  next.pick = (arr) => arr[Math.floor(next() * arr.length)];
  next.sign = () => (next() < 0.5 ? -1 : 1);
  return next;
}

/** Cheap deterministic hash noise for pure (time-function) effects. Returns 0..1. */
export function hash(x, y = 0, z = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------------------------------------------------------------- easing

export const ease = {
  linear: (t) => t,
  inQuad: (t) => t * t,
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  inCubic: (t) => t * t * t,
  outCubic: (t) => 1 - (1 - t) ** 3,
  outQuart: (t) => 1 - (1 - t) ** 4,
  outExpo: (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t)),
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  outBack: (t, s = 1.7) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2,
};
export const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
/** 0..1 progress of t through [a,b], clamped. */
export const span = (t, a, b) => clamp((t - a) / (b - a));

// ---------------------------------------------------------------- palette ramps

export function hex(h) {
  let s = h.replace('#', '');
  if (s.length === 3) s = [...s].map((c) => c + c).join('');
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
}

/**
 * A palette ramp is an ordered dark→bright list of hex colors. `ramp(list)` returns a
 * lookup that maps 0..1 to a HARD step (no interpolation), so heat/brightness values
 * become deliberate palette bands instead of smooth gradients.
 */
export function ramp(list) {
  const cols = list.map(hex);
  const f = (v) => cols[Math.round(clamp(v) * (cols.length - 1))];
  f.colors = cols;
  f.at = (i) => cols[Math.max(0, Math.min(cols.length - 1, i))];
  f.n = cols.length;
  return f;
}

/** Fit an arbitrary-length user palette to n steps (so effects honour o.palette). */
export function fit(list, n) {
  if (list.length === n) return list.slice();
  return Array.from({ length: n }, (_, i) => list[Math.round((i / Math.max(1, n - 1)) * (list.length - 1))]);
}

// Original example ramps for the bundled effects. Swap for the game's own palette.
export const PAL = {
  ember: ['#1a0b14', '#4a1424', '#8f2a1e', '#d4561c', '#f59a2a', '#ffd76a', '#fff8e0'],
  arcane: ['#0d0a24', '#271a5c', '#4a2fa8', '#7a5af0', '#a99bff', '#dcd6ff', '#ffffff'],
  frost: ['#0a1424', '#173a5e', '#2f6d9e', '#5fb0d8', '#a6e3f2', '#e6fbff', '#ffffff'],
  toxic: ['#0b160c', '#173d1a', '#2d6e26', '#5fa832', '#a6d84a', '#e4f7a0', '#fbffe8'],
  smoke: ['#151318', '#2a2630', '#443e4c', '#6a6372', '#958d9c'],
};

// ---------------------------------------------------------------- Bayer dithering

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bayer = (x, y) => BAYER4[(y & 3) * 4 + (x & 3)];

// ---------------------------------------------------------------- frame + painter

export function createFrame(w, h) {
  return { w, h, color: new Uint8ClampedArray(w * h * 4), light: new Float32Array(w * h * 3), spill: 0 };
}

export function clearFrame(f) {
  f.color.fill(0);
  f.light.fill(0);
  f.spill = 0;
}

/**
 * Painter in effect-local space: (0,0) is the effect origin, x right, y down, 1 unit = 1 px.
 * Directional effects face +x; flip mirrors them. All coordinates are rounded to whole
 * pixels here, so effects may simulate with floats but never draw sub-pixel positions.
 */
export function painter(frame, origin, { flip = false } = {}) {
  const { w, h, color, light } = frame;
  const [ox, oy] = origin;
  // flip mirrors the whole canvas (like an engine flipping a sprite); the pivot becomes w-1-ox.
  const tx = (x) => (flip ? w - 1 - Math.round(ox + x) : Math.round(ox + x));
  const ty = (y) => Math.round(oy + y);
  const inb = (X, Y) => X >= 0 && Y >= 0 && X < w && Y < h;

  const setOpaque = (X, Y, c) => {
    if (!inb(X, Y)) { frame.spill++; return; }
    const i = (Y * w + X) * 4;
    color[i] = c[0]; color[i + 1] = c[1]; color[i + 2] = c[2]; color[i + 3] = 255;
  };
  const over = (X, Y, c, a) => {
    if (a <= 0) return;
    if (!inb(X, Y)) { frame.spill++; return; }
    const i = (Y * w + X) * 4;
    const da = color[i + 3] / 255;
    const oa = a + da * (1 - a);
    for (let k = 0; k < 3; k++) color[i + k] = (c[k] * a + color[i + k] * da * (1 - a)) / oa;
    color[i + 3] = oa * 255;
  };
  const addLight = (X, Y, c, k) => {
    if (k <= 0) return;
    if (!inb(X, Y)) return; // glow spilling off-canvas is expected and harmless
    const i = (Y * w + X) * 3;
    light[i] += (c[0] / 255) * k; light[i + 1] += (c[1] / 255) * k; light[i + 2] += (c[2] / 255) * k;
  };

  const p = {
    w, h, flip,
    /** Opaque pixel. */
    px(x, y, c) { setOpaque(tx(x), ty(y), c); },
    /** Dithered alpha: opaque pixel or nothing, by 4x4 Bayer threshold. For solid things fading out. */
    dot(x, y, c, a = 1) { const X = tx(x), Y = ty(y); if (a >= 1 || a > bayer(X, Y)) setOpaque(X, Y, c); },
    /** True translucency (smoke, vapour, fog). Use instead of a dithered checkerboard for volumes. */
    blend(x, y, c, a) { over(tx(x), ty(y), c, clamp(a)); },
    /** Additive light on one pixel. */
    light(x, y, c, k = 1) { addLight(tx(x), ty(y), c, k); },
    /** Soft additive pool. Softness belongs in light, not in the color buffer. */
    glow(x, y, r, c, k = 0.4) {
      const cx = tx(x), cy = ty(y), R = Math.ceil(r);
      for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
        const d = Math.sqrt(i * i + j * j) / r;
        if (d < 1) addLight(cx + i, cy + j, c, k * (1 - d) * (1 - d));
      }
    },
    /** Filled disc. mode: 'px' opaque, 'dot' dithered alpha, 'blend' translucent. */
    disc(x, y, r, c, a = 1, mode = 'px') {
      const cx = x, cy = y, R = Math.ceil(r);
      for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
        if (i * i + j * j > r * r + r * 0.8) continue; // +r*0.8 = rounder small discs
        if (mode === 'blend') p.blend(cx + i, cy + j, c, a);
        else if (mode === 'dot') p.dot(cx + i, cy + j, c, a);
        else p.px(cx + i, cy + j, c);
      }
    },
    /** Ellipse outline ring, split into far (y<0) / near halves for depth layering. */
    ring(x, y, rx, ry, c, { half = 'all', a = 1, mode = 'px' } = {}) {
      const steps = Math.max(12, Math.ceil((rx + ry) * 4));
      let last = '';
      for (let s = 0; s < steps; s++) {
        const ang = (s / steps) * TAU;
        const yy = Math.sin(ang) * ry;
        if (half === 'far' && yy > 0) continue;
        if (half === 'near' && yy <= 0) continue;
        const X = Math.round(x + Math.cos(ang) * rx), Y = Math.round(y + yy);
        const key = X + ',' + Y;
        if (key === last) continue;
        last = key;
        if (mode === 'blend') p.blend(X, Y, c, a); else if (mode === 'dot') p.dot(X, Y, c, a); else p.px(X, Y, c);
      }
    },
    /** Bresenham line, opaque. Calls fn(x,y,u) instead if given (u = 0..1 along the line). */
    line(x0, y0, x1, y1, c, fn) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      const n = Math.max(dx, -dy) || 1;
      let err = dx + dy, x = x0, y = y0, k = 0;
      for (;;) {
        if (fn) fn(x, y, k / n); else p.px(x, y, c);
        if (x === x1 && y === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x += sx; }
        if (e2 <= dx) { err += dx; y += sy; }
        k++;
      }
    },
  };
  return p;
}

// ---------------------------------------------------------------- particles

/**
 * Minimal particle system. Every particle should be varied (size, speed, delay, life);
 * identical particles read as mechanical. drag gives "fast burst, slow drift".
 */
export class Particles {
  constructor() { this.list = []; }
  add(p) {
    this.list.push({ x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 0, age: 0, life: 1, delay: 0, size: 1, ...p });
  }
  update(dt) {
    for (const q of this.list) {
      if (q.delay > 0) { q.delay -= dt; continue; }
      q.age += dt;
      q.vy += q.g * dt;
      const d = Math.exp(-q.drag * dt);
      q.vx *= d; q.vy *= d;
      q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.floor != null && q.y > q.floor) { q.y = q.floor; q.vy *= -(q.bounce ?? 0.3); q.vx *= 0.6; }
    }
    this.list = this.list.filter((q) => q.age < q.life);
  }
  /** Iterate live particles with u = 0..1 life progress. */
  each(fn) { for (const q of this.list) if (q.delay <= 0) fn(q, q.age / q.life); }
}

// ---------------------------------------------------------------- composite

/**
 * Flatten color+light. bg = [r,g,b] for previews, or null for transparent export, where
 * light on empty pixels becomes coloured alpha (a fallback: additive light is only faithful
 * when the engine draws the light layer with additive blending). lightSteps > 0 posterizes light into hard
 * bands for stricter palettes.
 */
export function composite(frame, bg = null, { lightSteps = 0, minLight = 0.15 } = {}) {
  const { w, h, color, light } = frame;
  const out = new Uint8ClampedArray(w * h * 4);
  const q = (v) => (lightSteps > 0 ? Math.round(clamp(v) * lightSteps) / lightSteps : v);
  for (let i = 0, n = w * h; i < n; i++) {
    const a = color[i * 4 + 3] / 255;
    const L = [q(light[i * 3]) * 255, q(light[i * 3 + 1]) * 255, q(light[i * 3 + 2]) * 255];
    if (bg) {
      for (let k = 0; k < 3; k++) out[i * 4 + k] = color[i * 4 + k] * a + bg[k] * (1 - a) + L[k];
      out[i * 4 + 3] = 255;
    } else {
      // Normal alpha cannot brighten what is behind it, so faint light would only muddy the
      // background. Drop it here; engines that want soft glow should draw sheet-light additively.
      let la = clamp(Math.max(L[0], L[1], L[2]) / 255);
      if (la < minLight) { la = 0; L[0] = L[1] = L[2] = 0; }
      const oa = Math.max(a, la);
      if (oa <= 0) continue;
      for (let k = 0; k < 3; k++) out[i * 4 + k] = (color[i * 4 + k] * a + L[k]) / oa;
      out[i * 4 + 3] = oa * 255;
    }
  }
  return out;
}

/** Light buffer alone as an RGBA image for engines that draw it with additive blending. */
export function lightLayer(frame, { lightSteps = 0 } = {}) {
  const { w, h, light } = frame;
  const out = new Uint8ClampedArray(w * h * 4);
  const q = (v) => (lightSteps > 0 ? Math.round(clamp(v) * lightSteps) / lightSteps : clamp(v));
  for (let i = 0, n = w * h; i < n; i++) {
    out[i * 4] = q(light[i * 3]) * 255; out[i * 4 + 1] = q(light[i * 3 + 1]) * 255; out[i * 4 + 2] = q(light[i * 3 + 2]) * 255;
    out[i * 4 + 3] = 255;
  }
  return out;
}

// ---------------------------------------------------------------- playback

export const SIM_HZ = 120;

/**
 * Render an effect module to frames. Pure effects (export draw) are a function of t only;
 * simulated effects (export create) are stepped at a fixed 120 Hz so motion is identical
 * at any output fps. Returns [{ t, frame }].
 */
export function renderFrames(mod, { seed = 1, palette, flip = false, fps, times } = {}) {
  const meta = mod.meta;
  const [w, h] = meta.size;
  const o = { seed, palette: palette ?? meta.palette, flip, ...(meta.defaults ?? {}) };
  const rate = fps ?? meta.fps ?? 24;
  const n = Math.max(1, Math.round(meta.duration * rate));
  const ts = times ?? Array.from({ length: n }, (_, i) => i / rate);
  const out = [];
  if (mod.create) {
    const sim = mod.create(o);
    let simT = 0;
    const dt = 1 / SIM_HZ;
    for (const t of ts) {
      while (simT + dt / 2 < t) { sim.update(dt); simT += dt; }
      const f = createFrame(w, h);
      sim.draw(painter(f, meta.origin, { flip }), simT);
      out.push({ t, frame: f });
    }
  } else {
    for (const t of ts) {
      const f = createFrame(w, h);
      mod.draw(painter(f, meta.origin, { flip }), t, o);
      out.push({ t, frame: f });
    }
  }
  return out;
}
