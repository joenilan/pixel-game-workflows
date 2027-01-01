# Making Good Pixel-Art Effects with AI Coding Agents

> **A production playbook for hits, sparks, fire, magic, explosions, pickups, weather and transitions, authored as code on the real pixel grid, judged by eye and exported for any engine.** Companion to [REAL_PIXEL_ART.md](REAL_PIXEL_ART.md). The hands-on toolkit lives in [kits/pixel-vfx-lab](../../kits/pixel-vfx-lab/).

An agent asked once for "a pixel-art fireball" produces something that technically moves and looks like a sticker. Good effects come from a loop, not a prompt:

~~~text
one line of art direction
  -> 3-5 genuinely different drafts, as code
  -> render them to images
  -> LOOK at every one (agent and human)
  -> pick one, fix the worst thing, render again
  -> repeat (three rounds minimum; showpieces take more)
  -> mechanical check, export, test in the real game
~~~

The rest of this guide covers how to make each of those steps good.

---

## 1. Why effects should be code

Hand-drawn effect sprites are rigid. Changing timing, size, color or direction means redrawing frames. Code is clay instead:

- **Variations are free.** Seed, palette, direction, intensity and size are parameters, so one fire effect becomes a torch, a campfire and a burning status.
- **Iteration is cheap.** "Make the flash one frame shorter" is a one-line edit, not a redraw.
- **It stays on the grid.** Simulate in floats and round to whole pixels when drawing. The output is real pixel art, not a blurred video.
- **It's reviewable.** Diffs, seeds and validators work the way they do for sprite source (see REAL_PIXEL_ART §12).

The runtime can be anything: a canvas/WebGL renderer, a Godot or Unity shader or particle setup, or **baked sheets** rendered offline and imported like any sprite. Baking is the most portable choice and the default in the lab kit.

Effects are the place where pixel art is **allowed** soft light and partial alpha. That softness must be deliberate and confined to the light layer and translucent volumes (§4). It is not permission to blur the sprite work.

---

## 2. The agent must look at its own work

The single biggest quality lever is that **the agent renders images and opens them**. Claude Code and Codex can both read PNGs. An effect the agent has not looked at is unreviewed, whatever its tests say.

Render a **contact sheet** per effect: every frame laid out in time order. The lab's `contact.png` contains:

1. every frame at **1×** on the game-like backdrop. This answers "does it read at native size?"
2. every frame at **1×** on a light backdrop. This answers "does it survive a bright scene?"
3. sampled frames **zoomed 3–5×**. This is for diagnosing individual pixels.

For each round, write down the single **worst** problem you can see, fix only that, and re-render. Typical worst problems, in rough priority order: silhouette or focal point unclear at 1× → wrong timing (floaty, abrupt pop-off, dead air) → a shape that reads as something else (a crosshair, a moon, a logo) → color or light problems → speckle and stray pixels.

Judge **motion** from consecutive frames, not from samples, and also watch a GIF or the live game. A sheet that looks good can still play badly.

For **drafts**, render all of them into one comparison image (`render.mjs a b c` → `_compare.png`) and pick a direction before polishing any one of them. Drafts must be **genuinely different ideas** (shape language, choreography, palette weight), not the same idea with a different seed.

### Reproduce the defect

Keep the same seed, camera, palette, backdrop and playback speed for a before/after pair. Record the frame or time, anchor and source pixel of the worst defect. For example, `torch / seed 7 / 160 ms / (9, 5) / light layer covers the wick`. Change one thing and replay that instant. Then vary the seed and background to see whether the fix generalizes.

---

## 3. The brief: one line of art direction

Before code, write the effect in one sentence a VFX artist would recognize:

> "Crystals erupt in a ring from the feet outward, a white flash at the center, shards spin off and shatter into glitter that hangs, then falls."

That sentence gives you shapes, an order of events and a focal point. Then fill in the production facts:

| Question | Example |
| --- | --- |
| Gameplay role and how often it plays | player light attack, ~2× per second; must not hide enemies |
| Size on screen in **game pixels** | 48×32 around a 24×32 character |
| Direction, anchor and layer | faces +x; origin at contact point; front of target, behind UI |
| One-shot or loop; duration | one-shot, 0.35 s |
| Palette | the game's "steel" ramp plus its shared hot white |
| What else sells it | 60 ms hit-stop, 1 px shake, the target flashes white for 1 frame and is pushed back 2 px |
| Reference | how a game you admire times a light hit (study it, don't copy its sprites) |

Search the project's existing effects first. **Most requests are an existing effect with different parameters.**

---

## 4. Color and light: the two-buffer model

Draw effects into two layers:

- **Color**: normal-blended pixels. These can be opaque, **dithered alpha** (Bayer threshold: a pixel is either fully drawn or absent) or **truly translucent**.
- **Light**: **additive** RGB added on top. This is where all the softness lives: glow pools, flashes and the halo on every spark.

Hot things look hot because of the light layer, not because of a big orange fill. Rules:

1. **Lines and light, not fills.** A large flat area of saturated color is almost always wrong. Use white-hot cores and edges, tinted middles, and deep color only in shadow and at the cooling end of life.
2. **Palette ramps with hard steps.** Map heat, brightness and age (0..1) to an ordered dark→bright ramp of 5–8 colors **without interpolation**. Cooling sparks walk down the ramp: white → yellow → orange → red → gone.
3. **White is a resource.** Reserve it for the hottest core and the hero frame. If everything is near-white, nothing is.
4. **Light on everything that emits.** Use a big soft pool at low intensity (k ≈ 0.1–0.3), a tight hot one at the core, and a small light on every spark and glint.
5. **Too much glow washes out.** If strong light covers far more area than solid pixels, the effect turns to fog. Cut k and darken the edge steps.
6. **Hue-shift the ramp** the same way as sprite ramps (REAL_PIXEL_ART §6): warmer as it brightens, cooler or more saturated as it darkens. Build ramps from the game's art bible so effects belong to the same world.
7. **Light from one side.** Volumes and debris get a brighter top-left (or whatever the game's light direction is) and a darker base step.

### Dither vs translucency

- **Dithered alpha** is for **solid** things fading out: a ring breaking up, a shard dissolving, an ember winking out. It keeps the pixel look.
- **True translucency** is for **volumes**: smoke, steam, dust, fog, magic mist. A dithered checkerboard where smoke should be is the classic agent mistake.
- Smoke reads best as several **small, separate** puffs that grow, drift, rise and thin out. One large disc reads as a moon.

### Engine blending

Export color and light as **separate sheets**. Draw color with normal blending and light with **additive** blending. A single merged transparent sheet can't reproduce additive light: faint glow at low alpha *darkens or muddies* the background instead of brightening it. The lab drops faint light from the merged fallback for this reason. If the engine or target only accepts one sheet, quantize the light (`--light-steps 3–4`) and accept a harder halo.

---

### Diagnose an opaque rectangle or a disappearing glow

The lab’s [lightLayer exporter](../../kits/pixel-vfx-lab/core/index.mjs) stores intensity in RGB. Even a completely black pixel has alpha 255. On a transparent render target, adding all four channels can fill the alpha of the entire quad. That can look right over the game and fail when you composite the target later.

Try a two-pixel probe with bloom, tone mapping and colour conversions disabled. Start both destination pixels at RGB (0.2, 0.2, 0.2) and alpha 0.4. Add black over one and (0.3, 0.1, 0) over the other. For a pass meant to preserve coverage, expect unchanged black-side output and (0.5, 0.3, 0.2, 0.4) on the lit side. Inspect the target alpha separately.

For that specific pass in Unity, use [separate RGB and alpha blend factors](https://docs.unity3d.com/6000.0/Documentation/Manual/SL-Blend.html) with the default Add operation, `Blend One One, Zero One`. Fade the light by scaling its RGB. Changing only source alpha has no effect with these RGB factors. If the next compositor discards light outside covered pixels, keep the light separate until the final scene pass.

## 5. Motion and choreography

### Phases

Strong effects are a short story, not one event:

~~~text
anticipation  -> charge, gather, wind-up (often on the CHARACTER, before t = 0)
release       -> 1-2 frame HERO frame: biggest silhouette, white-hot, maximal contrast
spread        -> particles, rings, debris leave the focal point fast
hold / linger -> embers, glitter, smoke, scorch, lingering light
decay         -> everything shrinks, cools down the ramp, dithers out, or falls away
end           -> NOTHING drawn at t = duration (one-shots); no seam (loops)
~~~

Build it from **many small events**, each varied in size, speed, delay and life. Twelve identical particles look mechanical. Twelve varied ones with three stragglers look alive.

### Small studies for motion

Use these as experiments when the brief is open. Watch a full cycle at 1× before changing the palette.

| Study | First pass | What to inspect |
| --- | --- | --- |
| Flame | Pin the base to the wick. Bend the tip, split off a tongue and let it disappear as the next one forms. | Step through the loop boundary. The base should stay attached while the upper contour changes. |
| Smoke | Stagger two puffs. Give each a different rise, sideways drift and breakup time. | Hide the glow. Does the outer contour change as the volume disperses? |
| Magic pulse | Gather points toward one anchor, hold briefly, then open a broken ring and let its fragments lag. | Compare the gathering and release silhouettes. Can a viewer tell which phase is active without color? |

For an attached effect, scrub the carrier and the effect together. Mark the emitting socket in each facing and check whether a spark should keep following it or detach into world space. Test a turn during emission. A detached particle should not jump when its former parent flips.

### Timing numbers that usually work

| Effect class | Total | Notes |
| --- | --- | --- |
| Light hit / bullet impact | 0.25–0.5 s | hero frame on frame 0 or 1, gone fast |
| Heavy hit / slam | 0.5–0.9 s | longer hold, debris, ground ring, dust |
| Explosion / big spell | 1–4 s | big effects linger; long smoke and ember decay |
| Pickup / UI feedback | 0.2–0.6 s | snappy pop, clean end, never block input |
| Loops (fire, aura, portal) | 0.5–2 s | 8–16 frames at 10–16 fps is plenty for pixel art |

- **Fast attack, slow release.** Ease out (outQuart/outExpo) for bursts, and use **drag** (exponential velocity decay) for "fast burst, slow drift". Linear motion looks robotic.
- **Frame rate is a style choice.** Pixel effects often read better at **12–15 fps** than at 60, because each frame becomes a deliberate drawing. Simulate at a fixed high rate (the lab uses 120 Hz) and sample at the playback fps, so physics doesn't change with frame rate.
- **Don't pop off.** A one-shot that is still large on its last frame vanishes with a jolt. Make it shrink, cool and dither out first.
- **Gravity and floors.** Debris and sparks that fall should land on the ground line and bounce or die there. They should not fall through the world or off the canvas.

### The body sells the hit

On its own, an effect looks like a sticker. What sells impact is everything around it, and most of that is **game code**:

- **Hit-stop**: freeze the attacker and target for 0.03–0.2 s at contact. Heavier blows get longer freezes. Past ~0.3 s it reads as a stall.
- **Screen shake**: 1–3 game pixels over 0.1–0.2 s, in whole pixels.
- **Target reaction**: a 1–2 frame white or tint flash, push-back, a squash or shiver, a hurt pose.
- **Anticipation on the actor**: a wind-up in the opposite direction to the blow, then a snap to the release pose on the contact frame.
- **Sync from data, not eyeballing.** Export cue times (`cues: [{ t, hitStop, shake }]`) with the effect and let gameplay read them, so effect and game feel can't drift apart.

Review hits with a stand-in character and target in frame, not on an empty background.

### Depth

Ground rings and shockwaves are **flat ellipses** (about 0.4–0.6 height:width for a 3/4 view). Split them into a **far half** drawn behind the character and a **near half** in front. Ground effects stand on y = 0, and a little scorch can sit below as perspective.

---

## 6. Seamless loops

Write loops as **pure functions of time** (`frame = f(t)`). Don't run a simulation and hope it wraps.

- Use `phase = t / duration` (0..1), and drive everything from it.
- Every periodic term must complete a **whole number of cycles** per loop: `sin(phase * TAU * n)` with integer n, orbits of whole revolutions, particles that each rise k whole times.
- Scrolling noise must tile. Use noise periodic in the scroll axis, and scroll exactly a whole number of periods. A scale factor like `* 0.9` on the scroll silently breaks the seam.
- Check the seam numerically: the change from the last frame to the first should be similar to a normal frame-to-frame change. Also check it by eye, by watching a few cycles.

---

## 7. Readability at native size

- **One focal point.** If the eye doesn't know where to look at 1×, the effect is mush.
- **Bigger, simpler shapes and fewer colors** beat detail. Effects are seen for a fraction of a second.
- **No speckle**: lone noise pixels inside shapes read as dirt. Threshold noise less, quantize it, and don't put noise on small shapes. Isolated pixels are fine when they **mean** something: a spark, a glint, an ember.
- **Shape language matters.** Check every frame for unintended reads: a ring plus a cross is a crosshair, a big round grey puff is a moon, and symmetrical bursts can look like logos or flowers.
- **Same pixel density as the world.** An effect drawn at a finer grid than the sprites, or scaled non-integer in the engine, breaks the art style. Don't rotate rendered pixel sprites freely, because rotation makes jaggies. Draw the rotation in code on the grid, or author a limited set of angles.
- **Test it in context**: on real level backgrounds (dark *and* bright), over the actual characters, with several effects firing at once, at the real camera zoom.

### Stress-test a crowded scene

Render the same moment with the effect off, color only, and color plus light. Repeat over bright ground and shadow. Then trigger several instances both together and slightly staggered. At normal speed, ask which actor started the action, where it lands and which nearby silhouettes or labels disappear. Recheck with camera shake disabled.

If color alone hides the actor, open space in the shape or change layer order. If only the combined view fails, reduce the light footprint or cap overlapping brightness. Keep important timing and location cues legible in the reduced-effects setting. In a shared simulation, local shake and visual holds must not change the authoritative clock.

---

### Keep the hit readable with reduced effects

Try a second version of the impact with shake, white flashes and additive light off. Keep the direction of the sparks, a brief change of silhouette and the contact sound. Mute the audio and check that a player can still tell where the hit landed. Preserve the warning shape and timing for incoming attacks in both modes.

Review the combined screen during the fastest repeat attack with several players. A single safe-looking spark can combine with damage overlays and other players' flashes. For web content, [WCAG 2.3.1](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html) covers flash frequency, area and saturated red. A conservative starting point is to avoid more than three flashes in any sliding second across the whole view. Check captures with a flash analysis tool before claiming conformance. An optional reduced mode alone cannot establish that the default is safe.

### Check the impact point after flipping

Render the lab's spark in both directions. Its 80-pixel canvas places contact at (26, 30). The mirrored version should land at (53, 30). Overlay a crosshair at the exported pivot on both sheets. If the spark shifts 27 pixels, look for a stale pivot or a second flip in the engine. See the [animation exercise](PIXEL_ANIMATION.md) for handling skipped frames.

---

## 8. Symptom → fix table

Use this every round. Find the symptom, apply the fix and re-render.

| Symptom | Fix |
| --- | --- |
| Mush at 1× | fewer colors, one focal point, bigger and clearer silhouette, remove secondary layers until it reads |
| Floaty, no punch | fast in / slow out easing, a 1–2 frame white hero frame, shorter total time, add hit-stop and shake in game |
| Stiff or mechanical | vary every particle (size, speed, delay, life), add secondary motion (sparks, smoke, debris, stragglers) |
| Washed out / foggy | less glow (k 0.1–0.5), darker edge steps, white only in the core, more solid structure |
| Flat | one-sided light (bright top-left, dark base step), a darker ramp step at the bottom, a far/near split on rings |
| Smooth gradients, "vector" look | hard ramp steps in the color layer; softness only in light and translucent volumes |
| Checkerboard where smoke should be | true translucency, several small puffs, lit on top |
| Smoke blob dominates | smaller, separate puffs; lower alpha; shorter life; drift with the motion |
| Speckle / noise dirt | threshold noise less, quantize, no noise on small shapes, remove orphan pixels that mean nothing |
| Reads as the wrong thing (crosshair, moon, logo) | change timing so the shapes don't overlap, break symmetry, change one shape |
| One-shot pops off at the end | shrink / cool / dither out before t = duration |
| Dead air at the end | shorten duration, or decay earlier; the tail should still carry something (embers, light) |
| Loop hitches when it wraps | pure f(t), integer cycles, tiling noise scrolled whole periods |
| Spills off the canvas | grow the canvas, move the origin, give falling things a floor, kill out-of-range particles |
| Muddy halo in engine | export separate light sheet and draw it additive; or quantize light |
| Great effect, weightless hit | hit-stop, shake, target flash and push-back, actor wind-up and release pose, synced by cue data |
| Looks like a different game's effect | change shape language and palette; take from your own references, don't trace |

---

## 9. Mechanical checks (necessary, not sufficient)

Automate what a computer can catch. The lab's `check.mjs` does this:

- **contract**: size, origin, duration, description, palette honoured, reserved options
- **determinism**: same seed → identical frames, with no `Math.random` / `Date`
- **draws something**, and frame 0 is not empty for contact effects (no dead lead-in)
- **one-shots end empty**; **loops close** (seam vs typical frame change)
- **spill** outside the canvas, across several seeds
- **tiny palette** (4 colors) doesn't crash or produce undefined colors
- **info**: opaque color count vs palette, isolated-pixel count, glow-to-structure ratio, ms/frame

The checks pass long before the effect is good. **Taste comes from looking** (§2), from the human's references, and from comparing against effects you already know are good (§10).

---

## 10. References and benchmarking

- **Benchmark side by side.** Put your effect next to a strong reference effect at the **same size on screen**. If the reference has more detail, light or life at that size, yours isn't done.
- **Build taste from references.** Study film VFX, games you admire, photography of real fire, sparks, water and smoke, and animation timing. Play games "with a student's eye" and note frame counts, holds and hit-stop.
- **Learn from open code.** MIT effect libraries (for example [pixelfx](https://github.com/patch-gg/pixelfx) and the [Sprite Fusion effects](https://www.spritefusion.com/pixel-art-vfx)) are good for studying technique and can be adapted under their licenses, with credit.
- **Never recreate another game's specific effects, characters, sprites or logos.** Generic motifs (a fireball, a slash, a heal ring) are fine. Copying a recognizable design is not.

For additional small motion studies, see [Pixeli on fire, smoke and magic](https://pixeli.pebbly.space/knowledge/rules/80-vfx-fire-smoke-magic). For a library of short visual lessons, see [Pedro Medeiros's Pixel Art Tutorials](https://saint11.art/blog/pixel-art-tutorials/). Treat their frame counts and palettes as examples. Use the game's own timing, scale and art direction.

---

## 11. Working with the human

The human sets the quality bar. The agent's job is to make iterating fast enough that a high bar is affordable.

Good requests to give an agent:

- "Make five takes on a coin-pickup sparkle and show me the best two."
- "This hit feels floaty. Make it punchier."
- "Same fireball, but it should feel heavier and dirtier, like it's burning oil."
- "The ring reads as a target reticle in frame 2. Fix that without losing the ring."

Good agent behavior:

- Show contact sheets or GIFs, and say what changed and why in one line per round.
- Ask specific questions: "Does the hold feel too long? What would make the timing feel more balanced?"
- Never call an effect approved, final or integrated because checks passed. Say "ready for your review" until the human has actually seen it in the game.
- Delete drafts that weren't chosen, and keep the source of the one that was.

---

## 12. Agent task contract for effects

1. Read the game's art bible, palette ramps, pixel density, camera zoom, engine blending options and existing effects.
2. Write the one-line art direction and fill in the brief table (§3). Check whether an existing effect plus new parameters already solves it.
3. Make **3–5 different drafts** when the direction is open. Render them into one comparison image and **look** at it. Choose one, or ask the human to.
4. Run review rounds: render → open the contact sheet → name the worst problem → fix → repeat. **Three rounds minimum.**
5. Add the surrounding game feel as data: hit-stop, shake, target reaction, and actor anticipation where relevant.
6. Run mechanical checks until clean. Try a second palette and seed to prove the parameters work.
7. Export lossless sheets (color + additive light, or merged fallback) with JSON timing, pivot and cues.
8. Test in the actual game, at real zoom, on real backgrounds, with real characters and several effects at once.
9. Report honestly: what you looked at, what is still weak, and that human review in-game is pending.

**Don't** generate dozens of effects from an unreviewed first draft, ship anything the agent hasn't looked at, or treat a passing check as sign-off.

---

## Credits

This guide adapts the method in Hugo Duprez's [How to make good pixel art effects with Claude](https://www.spritefusion.com/blog/how-to-make-good-pixel-art-effects-with-claude) (Sprite Fusion, 2026) and the authoring contract in Patch's MIT-licensed [pixelfx](https://github.com/patch-gg/pixelfx): effects as code, drafts rendered and looked at, the two-buffer color/light model, phased choreography, acted hits and the symptom→fix approach. The wording, the additions and the lab kit are original to this repository.
