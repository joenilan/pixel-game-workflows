# Working with these guides

Read the destination project's visual direction, music brief, engine constraints and licensing requirements first. Use only the guides that apply.

- [Native pixel art, palettes, tiles and atlases](docs/agent-guides/REAL_PIXEL_ART.md)
- [Animation, contact poses and timing](docs/agent-guides/PIXEL_ANIMATION.md)
- [Effects](docs/agent-guides/PIXEL_ART_VFX.md) and the [Node lab](kits/pixel-vfx-lab/)
- [Original NES music](docs/agent-guides/FAMISTUDIO_NES_MUSIC.md) and the [Python WAV checker](kits/loop-check/)

Preserve editable sources. Render and open each visual iteration at gameplay size. Listen to music through at least two wraps in context, or flag that review as pending. Keep drafts separate from production. Check the rights to any third-party material before using it.

Run the relevant checks from the root after editing a kit.

~~~sh
node kits/pixel-vfx-lab/tools/check.mjs --all
node --test kits/pixel-vfx-lab/tools/export.test.mjs
python3 -m unittest discover -s kits/loop-check
~~~
