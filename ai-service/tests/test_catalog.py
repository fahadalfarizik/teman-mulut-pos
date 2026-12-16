"""Jalankan dari root ai-service: python -m unittest discover -s tests -p test_catalog.py -v"""
import json
import tempfile
import unittest
from pathlib import Path

from src.catalog import CatalogError, DEFAULT_CATALOG_PATH, MenuCatalog


class CatalogTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog = MenuCatalog.load()

    def test_catalog_count_and_categories(self):
        self.assertEqual(len(self.catalog.products), 35)
        self.assertEqual(len({p.category for p in self.catalog.products}), 9)

    def test_find_by_menu_id(self):
        product = self.catalog.get("DIMSUM_MENTAI_6")
        self.assertEqual(product.price, 30000)
        self.assertEqual(product.pack_size, 6)
        self.assertIsNone(product.available)

    def test_search_known_alias(self):
        result = self.catalog.search("DIMSUM MENTAI")
        self.assertEqual([p.menu_id for p in result], ["DIMSUM_MENTAI_6"])

    def test_ambiguous_package(self):
        result = self.catalog.search("mochi mix")
        self.assertEqual({p.menu_id for p in result}, {"MOCHI_MIX_3", "MOCHI_MIX_6"})

    def test_ambiguous_tiramisu(self):
        result = self.catalog.search("tiramisu")
        self.assertEqual({p.menu_id for p in result}, {"TIRAMISU_CLASSIC", "MOCHI_TIRAMISU"})

    def test_confirmation_flag_preserved(self):
        self.assertTrue(self.catalog.get("MOCHI_OREO_CHEESE").requires_variant_confirmation)

    def test_unknown_or_blank(self):
        self.assertEqual(self.catalog.search("pizza"), [])
        self.assertEqual(self.catalog.search("   "), [])
        self.assertIsNone(self.catalog.get("NOT_FOUND"))

    def test_total_uses_sell_unit(self):
        self.assertEqual(self.catalog.calculate_total({"MOCHI_MIX_3": 1, "TIRAMISU_CLASSIC": 2}), 50000)
        self.assertEqual(self.catalog.calculate_total({"DIMSUM_MENTAI_6": 2}), 60000)

    def test_invalid_qty_or_id(self):
        for order in [
            {}, {"DIMSUM_MENTAI_6": 0}, {"DIMSUM_MENTAI_6": -1},
            {"DIMSUM_MENTAI_6": True}, {"DIMSUM_MENTAI_6": 1.5},
            {"UNKNOWN": 1}, {"DIMSUM_MENTAI_6": 1, "dimsum_mentai_6": 1},
        ]:
            with self.subTest(order=order):
                with self.assertRaises(CatalogError):
                    self.catalog.calculate_total(order)

    def _check_invalid_catalog(self, edit):
        data = json.loads(DEFAULT_CATALOG_PATH.read_text(encoding="utf-8"))
        edit(data)
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "bad_catalog.json"
            path.write_text(json.dumps(data), encoding="utf-8")
            with self.assertRaises(CatalogError):
                MenuCatalog.load(path)

    def test_invalid_price(self):
        self._check_invalid_catalog(lambda d: d["products"][0].update(price=-10))

    def test_duplicate_id(self):
        self._check_invalid_catalog(lambda d: d["products"].append(d["products"][0]))

    def test_bad_currency(self):
        self._check_invalid_catalog(lambda d: d.update(currency="USD"))

    def test_invalid_availability(self):
        self._check_invalid_catalog(lambda d: d["products"][0].update(available="yes"))


if __name__ == "__main__":
    unittest.main()
