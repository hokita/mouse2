import unittest

from sprites.layout import PADDING, atlas_document, shelf_layout


class ShelfLayoutTest(unittest.TestCase):
    def test_places_tiles_left_to_right_with_padding(self):
        places, width, height = shelf_layout([(10, 20), (30, 5)], max_width=100)
        self.assertEqual(places, [(0, 0), (10 + PADDING, 0)])
        self.assertEqual((width, height), (10 + PADDING + 30, 20))

    def test_starts_a_new_shelf_below_the_tallest_tile_when_a_row_is_full(self):
        places, width, height = shelf_layout([(60, 20), (60, 10), (30, 8)], max_width=100)
        self.assertEqual(places, [(0, 0), (0, 20 + PADDING), (60 + PADDING, 20 + PADDING)])
        self.assertEqual((width, height), (60 + PADDING + 30, 20 + PADDING + 10))

    def test_refuses_a_tile_wider_than_the_sheet(self):
        with self.assertRaises(ValueError):
            shelf_layout([(120, 10)], max_width=100)


class AtlasDocumentTest(unittest.TestCase):
    def test_writes_phaser_json_hash_frames_and_meta(self):
        doc = atlas_document({"car-0": (4, 6, 10, 20)}, "car.webp", (40, 30))
        self.assertEqual(doc["frames"]["car-0"]["frame"], {"x": 4, "y": 6, "w": 10, "h": 20})
        self.assertFalse(doc["frames"]["car-0"]["rotated"])
        self.assertEqual(doc["frames"]["car-0"]["sourceSize"], {"w": 10, "h": 20})
        self.assertEqual(doc["meta"]["image"], "car.webp")
        self.assertEqual(doc["meta"]["size"], {"w": 40, "h": 30})


if __name__ == "__main__":
    unittest.main()
