import unittest
from dataclasses import replace
from unittest.mock import MagicMock

from src.catalog import MenuCatalog
from src.llm.client import LLMError
from src.order.extractor import OrderInputError, OrderProposal, extract_order_data


def proposal(*items, notes=None, unparsed=None, is_order=True):
    return OrderProposal.model_validate({
        "is_order": is_order,
        "items": [{"mention": m, "menu_text": n, "qty_text": q} for m, n, q in items],
        "notes": notes or [],
        "unparsed": unparsed or [],
    }, strict=True)


class ExtractorTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog = MenuCatalog.load()

    def setUp(self):
        self.llm = MagicMock()

    def extract(self, text, result, catalog=None):
        self.llm.generate_structured.return_value = result
        return extract_order_data(text, catalog=catalog or self.catalog, llm=self.llm)

    def test_multi_item_explicit_pack_and_note(self):
        out = self.extract(
            "Kak pesan mochi mix isi 3 sebanyak 2 paket, dimsum mentai 1 paket, ambil jam 3 sore.",
            proposal(("mochi mix isi 3 sebanyak 2 paket", "mochi mix isi 3", "2"),
                     ("dimsum mentai 1 paket", "dimsum mentai", "1"),
                     notes=["ambil jam 3 sore"]),
        )
        self.assertEqual([(p.menu_id, p.qty) for p in out.items],
                         [("MOCHI_MIX_3", 2), ("DIMSUM_MENTAI_6", 1)])
        self.assertEqual(out.note, "ambil jam 3 sore")
        self.assertFalse(out.needs_review)

    def test_ambiguous_size_and_unknown_menu(self):
        out = self.extract("pesan mochi mix 2 dan pizza 1",
                           proposal(("mochi mix 2", "mochi mix", "2"), ("pizza 1", "pizza", "1")))
        self.assertEqual(out.items, [])
        self.assertTrue(out.needs_review)
        self.assertIn("menu ambigu", out.unmatched[0])
        self.assertIn("menu tidak ditemukan", out.unmatched[1])

    def test_missing_qty(self):
        result = self.extract("pesan dimsum mentai", proposal(("dimsum mentai", "dimsum mentai", None)))
        self.assertTrue(result.needs_review)
        self.assertEqual(result.items, [])

    def test_pack_size_not_quantity(self):
        out = self.extract("pesan mochi mix isi 3",
                           proposal(("mochi mix isi 3", "mochi mix isi 3", "3")))
        self.assertEqual(out.items, [])
        self.assertTrue(out.needs_review)

    def test_negative_quantity(self):
        out = self.extract("pesan dimsum mentai -2",
                           proposal(("dimsum mentai -2", "dimsum mentai", "2")))
        self.assertEqual(out.items, [])

    def test_quantity_fraction_and_range(self):
        for raw in ["2.5", "2,5", "2-3"]:
            with self.subTest(raw=raw):
                mention = f"dimsum mentai {raw}"
                out = self.extract(mention, proposal((mention, "dimsum mentai", "2")))
                self.assertEqual(out.items, [])
                self.assertTrue(out.needs_review)

    def test_pack_size_contradiction(self):
        out = self.extract("pesan dimsum mentai isi 4 sebanyak 2",
                           proposal(("dimsum mentai isi 4 sebanyak 2", "dimsum mentai", "2")))
        self.assertEqual(out.items, [])
        self.assertIn("ukuran isi paket tidak sesuai", out.unmatched[0])

    def test_piece_unit_must_be_confirmed(self):
        out = self.extract("pesan dimsum mentai 2 pcs",
                           proposal(("dimsum mentai 2 pcs", "dimsum mentai", "2")))
        self.assertEqual(out.items, [])
        self.assertIn("potong versus unit jual", out.unmatched[0])

    def test_unknown_variant(self):
        out = self.extract("pesan mochi oreo cheese 2",
                           proposal(("mochi oreo cheese 2", "mochi oreo cheese", "2")))
        self.assertEqual(out.items, [])
        self.assertIn("varian belum dikonfirmasi", out.unmatched[0])

    def test_hallucinated_menu_or_qty(self):
        out = self.extract("pesan dimsum mentai dua",
                           proposal(("dimsum mentai dua", "mochi nutella", "dua"),
                                    ("dimsum mentai 3", "dimsum mentai", "3")))
        self.assertEqual(out.items, [])
        self.assertTrue(out.needs_review)

    def test_words_and_duplicate_aggregation(self):
        out = self.extract("mochi nutella dua, tambah mochi nutella 1",
                           proposal(("mochi nutella dua", "mochi nutella", "dua"),
                                    ("mochi nutella 1", "mochi nutella", "1")))
        self.assertEqual(len(out.items), 1)
        self.assertEqual(out.items[0].qty, 3)

    def test_overlapping_mention(self):
        out = self.extract("mochi nutella 2",
                           proposal(("mochi nutella 2", "mochi nutella", "2"),
                                    ("mochi nutella 2", "mochi nutella", "2")))
        self.assertEqual(out.items[0].qty, 2)
        self.assertTrue(out.needs_review)

    def test_stock_and_unavailable(self):
        catalog = MenuCatalog(replace(p, stock=2) if p.menu_id=="MOCHI_NUTELLA"
                              else replace(p, available=False) if p.menu_id=="DIMSUM_MENTAI_6"
                              else p for p in self.catalog.products)
        out = self.extract("mochi nutella 2, mochi nutella 1, dimsum mentai 1",
                           proposal(("mochi nutella 2", "mochi nutella", "2"),
                                    ("mochi nutella 1", "mochi nutella", "1"),
                                    ("dimsum mentai 1", "dimsum mentai", "1")),
                           catalog=catalog)
        self.assertEqual(out.items, [])
        self.assertTrue(out.needs_review)
        self.assertTrue(any("melebihi stok" in s for s in out.unmatched))

    def test_not_order(self):
        out = self.extract("harga mochi berapa?", proposal(is_order=False))
        self.assertEqual(out.items, [])
        self.assertTrue(out.needs_review)

    def test_hallucinated_note_and_time_not_quantity(self):
        out = self.extract("pesan dimsum mentai, ambil jam 3",
                           proposal(("dimsum mentai, ambil jam 3", "dimsum mentai", "3"),
                                    notes=["ambil jam 15.00"]))
        self.assertEqual(out.items, [])
        self.assertEqual(out.note, "")
        self.assertTrue(out.needs_review)

    def test_cancelled_or_revised_requires_review(self):
        out = self.extract("mochi nutella 2, batal ya",
                           proposal(("mochi nutella 2", "mochi nutella", "2"),
                                    unparsed=["batal ya"]))
        self.assertTrue(out.needs_review)

    def test_invalid_text(self):
        for bad in ["", " ", "x"*501, None]:
            with self.subTest(bad=bad), self.assertRaises(OrderInputError):
                extract_order_data(bad, catalog=self.catalog, llm=self.llm)
        self.llm.generate_structured.assert_not_called()

    def test_provider_error(self):
        self.llm.generate_structured.side_effect = LLMError("QUOTA_EXCEEDED", "Kuota habis.", 429)
        with self.assertRaises(LLMError) as context:
            extract_order_data("pesan mochi nutella 2", catalog=self.catalog, llm=self.llm)
        self.assertEqual(context.exception.status_code, 429)


if __name__ == "__main__":
    unittest.main()
