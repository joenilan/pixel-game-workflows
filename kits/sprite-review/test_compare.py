"""Catch lost sprite mass at unchanged bounds, invisible RGB noise and misaligned comparisons."""
import unittest
from PIL import Image
from compare import cells


class Comparison(unittest.TestCase):
    def test_different_mass_same_bounds_and_palette(self):
        a=Image.new("RGBA",(4,4),"orange")
        b=a.copy()
        b.paste((0,0,0,0),(1,1,3,3))
        row,=cells(a,b)
        self.assertEqual(row[2:6],[16,12,-25.0,"4x4"])
        self.assertEqual(row[9],"4x4")
        self.assertEqual(row[-1],0)

    def test_cell_local_region(self):
        a=Image.new("RGBA",(8,4))
        b=a.copy()
        b.putpixel((6,2),(0,0,255,255))
        rows=list(cells(a,b,(4,4),(2,2,1,1)))
        self.assertEqual(rows[0][-1],0)
        self.assertEqual(rows[1][-1],1)
        self.assertEqual(rows[1][4],"")
        self.assertEqual(rows[1][12],"0000ff")

    def test_same_bounds_mass_and_palette_can_hide_a_changed_shape_and_colour_balance(self):
        a=Image.new("RGBA",(3,3),"orange")
        a.putpixel((0,0),(255,255,255,255))
        a.putpixel((0,1),(0,0,0,0))
        b=a.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        b.putpixel((1,1),(255,255,255,255))
        row,=cells(a,b)
        self.assertEqual(row[-4:],[2,7,6,0])

    def test_hidden_rgb(self):
        a=Image.new("RGBA",(1,1),(100,70,45,0))
        b=Image.new("RGBA",(1,1))
        self.assertEqual(next(cells(a,b))[-1],0)

    def test_bad_grids(self):
        a=Image.new("RGBA",(4,4))
        for b,cell,region in [(a,(3,4),None),(a,(0,4),None),(a,None,(1,1,4,4)),(a.crop((0,0,1,1)),None,None)]:
            with self.assertRaises(ValueError):
                list(cells(a,b,cell,region))
