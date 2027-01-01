# Creating Real Pixel Art with AI Coding Agents

> **A universal production playbook for creating, editing, animating, validating, and exporting real source-resolution pixel art.** Applicable to Phaser, Godot, Unity, custom engines, and tools that produce pixel graphics.
>
> For effects (hits, sparks, fire, magic, explosions, pickups, weather, transitions), also read [PIXEL_ART_VFX.md](PIXEL_ART_VFX.md).

A prompt asking an image model for a "32×32 pixel-art warrior" often produces an attractive *picture of pixel art* rather than a usable 32×32 sprite. The output may contain fake pixel blocks, antialiasing, hundreds of colors, disconnected clusters, and faces or equipment that change across animation frames.

AI coding agents can do something more useful: work on **the actual source-pixel grid** with deliberate palettes, structured shapes, anchors, animation frames, validators, and revision-friendly files.

This is not a prohibition on AI-generated concept art. Concept art can inspire silhouettes, costumes, creatures, or scene mood. The essential rule is that **production pixel sprites are deliberately authored at their native resolution**, not made by downsizing a high-resolution illustration and calling the result pixel art.

## The workflow at a glance

~~~text
Inspect the game and its existing art
  ↓
Record the existing style and the exact problem to fix (§11) before changing a design
  ↓
Choose source pixel size, palette and data representation
  ↓
Choose one-shot or exploratory work (§11) before drawing
  ↓
Author and inspect one sprite. In one-shot mode correct visible conflicts in place and recheck. In exploration compare revisions.
  ↓
Validate structure and review at actual gameplay size
  ↓
Refine anatomy, clusters, value, lighting and outline
  ↓
Author required facings and consistent animation
  ↓
Test actors on real terrain, with other actors
  ↓
Export lossless frames / spritesheet / atlas / engine assets
  ↓
Integrate, review, version and iterate
~~~

**Editable source and runtime export are different artifacts.** A text grid, indexed PNG, structured data file or editor-native document may be the source of truth. A PNG spritesheet or texture atlas may be the delivery format. The engine does not need to know how the source art was authored.

---

## 1. Research the actual project

An art pipeline should serve the game, not impose universal sprite dimensions or a borrowed visual style.

Before creating art, audit:

- **Game context:** genre, mood, camera perspective and distance, speed, interaction affordances and combat readability.
- **Presentation:** logical resolution, scale, viewport, expected number of simultaneous actors, background contrast and visual noise.
- **Rendering:** engine/version, texture import options, camera zoom, frame sizing, high-DPI behavior, filtering, mipmaps, pixel snapping.
- **Existing assets:** which art is already strong; where silhouettes, colors, details, or frame-to-frame anatomy fail.
- **Gameplay data:** entity bounds, pivots, collision vs presentation footprints, directions, equipment, effects, animation states.
- **Authoring ecosystem:** human pixel editors, data formats, tests, existing build and pack scripts, asset licenses, source control.

Sort existing art into **keep / refine / replace / concept reference only**. Do not delete useful character or creature concepts simply because the current PNG implementation is poor. Reconstruct the concept on a real pixel grid.

### Create a project art bible

Write a permanent, versioned document defining:

- Source-resolution bands by entity family and UI scale.
- Art-pixel density relative to the world; whether sprites share a consistent density.
- Proportions, silhouettes, poses and the amount of detail that survives gameplay scale.
- Lighting direction, value hierarchy, material ramps and palette rules.
- Outline convention (full, selective, colored, none) and shadow treatment.
- Directions, symmetry rules and modular equipment constraints.
- Animation vocabulary, timing, anchors and origin/pivot conventions.
- Tile and environment standards; particles and alpha exceptions.
- Source-of-truth format, review gates, validator, exporter, names and paths.

The game-specific art bible **overrides** the illustrative resolutions and palettes in this guide.

---

## 2. Author real pixels, not simulated pixels

"One source pixel = one intentional decision" is the useful model.

That intention can be expressed through a human pixel editor, indexed image, coordinates, code-drawn clusters, or a compact symbolic grid. It does **not** require placing each pixel by hand.

For example, this is an indexed bitmap represented as text:

~~~text
............
....oooo....
...obbbbo...
..osbbbsl...
..obbbblo...
...obbbbo...
....o..o....
............
~~~

~~~text
. = transparent   o = outline   s = shadow
b = body          l = highlight
~~~

Each character represents exactly **one source pixel**, not a printed ASCII glyph. A coding agent can change exact coordinates, compare frame rows, or test palette membership.

Other useful source representations:

- **Indexed PNG:** pixel editor remains canonical; separate JSON holds pivots, metadata and animation mappings.
- **Integer matrix:** grid entries hold palette indices, useful in scripts and tests.
- **Coordinate primitives:** deliberate pixel/line/rect/mask operations generate a grid.
- **Layered parts:** body, clothing, hair, face and equipment each contain pixel data.
- **Hybrid:** source PNGs and structured metadata with export and validation tools.

Choose based on editability, deterministic reproduction, automated validation, code review and human usability. **Text grids are not mandatory.** A native editor file may be the best source format for art-heavy teams.

### Controlled palette vocabulary

Use symbols or indices to refer to semantic palette roles rather than inventing a random RGB color for each pixel. Material families can include skin, hair, cloth, stone, metal, leather, bone, fur, foliage and magic. Not everything must use one universal palette, but colors must have purpose and repeatable ownership.

### Source quality gate

Inspect source files for:

- exact integer dimensions and coordinates
- known palette symbols/indices and alpha
- intentional transparency
- reproducible output
- no incidental antialiased edge pixels
- no unwanted palette noise
- no damage from source conversion or resize

---

## 3. Select source sizes by gameplay readability

There is no universal correct character size. Experiment with small objects at 8×8–16×16; small creatures at 16×16–24×24; characters around 16×24, 24×32 or 32×48; and larger creatures at 48×48–96×96 when the game calls for that level of detail. These are **examples, not standards**.

Proof must come from real gameplay scale. A character may look perfect enlarged ten times and be unreadable at the intended camera zoom.

Differentiate:

- **Source dimensions:** the actual editable pixel grid.
- **Presentation bounds:** occupied artwork, including horns, weapon and tails.
- **Collision bounds:** authoritative physics/gameplay geometry.
- **Ground contact and visual center:** meaningful pivot/position anchors.

Do not stretch a tiny animal to fill the same displayed box as a giant animal. Maintain intentional world pixel density. When mixing asset families with different density, document why.

---

## 4. Silhouette before detail

Begin with a flat-color silhouette. Does the viewer recognize the entity class, pose or role?

Humanoid identity comes from head-to-body ratio, width, posture, hair, hats, helmets, cloaks, shoulders, weapons, shields, backpacks and clear leg separation. Creature identity comes from necks, ears, horns, number and placement of legs, body mass, spine, tail, wings, claws and posture.

**Different species must not be the same body with a new color.** Compare silhouettes directly in black/white. Distinctive features need enough actual pixels to read at normal size.

### Negative space is part of the drawing

Transparent gaps can separate an arm from the torso, legs from each other, a weapon from a body, wings from a creature or horns from its head. The goal is not to fill every available pixel.

### Detail hierarchy

At small scales, prioritize:

1. silhouette and posture
2. proportions and major body masses
3. recognizable head and equipment
4. value hierarchy and palette
5. important shading clusters
6. secondary accessories
7. tiny details only when they survive native size

When a sprite looks bad, ask whether shape and proportion are failing **before adding pixels**.

---

## 5. Pixel clusters, curves and contour rules

### Clusters

Pixel art usually reads best in purposeful connected shapes. Treat a 2×3 highlight patch as a highlight on form, not six unrelated bright pixels. An isolated pixel is appropriate when it communicates an eye, spark, sharp point or deliberate texture; scattered noise is not.

### Jaggies and stair stepping

Curves and diagonals use deliberately chosen runs and steps. Inspect the rhythm of 1-, 2-, and 3-pixel segments rather than accepting accidental uneven edges from a vector-to-raster conversion.

### Banding

Unnecessary parallel stair-step borders between outlines and shadows can make a sprite feel striped or stiff. Rework neighboring lines if their alignment harms the form.

### Outlines

Choose a project-wide approach: solid contour, colored contour, shadow-side selection, internal dividers, no contour, or a hybrid. If outlining is used, avoid disconnected outline fragments, generic excessively thick black rims and equally strong outlines around every internal detail.

Connected outlines can be automatically checked. **Authored selective outlines** can produce better creature shapes than blindly wrapping a one-pixel ring around every filled cell.

### Dithering

Use deliberately for material texture or limited-palette transitions. Unnecessary dithering can produce high-frequency noise and compete with silhouettes.

### Pillow shading

Do not darken every sprite around the edges and lighten it toward the center by default. Shading should describe material, form and light direction.

---

## 6. Palette and lighting discipline

Choose a consistent light direction appropriate to the view. A material ramp often begins with **shadow / base / highlight**, with more steps only when useful.

Hue shifting can make a controlled palette rich: highlights may become warmer, shadows cooler, or a green material may move toward yellow-green light and blue-green shade. Do not simply multiply RGB components for every shadow.

Use shared material vocabulary while permitting distinct families, species and areas to own appropriate variations.

### Value test

Preview sprites in grayscale. Hair vs face, weapon vs body, leg vs ground and wing vs torso must remain distinguishable by value or controlled outline, not hue alone.

### Transparency and effects

Normal sprite edges generally use hard, non-antialiased alpha. Smoke, light, fog, fire, particles or magic may intentionally use partial alpha when the art bible allows it. Make those exceptions explicit rather than accidentally softening ordinary sprites.

The effects guide ([PIXEL_ART_VFX.md](PIXEL_ART_VFX.md) §4) formalizes this as two layers: a **color** layer (opaque, Bayer-dithered or truly translucent pixels) and an additive **light** layer that holds all the softness.

### Shadows

Choose whether entity shadows are hard ellipses, blob shapes, directional pixel forms, or omitted. Avoid accidental blur beneath crisp sprites unless intentionally part of the style.

---

## 7. Multi-facing design and mirroring

Determine whether the game needs 1, 2, 4 or 8 directions. Do not author extra directions by habit; do not show side-profile anatomy when the camera demands a front or back pose.

Mirroring works for symmetric forms. It can break swords, shields, scabbards, hair, scars, missing eyes, backpacks and one-sided armor. Use **mirrored base + authored asymmetry correction** where appropriate.

Make sure every facing preserves the same identity, head/body proportions, equipment vocabulary, pixel density and grounding.

### Turn in place, then compare the same instant

Lock the ground anchor to a crosshair and cycle through the required directions without advancing time. Watch the soles, crown and shoulder line. If the figure hops on a turn, compare the source anchors before redrawing the pose.

Then play all directions side by side on one clock. Pause at the same **event** in each view, such as left-foot contact. With different frame counts or holds, match the event or elapsed fraction of the cycle instead of matching frame numbers. Compare head lift, arm swing and which shoulder is nearer the viewer.

For a quick equipment check, attach a bright test mitten to the character's left hand and a pack to its back. Turn and step through the cycle. The mitten stays on the anatomical left even when that hand changes screen side. Check the pack's draw order from front and back, including frames where a limb passes behind the torso.

---

## 8. Anchors, body families and modular assembly

For characters with equipment or customization, define stable metadata:

~~~text
groundContact
visualCenter
head
chest
waist
leftHand
rightHand
leftFoot
rightFoot
back
weaponFront
weaponBehind
effectOrigin
~~~

Anchors may be per frame. Rendering size and collision rules remain separate.

Possible part order:

~~~text
back equipment
back hair
rear arm
base body
face
lower
torso
arms
boots
front hair
accessory
front hand
front weapon
foreground effect
~~~

Avoid using arbitrary overlays that float off masks. A modular system should enforce compatible body families, layer order, approved edit masks, palettes, anchors and animation alignment.

Different humanoid families might be compact, tall, broad, heavy, robed, armored, elderly or nonhuman. They can share the pipeline without being forced into one silhouette.

### Bounded creature families

A quadruped, biped, avian, serpent, slime, insectoid, undead, construct or other family may share animation vocabulary, bounds, palette channels and anchor conventions. Species must still remain recognizable. Variations should be authored slots such as ears, horns, markings, tail, coat or modest proportions—not unrestricted random bitmap mutation.

If appearance is procedurally selected, derive it from a stable identity/seed with a versioned curated option set. Never reroll colors or markings every render.

---

## 9. Animation: static art first

Try the [parcel handoff exercise](PIXEL_ANIMATION.md) for a complete timing chart, an Aseprite export and a Godot playback check.

Approval order:

~~~text
silhouette -> one primary idle pose -> four/other required facings
          -> idle -> locomotion -> actions -> equipment variations -> polish
~~~

Do not animate rejected artwork.

### Animate anatomy

A walk should change feet, limbs, torso, arms or the species-appropriate moving parts rather than sliding a rigid sprite. A wolf, spider, bird, slime and humanoid need different locomotion ideas.

### Preserve identity

Avoid independently regenerating every animation frame. It causes palette drift, changing anatomy, inconsistent armor, flickering outlines and shifting weapons.

Keep consistent source dimensions where required, anchor relationships, major cluster masses, palette and appearance. Intentional deformation and smear frames are exceptions with a purpose.

### Timing

Two to four well-timed frames can be superior to a larger set of weak frames. Plan anticipation, contact, holds, recovery and follow-through. Tiny idle movement can use *subpixel animation*: reshaping clusters to suggest motion smaller than one full source pixel without moving the whole bitmap fractionally.

### Check foot contact at the actual game speed

Draw a mark on the ground under the planted foot. Play one stride over scrolling terrain at game speed, then step through the contact poses. The foot and mark should stay together while the foot bears weight. Check the pass pose too, when the moving leg crosses the planted one.

For a side view, the expected ground travel between two drawings is `speed in source px/s × elapsed seconds`. At 80 px/s an 80 ms hold covers 6.4 pixels. Carry fractional travel forward and round the accumulated position for display. Compare the foot's opposing displacement over the planted interval. If the pose cannot cover that distance, adjust timing or stride and retest. Use projected ground travel for an angled view. Test stopping against a wall as well as moving freely.

For a four-legged creature, sketch a row per paw and a column per pose. Mark which paws carry weight and which are swinging. Check the contact order against a reference for the intended gait. Watch the torso shift over the supporting legs before adding secondary motion. Reuse the chart to find a missing contact or accidental airborne frame.

### Frame churn

A diagnostic may count pixels changed between neighboring frames. Suspiciously high churn during an idle loop may reveal accidental redraws. It is not a hard artistic threshold: attacks, transformations and particles may legitimately change substantially.

---

## 10. Environment, tiles and UI belong to the same game

Apply pixel discipline beyond characters:

- Tile sizes, transitions, edges, corners, autotiling and Wang/mask conventions.
- Terrain variation designed to reduce repetitive patterns without scattershot noise.
- Rocks, foliage, trees, buildings, furniture, roads, walls, water and resource nodes.
- Icon and UI pixel density, value hierarchy and contrast.
- Pixel-aligned weather, effects, particles and shadows when the project calls for them (see [PIXEL_ART_VFX.md](PIXEL_ART_VFX.md)).

Generated environments should use **authored shape grammars and palette rules**, not just random pixels. Large-scale procedural layouts can coexist with carefully authored local art recipes.

### Review a collection without losing track of the brief

Before a catalogue pass, make one row per product with separate columns for artwork, controls, packaged output and evidence. Follow the runtime from the scene to its inputs. Look for source images, atlas generators, arrays that encode figures, material textures generated in code and shapes drawn by an interface. A palette lookup or an antialiased label may be unrelated to native pixel art. Record why an area is out of scope.

For each product write one sentence about the player's main action. Compare the controls side by side at equal scale, first with labels covered. If two unrelated actions use the same dial, try drawing the quantity each one actually measures. A countdown can unwind around a face. A population limit can show occupied spaces beside the total dispatched. Keep the distinguishing information legible without colour. Reserve hover and press feedback for working controls and test a point near the visible edge of each shaped button.

For a roster, check the full row of silhouettes after the individual checks. Test each frame or variant in its real slot, including the busiest backdrop. A contact sheet may hide a wrong sprite index, a stale export or a drawing routine that scales the art twice. For animation, preserve contact cues and compare the same events in the same action.

Freeze the immediately preceding scene before changing it. Preserve the original baseline separately. Rebuild affected outputs and verify them in a clean consumer. Record an example, a cover change, a working demo and a rebuilt package separately. A sample proves the technique only for that sample.

### Test a small terrain patch before expanding the set

1. Repeat a single tile in a 5×5 patch. Pan across it at gameplay scale. Look for seams, stripes and memorable details recurring at regular intervals.
2. Paint a straight path, an L bend, a one-tile neck and an enclosed hole. Inspect both inside and outside corners in the engine. Capture the neighborhood and selected tile ID for any wrong join.
3. Add quiet patches between textured areas. Repeat a simple tree and place a single distinctive landmark. Inspect shadows where two objects touch.
4. Walk a character behind and in front of each prop. Add the busiest expected group and its labels. If the ground competes with the figures, reduce the contrast of the ground first and compare both versions at 1×.

---

## 11. Build a Pixel Art Lab

Create an isolated review surface independent of full gameplay setup. Minimum useful features:

- actual gameplay/native-scale preview and integer zoom
- source pixel grid, checkerboard, dark/light neutral background
- representative game terrain and background lighting
- animation play/pause, frame step, speed control, facing switch
- palette, dimensions, occupied bounds and source metadata
- silhouette-only, grayscale and outline-only modes
- ground-contact, visual-center, collision and equipment-anchor overlays
- before/after side-by-side revision comparison
- multiple actors on screen and a crowded scenario

Useful editor features:

- pencil, erase, fill, rectangle, line, selection, move
- palette and layer selection
- frame and direction editing, onion skin, mirror correction
- copy frame, undo/redo, source import/export
- anchor editing, palette swapping and diagnostic overlays

Humans should be able to edit visually; AI agents should modify the **same canonical data** through code or structured tooling.

Review at actual playable size. An 800% audit image diagnoses pixels; it does not approve readability.

### Make feedback point to an exact pixel

Show the asset ID, pose, direction, frame, duration and source coordinates under the cursor. Define the origin (for example, zero-based from the frame's upper left). Exclude sheet margins, pan and zoom from the reported coordinates. A 1× and a 6× view should identify the same source pixel.

A useful note might read `miller / walk / west / frame 3 / (12, 18) / cuff covers thumb at contact`. Include a layer name for modular art and a revision when comparing drafts. Offer the clean frame alongside any diagnostic overlay. Flag lone pixels with their locations and inspect them before removal. A highlight in an eye can be one pixel.

### The agent's review loop: render, look, fix

Coding agents can open PNG files. **An agent that edits pixels without looking at the rendered result is working blind**, however good its validators are. Every round of art work should end with the agent opening a review image.

A useful **review sheet** for one sprite or animation contains, side by side:

1. every frame at **1×** on the real game background (or a close stand-in): the readability check
2. the same frames at 1× on a light **and** a dark neutral background
3. a **flat silhouette** and a **grayscale** version: the shape and value checks
4. a zoomed (4–8×) copy for diagnosing individual pixels
5. the **previous revision** next to the current one, so the change can be judged

### Revising an existing sprite

**Start with the original at 1×.** Write down what works, what specific problem needs correcting, and which features must stay recognisable. A request to improve a sprite does not by itself ask for a different character design. Preserve its intended style, including exaggeration, large eyes, stubby legs, bold outlines, luminous accents and squash where those give the design its appeal. Apply anatomy to the way the joints move within those proportions.

1. Point to the original image and name three identity cues. Include the dominant colour and its area, the relative sizes of the major shapes, and a facial feature, marking or prop. A bright colour occupying a third of a body has a different effect from the same colour used for a few highlights.
2. State the intended correction in observable terms. For a paw that slides during a planted pose, correct its contact and timing first. Keep the torso, face, tail and colour clusters intact. If the brief explicitly calls for a restyle, list which cues change and which still matter.
3. Work from the existing editable source. Put equivalent frames on the same ground line and background at gameplay size. Inspect full colour first. Cover names and ask whether the expression, energy, apparent weight and personality survived. Then inspect the silhouette and values. A sprite can be recognisable in silhouette and still look worse in colour.
4. If the revision fixes a defect but loses a strength, restore the strong parts and isolate the fix. When the original still reads better, retain it. Record the reason before applying a change to another character.

**Worked check.** A squat, bright woodland animal has a large brush, broad cream cheek and bright orange flank. A proposed run cycle makes the legs easier to follow, but the brush becomes a thin stripe, the cheek vanishes and the flank turns brown. The feet are improved. Keep those contact keys and restore the original masses and colour placement. Do this on one character before touching the roster.

The [sprite comparison tool](../../kits/sprite-review/) reports visible area, colour usage and bounds for matched cells. Use it to find changes worth inspecting. It cannot judge the expression, pose or appeal. Never optimise a sprite just to hit a number.

### One-shot artwork

When the brief asks for one shot or the design is settled, make the design decisions before drawing. Produce one editable candidate. Multiple views of the same pixels are fine. Keep any existing version intact.

For an existing subject, complete the identity check above first. Write a short plan using these questions. Each answer should name a visible decision.

1. **What reads first?** Name the subject’s role, its identifying outer shape, and where the eye should land. Reserve the strongest small contrast for that focal point. Keep secondary trim quieter. A bright collar can steal attention from a face.
2. **What must stay clear?** Mark the visible crop, attachment points and any neighbouring shapes that might merge. Leave a deliberate gap or overlap. A scarf kissing a crown tip can read as another horn. Separate a tool from a hand with a value change where a gap would break the grip.
3. **Where does the weight sit?** Give one side a reason to differ. A raised shield can hide a shoulder, a branch can lean under fruit, a dent can interrupt a rim. Preserve intentional symmetry in objects that rely on it. Avoid scattering chips everywhere. If the crown identifies a ruler, a pointed shoulder guard can repeat its outline and compete with it. Give secondary forms a lower or broader profile when that happens.
4. **How do materials turn?** Pick a light direction. Block shadow, midtone and light before accents. Use a short hard reflection along a metal bevel, a wide uninterrupted fold on cloth, and a small bright core inside a dark socket for emitted light. Break parallel outline bands at a plane change.
5. **What stays fixed?** Specify the original colour roles, silhouette masses, facial features, palette budget, source dimensions, scale, reference landmark, pivot and background. When revising a design, use the immediately preceding approved or supplied version for comparison. Match framing and scale.

After drawing, open the native, silhouette, grayscale and in-context views. Check that the identifying shape survives the silhouette and the focal point survives grayscale. One shot means one delivered design. If you see a conflict with the brief, correct it in the editable source before delivery. Preserve the approved landmarks. Re-export and inspect all four views again. If the fix requires changing a locked constraint, explain the tradeoff and ask first.

For a quick check, cover the identifying feature in the silhouette. Does a secondary shape still suggest the same feature in the wrong place? If so, simplify its contour. For example, flatten a second set of spikes into one broad bevel and check the outline again at 1×. Changing the colour alone cannot resolve a silhouette conflict.

For example, a smith carrying a bell might read through a broad bell lip, a single open space below the handle, a low carrying shoulder and a short glint along the lip. A secondary strap stays darker and unbroken. Reuse the decisions behind this example, not its costume or palette.

### Exploratory artwork

When the brief calls for alternatives or iteration, follow the loop:

~~~text
render review sheet -> open it -> write down the single WORST problem
  -> fix only that -> render again -> compare before/after -> repeat
~~~

- **Three rounds minimum** when using the full iterative workflow. The first pass is rarely the good one.
- When the direction is open, make **2–4 genuinely different drafts** (different silhouettes or poses, not different seeds). Put them in one comparison image and choose one before polishing.
- Say what you looked at and what is still weak. "Validator passes" is not a review.
- The human sets the bar. Show them the sheet, ask specific questions ("does the hood read at 1×?"), and treat their eye as the approval gate.

### Sprite symptom → fix table

| Symptom at 1× | Usual fix |
| --- | --- |
| Can't tell what it is | simplify to silhouette first; exaggerate the 1–2 identifying features; remove interior detail |
| Muddy / blends into the background | stronger value contrast between masses; a darker or colored contour on the side facing the background |
| Looks flat | consistent light direction; a darker base step and a highlight cluster on the lit side; no pillow shading |
| Noisy / dirty | merge lone pixels into clusters; cut dithering; fewer near-duplicate colors |
| Stiff curves / jaggies | re-step diagonals with consistent 1-2-3 runs; remove doubles and orphans on the contour |
| Stripy / banded | offset parallel steps between outline and shadow; break up aligned edges |
| Two species look the same | change the silhouette (neck, ears, legs, tail, posture), not just the hue |
| Walk looks like sliding | move feet and limbs per frame; add a 1 px body bob on passing frames; check ground contact |
| Animation flickers | keep palette, outline and mass identical across frames; only change what moves |
| Fine at 8×, unreadable at 1× | it was never readable; redesign at native size rather than adding pixels |

The lab kit's renderer ([kits/pixel-vfx-lab](../../kits/pixel-vfx-lab/)) shows one way to produce these sheets without dependencies. Its PNG encoder and contact layout can be reused for sprite review.

---

## 12. Validate artwork like production code

Basic validator failures should include:

- invalid dimensions or row lengths
- unknown symbols or palette indices
- out-of-bounds pixels
- missing facings or animation frames
- missing or invalid pivots and anchors
- incompatible modular masks and attachment points
- unexpected alpha or fractional source coordinates
- malformed animation metadata
- duplicate frame names, missing atlas keys, incorrect export bounds
- inconsistent expected canvas sizes

Supplement with *warnings*, not blind auto-fixes, for:

- isolated pixels and disconnected outline fragments
- palette bloat, near-duplicate colors and palette drift
- inconsistent occupied bounds and ground-contact positions
- high idle-frame churn
- silhouette duplication between species
- suspicious texture filtering, alpha fringes and atlas bleeding

**Automatic checks catch technical problems. Human/artist review decides whether the art is good.** A validator should fail loudly when data is invalid, but artistic heuristics should not erase deliberate choices.

Keep source and rendered comparisons available for code review. A change like "move the eye one pixel" should be a local revision, not an opaque full PNG replacement.

---

## 13. Export and engine integration

A normal production chain may be:

~~~text
Source pixel grids / indexed images / layered definitions
  -> definition validation
  -> deterministic composition
  -> lossless frame PNGs
  -> spritesheet or texture atlas + metadata
  -> engine import
  -> in-game acceptance tests
~~~

### Spritesheets

Best suited for fixed frame dimensions and predictable frame counts. Define a stable naming/frame order.

### Atlases

Useful for variable dimensions: creatures, props, equipment and effects. Preserve untrimmed logical dimensions and pivots even if stored frames are packed or trimmed.

Example frame names:

~~~text
character/warrior/idle/south/0
character/warrior/idle/south/1
character/warrior/walk/south/0
creature/wolf/walk/west/0
~~~

### Pixel sampling and atlas safety

Verify nearest-neighbor sampling, antialias and mipmap policy, camera pixel rounding, integer zoom where appropriate, texture padding, edge extrusion/bleeding, trimming offsets, pivots, logical resolution, high-DPI displays and resizing. Use engine-version-specific documentation and test the **actual renderer**.

Do not assume one library's settings work unchanged in another engine. If the camera lands sprites between display pixels, even perfectly authored art can shimmer or blur.

---

### A coordinate test for a trimmed atlas

Mark the left boot on the original canvas at pixel (7, 18), counting from zero at the top left. If trimming removes four columns on the left and three rows above, the same boot is now at (3, 15) in the trimmed image. Draw the trimmed sprite offset by (4, 3) to restore its position. Keep the sheet rectangle separate from the offsets on the source canvas.

Flip a 24-pixel-wide source and the boot moves to x = 23 − 7 = 16. For a trimmed rectangle starting at x = 4 with width 10, its mirrored **left edge** starts at 24 − 4 − 10 = 10. Mirror the boot within that rectangle to x = 9 − 3 = 6. Adding 10 + 6 gets the same 16. If a weapon jumps only when facing left, check which coordinate system its pivot uses. These equations assume pixel indices and an unrotated frame. Disable atlas rotation for the test.

---

### When a portrait looks fine in the PNG and wrong in the game

Test the visible opening after labels and trim. A 112 × 96 bust in a 460 × 214 window fits at **2×**. The sprite occupies 224 × 192 pixels. Place its upper left at (118, 22) to centre it horizontally and seat its shoulders on the bottom edge. A source landmark at (54, 36) now begins at (226, 94). Check that landmark in a capture alongside the outside contour.

For an unlit, untinted HUD, test the actual game frame as well as the mockup. At 2×, each opaque source pixel should cover a solid 2 × 2 block starting at (left + 2x, top + 2y) in screen coordinates. Compare all four samples. Skip transparent pixels over scenery. With lighting or colour conversion, check the block edges and expected transformed colours. For a local correction, compare the two portrait openings with the same scenery and flag differences outside the intended edit. Exclude moving scenery and live counters from that comparison.

If the portrait is too small, first try a different pose or crop. Stretching the whole bust to the opening would make one source pixel about 4.11 pixels wide and 2.23 high. Even point sampling leaves that distortion. Give the scenery and character separate rectangles if they need different scaling.

Move the camera one source pixel, then resize the window by one display pixel. If individual columns change width, inspect the final destination rectangle and UI scaling. If the whole character shifts relative to the backdrop, inspect their anchors and rounding. In Unity compare the [URP Pixel Perfect Camera settings](https://docs.unity3d.com/6000.0/Documentation/Manual/urp/2d-pixelperfect-ref.html) with the actual draw path. A screen-space portrait can bypass the world camera altogether.

## 14. The first benchmark: quality before quantity

Do not mass-produce a roster immediately. A one-shot brief means one finished candidate for each requested design. A change of style still needs a representative comparison before rollout. A technically valid export and a completed checklist do not establish that the art improved.

Choose **one representative humanoid** and **one creature, prop or relevant nonhuman subject** from the actual game.

For the humanoid, prove proportions, head/face, equipment, palette, directional views, idle/walk and anchors. For the creature, prove distinct silhouette, anatomy, move poses, palette and stable ground contact.

Use the review lab to compare both against the environment and other actors, validate all frames, export engine assets, and confirm them in gameplay. Only then make this the template for further work.

### Review checklist

- Recognizable as a flat silhouette?
- Legible at actual gameplay size?
- Distinct from neighboring characters/species?
- Correct proportions and negative space?
- Clean clusters, intentional curves, minimal noise?
- No distracting banding or pillow shading?
- Controlled palette and value contrast?
- Consistent lighting and contour philosophy?
- Anatomy, grounding and attachments stable across frames?
- Real background and crowded-scene acceptance?
- Source data, metadata and export all validated?

---

## 15. A production-friendly agent task contract

For every new art task:

1. **Read the game art bible** and relevant existing character/creature/source family.
2. Inspect approved palette, bounds, anchors, layering, animation and export conventions.
3. Choose the mode in §11. Record the role, focal point, possible overlaps, weight, material cues and fixed landmarks.
4. Select source dimensions based on gameplay scale.
5. Author *one primary static pose* on the source pixel grid.
6. Validate and render it at native size plus enlarged audit, then **open the rendered image** and judge it (§11 review loop).
7. In one-shot mode, correct failed checks in place, recheck and report any unresolved constraint. In exploratory mode, apply the review loop in §11.
8. Seek visual approval or explicitly mark it as pending; do not imply that tests mean artistic sign-off.
9. For a single static request, deliver the editable source, lossless export, review views and reproduction steps, then stop here. For a commissioned set, author remaining facings; avoid invalid mirroring.
10. Build idle/locomotion and required actions with stable anchors.
11. Run frame/identity/style validators and compare animated playback.
12. Export proper sheets/atlases/engine resources and inspect in the actual game.
13. Record source changes and relevant evidence. Keep the original editable files.

**Do not generate dozens of new sprites from an unapproved first sprite.**

### One-shot brief to copy

~~~text
Make one editable [subject] for [scene] at [width × height] source pixels.
For revisions, identify the original's strengths and the exact problem first.
Keep the original proportions, expression, vibrant or subdued colour balance,
palette, pivot and framing unless the brief explicitly requests a change.
Before drawing, name the defining silhouette, the focal point, the most
likely overlap, the source of weight and the light response of each material.
Draw one candidate. Show that same art at 1×, as a silhouette, in grayscale
and at gameplay size. If I supplied a prior pass, put it beside the new one
at the same scale. Fix obvious conflicts in the same source and inspect all four views again
before delivery. Check that the strongest original features survived in full
colour. Keep the original if your change makes it worse. Report any unresolved constraint.
Return the source, transparent PNG and steps to reproduce the views.
~~~

### Exploratory example

"Create a new necromancer enemy."

Expected response: inspect existing style → identify an appropriate body family → propose 2–4 distinctive hood/staff/pose silhouettes → create actual source pixels → render and **look** at the drafts side by side → pick one → refine over several look-and-fix rounds → add directions, idle and attack frames → attach staff properly → author the spell effect per [PIXEL_ART_VFX.md](PIXEL_ART_VFX.md) → preview on real terrain → export and test.

Not: call an image generator for an entire finished spritesheet.

---

## 16. Research resources and examples

Study real pixel artists, tutorials, open-source workflows, editor documentation and the current game's strongest assets. Important topics include pixel clusters, stair stepping, banding, selective outlines, hue shifting, timing, palette ramps, native size and tiles.

### Further reading by task

These are technique references. The project owns its dimensions, timing, art direction and review criteria.

| Review question | Reference |
| --- | --- |
| Which clusters or contour steps make the silhouette hard to read? | [Cure, The Pixel Art Tutorial](https://pixeljoint.com/forum/forum_posts.asp?TID=11299) |
| Do the directions agree at contact? | SLYNYRD on [top-down sprites](https://www.slynyrd.com/blog/2019/10/21/pixelblog-22-top-down-character-sprites) and [synchronized animation](https://www.slynyrd.com/blog/2025/3/24/pixelblog-55-top-down-character-animation) |
| How do I diagnose sliding, mirroring or a stiff creature? | Pixeli on [top-down animation](https://pixeli.pebbly.space/knowledge/rules/47-top-down-animation), [walk and run](https://pixeli.pebbly.space/knowledge/rules/42-walk-and-run) and [animal gaits](https://pixeli.pebbly.space/knowledge/rules/51-animal-gaits) |
| How can editable parts survive costume changes? | [Pixeli, Layers and rigging](https://pixeli.pebbly.space/knowledge/rules/06-layers-and-rigging) and the [Universal LPC generator](https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator) as a working example |
| What makes a map look repetitive? | SLYNYRD on [tiles](https://www.slynyrd.com/blog/2019/8/27/pixelblog-20-top-down-tiles) and [objects](https://www.slynyrd.com/blog/2019/9/18/pixelblog-21-top-down-objects), plus [Pixeli on autotiling](https://pixeli.pebbly.space/knowledge/rules/66-tiles-and-autotiling) |
| How can an agent locate a flaw reported by a person? | [pxl](https://github.com/ComicSans/pxl) demonstrates coordinate-level diagnostics and pinned feedback. |

Never copy commercial artwork or trace unrelated sprites without rights.

---

## Definition of done

A successful art pipeline makes it routine for a human or agent to:

- understand a game's visual rules
- deliberately author source pixels
- inspect and refine individual clusters
- keep character/creature identity consistent
- build animation without independently redrawing every frame
- validate data, anchors, palettes and export
- test sprites at native gameplay size
- preserve editable source and reproducible builds
- iterate locally without regenerating entire images

**The objective is AI-assisted real pixel art—not AI-generated art that merely looks pixelated.**
