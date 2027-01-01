# Pixel game workflows

How I make pixel art, animate it, add effects and build music loops with a coding agent. Each workflow starts with a small piece you can edit and ends with a check you can run in your game.

[![A torch flame splitting and shedding embers over one cycle](kits/pixel-vfx-lab/previews/fire-torch-contact.png)](kits/pixel-vfx-lab/previews/fire-torch.gif)

*One torch, twelve frames. The top rows show it on dark and light backgrounds. Click the sheet to see it move.*

## Pick something to make

| Start with | Try this first | What to look for |
| --- | --- | --- |
| [Pixel art](docs/agent-guides/REAL_PIXEL_ART.md) | Draw a character on the game's native grid. Try two silhouettes. | Can you recognize each one on the busiest floor at 1×? |
| [Animation](docs/agent-guides/PIXEL_ANIMATION.md) | Animate a courier putting a parcel down in five poses. | Does the weight leave the hands at 250 ms, even after export? |
| [Effects](docs/agent-guides/PIXEL_ART_VFX.md) | Render the torch or a directional spark. Change the palette, then flip the hit. | Does the wick stay put? Does the spark start at the point of impact? |
| [Music](docs/agent-guides/FAMISTUDIO_NES_MUSIC.md) | Write a short FamiStudio theme with a one-time intro. | On the third repeat, do you hear a gap, a repeated pickup or an awkward chord? |

## Try the effects lab

With Node.js 18 or newer, run these from the repository root. The lab uses built-in modules. FFmpeg is optional for GIFs.

~~~sh
cd kits/pixel-vfx-lab
node tools/render.mjs fire/torch impacts/spark-hit
node tools/check.mjs --all
~~~

Open `records/_compare.png`. Follow the base of the flame across the row, then look for the moment the spark breaks into separate embers. Try `node tools/render.mjs fire/torch --palette frost --out records/frost` and compare the two flames over the pale backdrop.

The [effects lab](kits/pixel-vfx-lab/) includes the source, a draft generator, color and light export, and mechanical checks. The [loop checker](kits/loop-check/) measures your own PCM WAV exports with Python. Both kits work offline.

## Use these with a coding agent

For revisions, [preserve the character’s identity](docs/agent-guides/REAL_PIXEL_ART.md#revising-an-existing-sprite). The [sprite comparison tool](kits/sprite-review/) can flag changes in visible area, colour and silhouette bounds before a roster rollout.

For one finished pixel-art candidate, ask for the [one-shot workflow](docs/agent-guides/REAL_PIXEL_ART.md#one-shot-artwork). Have the agent plan silhouette, focal point, weight, material and scale before drawing. Have the agent fix any visible conflicts and recheck the same sprite before delivery. Ask for the same sprite at 1×, in silhouette, in grayscale and in the scene.

For exploration, give the agent [the relevant guide](docs/agent-guides/) and a scene from your project. If you copy the guides into another repo, keep the folder layout for any kits you use. Add the relevant lines from [AGENTS.md](AGENTS.md) to your own project instructions.

~~~text
Read the guide for this task and our project's art or audio direction.
Make one editable example. Keep it separate from production assets.
Show two alternatives that differ in one meaningful way.
Render them at gameplay size or compare them at matched loudness.
Describe one specific problem, change it and compare again.
Return the source, the review files and the steps to reproduce them.
Tell me what you inspected yourself and what still needs my review.
~~~

Start with a single scene. A clean export can still hide a sliding foot or a tiring music loop. Save the rejected version long enough to compare the change.

## Sources and credit

The effects workflow draws on Hugo Duprez's [article about authoring effects with Claude](https://www.spritefusion.com/blog/how-to-make-good-pixel-art-effects-with-claude) and Patch's [pixelfx](https://github.com/patch-gg/pixelfx). The lab and its two effects are original implementations. Each guide links to further reading and the relevant tools. Third-party software and reference assets belong to their respective creators.

Copyright © 2026 joenilan. All rights reserved. You’re welcome to share the link and apply the techniques to your own work.
