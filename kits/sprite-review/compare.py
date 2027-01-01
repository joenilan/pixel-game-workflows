"""Compare corresponding PNG cells. Read only. Requires Python 3.10+ and Pillow."""
import argparse
import csv
import sys
from collections import Counter
from PIL import Image, ImageChops


def measure(image):
    pixels = image.convert("RGBA")
    rgba = pixels.get_flattened_data() if hasattr(pixels, "get_flattened_data") else pixels.getdata()
    counts = Counter((r, g, b) for r, g, b, a in rgba if a)
    mass = sum(counts.values())
    bounds = pixels.getchannel("A").getbbox()
    size = "empty" if bounds is None else f"{bounds[2]-bounds[0]}x{bounds[3]-bounds[1]}"
    if not mass:
        return counts, 0, size, "", "", ""
    # These are descriptive sRGB statistics, not a perceptual contrast score.
    mean = sum(n*(.2126*r+.7152*g+.0722*b) for (r,g,b),n in counts.items())/mass
    spread = sum(n*(max(rgb)-min(rgb)) for rgb,n in counts.items())/mass
    main = bytes(counts.most_common(1)[0][0]).hex()
    return counts, mass, size, round(mean,1), round(spread,1), main


def cells(before, after, cell=None, region=None):
    if before.size != after.size:
        raise ValueError("Use equal-sized sources with matching pivots and pose order")
    w, h = cell or before.size
    if min(w,h)<=0 or before.width%w or before.height%h:
        raise ValueError("Cell size must divide both sheets exactly")
    x,y,rw,rh = region or (0,0,w,h)
    if min(x,y)<0 or min(rw,rh)<=0 or x+rw>w or y+rh>h:
        raise ValueError("Region must fit inside a cell")
    for row in range(before.height//h):
        for col in range(before.width//w):
            left,top = col*w+x,row*h+y
            box = left,top,left+rw,top+rh
            left_cell,right_cell = before.crop(box).convert("RGBA"),after.crop(box).convert("RGBA")
            old,a,*first = measure(left_cell)
            new,b,*second = measure(right_cell)
            masks=[im.getchannel("A").point(lambda v: 255 if v else 0)
                   for im in (left_cell,right_cell)]
            changed=ImageChops.difference(*masks).histogram()[255]
            dominant=old.most_common(1)[0][0] if old else None
            yield [row,col,a,b,round(100*(b-a)/a,1) if a else "",
                   *first,*second,changed,old[dominant],new[dominant],sum(new[rgb] for rgb in new.keys()-old.keys())]


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("before")
    parser.add_argument("after")
    parser.add_argument("--cell",type=int,nargs=2,metavar=("W","H"))
    parser.add_argument("--region",type=int,nargs=4,metavar=("X","Y","W","H"))
    parser.add_argument("--lock-palette",action="store_true",
                        help="Exit 1 if a compared cell uses RGB colours absent from its original")
    args=parser.parse_args()
    writer=csv.writer(sys.stdout,lineterminator="\n")
    with Image.open(args.before) as before, Image.open(args.after) as after:
        try:
            rows=list(cells(before,after,args.cell,args.region))
        except ValueError as exc:
            parser.error(str(exc))
    fields=["bounds","mean_luma","mean_rgb_range","main_rgb"]
    writer.writerow(["row","column","before_pixels","after_pixels","change_pct",
                     *("before_"+f for f in fields),*("after_"+f for f in fields),
                     "silhouette_pixels_changed","before_main_count","after_original_main_count","new_colour_pixels"])
    writer.writerows(rows)
    return int(args.lock_palette and any(row[-1] for row in rows))


if __name__=="__main__":
    sys.exit(main())
