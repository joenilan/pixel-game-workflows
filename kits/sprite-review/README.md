# Compare matched sprite poses

Install Pillow in a Python 3.10+ environment and run from the repository root. The tool reads PNGs and writes CSV to standard output. It never changes the artwork.

~~~sh
python3 kits/sprite-review/compare.py before.png after.png --cell 48 48
python3 kits/sprite-review/compare.py before.png after.png --cell 48 48 --region 24 8 16 16
python3 -m unittest discover -s kits/sprite-review
~~~

Omit `--cell` to compare single sprites. Use equal cell sizes, matching pivots, the same pose order and transparent backgrounds. A region uses x, y, width and height relative to the top left of each cell. For an atlas with padding, trimmed sprites or reordered animations, supply aligned exports first.

Each row reports the count of pixels with nonzero alpha, change relative to the original, visible bounding box, mean sRGB luma, mean difference between the highest and lowest RGB channels, most common visible RGB value and how many candidate pixels use a colour absent from that original cell. Empty originals have no percentage. Partially transparent pixels count once, so this diagnostic is designed for hard-edged sprites.

The silhouette column counts positions that switch between visible and transparent. Two sprites with equal area and bounds can still have very different outlines. The main colour counts follow the original dominant RGB value across both frames, even when another colour takes over. A zero can also mean a deliberate palette swap.

Use `--lock-palette` only when exactly the same cell colours are required. It exits 1 if new colours appear. A changed proportion or colour can be intentional. There is no numeric threshold for a good design.

Check a face or tail separately if the overall measurements look unchanged. A larger foot can hide the loss of a cheek marking in the total area. Review both sprites in colour at 1× on the same backdrop before changing other poses.
