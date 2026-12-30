// Spark hit: a melee/bullet contact. Original example effect for pixel-vfx-lab.
// Phases: hero flash (2 frames) -> spark spray + shock ring -> embers fall -> smoke decays to nothing.
import { Particles, rng, ramp, fit, PAL, ease, span, TAU, hex } from '../../core/index.mjs';

export const meta = {
  name: 'spark hit',
  desc: 'Snappy contact flash with a directional spark spray, shock ring, falling embers and a short smoke puff.',
  tags: ['impact', 'hit', 'melee', 'bullet', 'sparks'],
  size: [80, 56],
  origin: [26, 30], // contact point; sparks spray toward +x (away from the attacker)
  duration: 0.5,
  fps: 24,
  loop: false,
  bg: 'dark',
  palette: PAL.ember,
  // Game-side sync data: freeze the game for `hitStop` s and shake the camera `shake` px at t.
  cues: [{ t: 0, type: 'contact', hitStop: 0.07, shake: 2, shakeTime: 0.12 }],
};

export function create(o) {
  const r = rng(o.seed);
  const pal = ramp(fit(o.palette, 7));
  const smokeR = ramp(PAL.smoke);
  const WHITE = hex('#ffffff');
  const sparks = new Particles(), embers = new Particles(), smoke = new Particles();

  // Spray: cone toward +x, a few strays backwards. Every spark varies speed, life, length.
  const N = r.int(16, 20);
  for (let i = 0; i < N; i++) {
    const back = i < 2;
    const ang = (back ? Math.PI : 0) + r.range(-0.95, 0.95) * (back ? 0.5 : 1) - 0.25;
    const sp = r.range(110, 330) * (back ? 0.5 : 1);
    sparks.add({ vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g: 260, drag: r.range(5, 9), life: r.range(0.16, 0.36), len: r.range(0.035, 0.05), floor: 18, bounce: 0.25 });
  }
  for (let i = 0; i < 6; i++) {
    const ang = r.range(-1.6, 0.6);
    const sp = r.range(30, 90);
    embers.add({ vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 20, g: 140, drag: 2.5, life: r.range(0.35, 0.55), delay: r.range(0.02, 0.08), floor: 18, bounce: 0.35, ph: r.range(0, TAU) });
  }
  // Small separate puffs that drift with the spray and rise; never one big blob.
  for (let i = 0; i < 4; i++) {
    smoke.add({ x: r.range(0, 5), y: r.range(-3, 2), vx: r.range(10, 34), vy: r.range(-30, -12), drag: 3.5, life: r.range(0.28, 0.42), delay: 0.04 + i * 0.025, size: r.range(1.4, 2.4) });
  }

  let t = 0;
  return {
    update(dt) { t += dt; sparks.update(dt); embers.update(dt); smoke.update(dt); },
    draw(p) {
      // Smoke first (behind): truly translucent, grows and thins, never a checkerboard.
      smoke.each((q, u) => {
        const rad = q.size * (1 + 1.2 * ease.outCubic(u));
        const a = 0.4 * (1 - u) * (1 - u);
        p.disc(q.x, q.y, rad, smokeR(0.45 + 0.3 * (1 - u)), a, 'blend');
        p.disc(q.x - 1, q.y - 1, rad * 0.55, smokeR(0.85), a * 0.6, 'blend'); // lit from top-left
      });

      // Hero frames: a hard white star for ~2 frames, then a shrinking hot core.
      const flash = 1 - span(t, 0, 0.09);
      if (flash > 0) {
        const L = Math.round(3 + 9 * ease.outQuad(flash)), l2 = Math.round(L * 0.55);
        for (let i = -L; i <= L; i++) {
          const c = Math.abs(i) < L * 0.4 ? WHITE : pal(0.85);
          p.px(i, 0, c);
          if (Math.abs(i) <= l2) p.px(0, i, c);
        }
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (Math.abs(i) + Math.abs(j) < 2) p.px(i, j, WHITE);
        if (flash > 0.4) { p.px(2, -2, WHITE); p.px(-2, 2, WHITE); p.px(2, 2, pal(0.85)); p.px(-2, -2, pal(0.85)); }
      }
      p.glow(0, 0, 18, pal(0.7), 0.55 * (1 - span(t, 0, 0.3)) ** 2);
      p.glow(0, 0, 6, WHITE, 0.8 * flash);

      // Shock ring: thin, fast, breaks up via dithered alpha before it can linger.
      const ru = span(t, 0.075, 0.2);
      if (ru > 0 && ru < 1) {
        const rr = 8 + 10 * ease.outQuart(ru);
        p.ring(0, 0, rr, rr * 0.8, pal(0.9 - 0.4 * ru), { a: 1 - ru, mode: 'dot' });
      }

      // Sparks: streaks drawn back along velocity, cooling white -> yellow -> orange -> red.
      sparks.each((q, u) => {
        const x1 = q.x - q.vx * q.len, y1 = q.y - q.vy * q.len;
        const head = pal(1 - 0.7 * u), tail = pal(0.72 - 0.55 * u);
        p.line(x1, y1, q.x, q.y, tail);
        p.px(q.x, q.y, head); // one bright leading pixel keeps the streak continuous
        p.light(q.x, q.y, head, 0.5 * (1 - u));
      });

      // Embers: single pixels that flicker and bounce on the floor line, then wink out.
      embers.each((q, u) => {
        const on = Math.sin(q.ph + q.age * 40) > -0.3 || u < 0.4;
        if (!on) return;
        p.dot(q.x, q.y, pal(0.75 - 0.45 * u), 1.2 - u);
        p.light(q.x, q.y, pal(0.7), 0.25 * (1 - u));
      });
    },
  };
}
