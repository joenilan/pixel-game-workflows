# pixel-vfx-lab

A small, dependency-free (Node 18+) lab for writing **pixel-art effects as code**, rendering them into images an agent can open and judge, and exporting engine-ready sheets. It is the hands-on companion to [docs/agent-guides/PIXEL_ART_VFX.md](../../docs/agent-guides/PIXEL_ART_VFX.md).

The point of this kit is the **render → look → fix** loop. Coding agents (Claude Code, Codex, etc.) can read PNGs, so `contact.png` gives them a way to look at the effect. Use it every round.

Run these commands from `kits/pixel-vfx-lab`. Effect modules are executable JavaScript. Review any third-party module before loading it. Choose a fresh output folder for each draft you want to keep.

~~~sh
node tools/new.mjs arcane/blink-out --drafts 3   # three starting drafts from the contract template
node tools/render.mjs arcane/blink-out-a arcane/blink-out-b arcane/blink-out-c   # + records/_compare.png
node tools/render.mjs impacts/spark-hit --zoom 4 --gif   # contact sheet, sheets, json, gif
node tools/check.mjs --all                       # mechanical checks
node --test tools/export.test.mjs                # timing and mirrored pivots
~~~

## What you get per effect (`records/<id>/`, git-ignored)

| File | Use |
| --- | --- |
| `contact.png` | **Look at this.** Row 1 = every frame at 1× on the effect's backdrop, row 2 = 1× on a light backdrop, then sampled frames zoomed. |
| `anim.gif` | Motion review for humans, 4× (requires ffmpeg). Agents should judge motion from consecutive frames in `contact.png`. |
| `sheet.png` | Transparent merged sheet. Fallback only: faint additive light is dropped, because normal alpha cannot brighten what's behind it. |
| `sheet-color.png` + `sheet-light.png` | **Preferred engine import**: draw color with normal blending, then light with **additive** blending (black = no light). |
| `sheet.json` | Aseprite-style array JSON (frame rects, durations) plus `meta.pixelvfx` (fps, loop, pivot, seed, cues). |

Import sheets with nearest-neighbour filtering, no mipmaps and no lossy compression. Play them at `meta.pixelvfx.fps`. `cues` holds timing data for game code to sync to (for example `hitStop` and camera `shake` at the contact frame), so the effect and gameplay can't drift apart.

The pivot uses zero-based pixel coordinates. With `--flip`, the sheet and pivot are already mirrored. Choose a rate where duration × fps is a whole number of frames. JSON holds use differences of rounded boundaries, so the twelve torch frames total 1,000 ms. For importers that ignore custom metadata, read the frame durations directly and wire up the cues separately.

## Rebuild the previews

~~~sh
node tools/render.mjs fire/torch --zoom 5 --cols 12 --gif
node tools/render.mjs impacts/spark-hit --zoom 4 --cols 8 --gif
node tools/render.mjs fire/torch --palette frost --out records/frost
~~~

Compare the resulting contact sheets with [the previews](previews/). The frost example makes the pale-background test especially useful. The white center loses contrast there. Check the blue edge before increasing the glow.

## The effect contract

- `fx/<category>/<name>.mjs` exports `meta` and **either**:
  - `create(o)` → `{ update(dt), draw(p) }`: a **simulated** effect (impacts, explosions, debris). It is stepped at a fixed 120 Hz, so motion is the same at any output fps.
  - `draw(p, t, o)`: a **pure** effect. Each frame is a function of `t` only. Use this for loops, so the seam can be made exact.
- Local space: `(0,0)` = `meta.origin`, x right, y down, 1 unit = 1 px. Directional effects face **+x**. Ground effects stand on `y = 0`. `--flip` mirrors the whole canvas, the way an engine flips a sprite.
- One-shots must draw **nothing at t = duration**. Loops must close with no seam: every motion term completes a whole number of cycles.
- Deterministic: no `Math.random` / `Date`. Use `rng(o.seed)` or `hash()`.
- Honour `o.palette`: an ordered dark→bright ramp, fitted with `fit(o.palette, n)`. Try `--palette frost` to prove a palette swap works.

Painter (`p`): `px` opaque · `dot` Bayer-dithered alpha (solid things fading) · `blend` true translucency (smoke/vapour) · `light` / `glow` additive · `disc` · `ring` (with `half: 'far'|'near'` for depth) · `line`. Everything rounds to whole pixels; simulate in floats, draw on the grid.

## Bundled examples

Both effects are original and were made here with the loop described above. Each went through three rounds of review:

- `impacts/spark-hit`: simulated one-shot. A 2-frame white hero flash, a directional spark spray that cools along its ramp, a delayed dithered shock ring, embers bouncing on a floor line and small translucent smoke puffs. It ends empty at 0.5 s and carries a `hitStop` cue.
- `fire/torch`: pure loop. Hard-stepped heat ramp over tiling noise that scrolls exactly one or more whole periods per loop, tongues split by row offsets, embers on integer cycles and a flicker built from integer-frequency sines.

`previews/` holds their reviewed contact sheets and GIFs as evidence, including a frost palette swap. These are examples of the method, not approved art for any particular game.

## Porting to an engine

To port to an engine instead of exporting sheets, keep the ideas, not the code. Use two buffers (color plus additive light), hard palette-ramp lookups, 4×4 Bayer thresholds for dithered alpha, true alpha for volumes, fixed-step simulation, seeded randomness and whole-pixel rounding at draw time. Render the JS version and the port side by side to confirm they match.

## Credits

The method (effects as code, many drafts, render and look, a two-buffer color/light model, a symptom→fix discipline) is adapted from Hugo Duprez's [How to make good pixel art effects with Claude](https://www.spritefusion.com/blog/how-to-make-good-pixel-art-effects-with-claude) and Patch's MIT-licensed [pixelfx](https://github.com/patch-gg/pixelfx). This kit's code and effects are written from scratch. If your project is JavaScript/canvas, using pixelfx directly (244 effects plus an acting character) is often the better choice. This kit exists to be small, engine-neutral and easy for any agent to adapt.
