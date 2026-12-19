import unittest
from dataclasses import replace
from unittest.mock import MagicMock

from pydantic import ValidationError

from src.catalog import MenuCatalog
from src.llm.client import LLMError
from src.recommendation.bundler import BundleInputError, BundleProposal, recommend_bundles


def proposal(*bundles):
    return BundleProposal.model_validate({
        "bundles": [
            {"items": [{"menu_id": menu_id, "qty": qty} for menu_id, qty in items]}
            for items in bundles
        ]
    }, strict=True)


class BundlerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog = MenuCatalog.load()

    def setUp(self):
        self.llm = MagicMock()

    def recommend(self, budget=50000, people=3, preference="manis", catalog=None):
        return recommend_bundles(budget, people, preference, catalog=catalog or self.catalog, llm=self.llm)

    def test_real_catalog_and_calculation(self):
        self.llm.generate_structured.return_value = proposal(
            [("MOCHI_MIX_3", 1), ("TIRAMISU_CLASSIC", 2)],
            [("MOCHI_MIX_6", 1), ("MOCHI_TIRAMISU", 1)],
        )
        result = self.recommend()
        self.assertEqual([b.total_price for b in result.bundles], [50000, 46000])
        self.assertIn("Ketersediaan produk belum dipastikan", result.bundles[0].reason)

    def test_budget_filter(self):
        self.llm.generate_structured.return_value = proposal(
            [("MOCHI_MIX_6", 2)],
            [("MOCHI_MIX_3", 1)],
        )
        result = self.recommend()
        self.assertEqual(len(result.bundles), 1)
        self.assertEqual(result.bundles[0].total_price, 20000)

    def test_unknown_products(self):
        self.llm.generate_structured.return_value = proposal(
            [("PIZZA", 1), ("TIRAMISU_CLASSIC", 1)],
            [("MOCHI_TIRAMISU", 2)],
        )
        result = self.recommend()
        self.assertEqual(result.bundles[0].total_price, 12000)
        self.assertEqual(len(result.bundles), 1)

    def test_duplicate_items_and_bundles(self):
        self.llm.generate_structured.return_value = proposal(
            [("MOCHI_MIX_3", 1), ("MOCHI_MIX_3", 1)],
            [("MOCHI_MIX_3", 1), ("TIRAMISU_CLASSIC", 1)],
            [("TIRAMISU_CLASSIC", 1), ("MOCHI_MIX_3", 1)],
        )
        result = self.recommend()
        self.assertEqual(len(result.bundles), 1)
        self.assertEqual(result.bundles[0].total_price, 35000)

    def test_low_budget_without_llm(self):
        self.assertEqual(self.recommend(1000).bundles, [])
        self.llm.generate_structured.assert_not_called()

    def test_unconfirmed_variant_rejected(self):
        self.llm.generate_structured.return_value = proposal(
            [("MOCHI_OREO_CHEESE", 1)], [("MOCHI_NUTELLA", 1)]
        )
        result = self.recommend()
        self.assertEqual(result.bundles[0].items[0].menu_id, "MOCHI_NUTELLA")

    def test_unavailable_and_insufficient_stock(self):
        catalog = MenuCatalog(
            replace(p, available=False) if p.menu_id == "MOCHI_MIX_3"
            else replace(p, stock=1) if p.menu_id == "MOCHI_TIRAMISU"
            else p for p in self.catalog.products
        )
        self.llm.generate_structured.return_value = proposal(
            [("MOCHI_MIX_3", 1)],
            [("MOCHI_TIRAMISU", 2)],
            [("TIRAMISU_CLASSIC", 1)],
        )
        result = self.recommend(catalog=catalog)
        self.assertEqual([b.total_price for b in result.bundles], [15000])

    def test_all_invalid_proposals(self):
        self.llm.generate_structured.return_value = proposal([("PIZZA", 1)])
        with self.assertRaises(LLMError) as context:
            self.recommend()
        self.assertEqual(context.exception.status_code, 503)

    def test_invalid_qty_or_price_from_schema(self):
        for bad in [
            {"menu_id": "MOCHI_MIX_3", "qty": 0},
            {"menu_id": "MOCHI_MIX_3", "qty": -1},
            {"menu_id": "MOCHI_MIX_3", "qty": True},
            {"menu_id": "MOCHI_MIX_3", "qty": "2"},
            {"menu_id": "MOCHI_MIX_3", "qty": 1, "price": 1},
        ]:
            with self.subTest(bad=bad), self.assertRaises(ValidationError):
                BundleProposal.model_validate({"bundles": [{"items": [bad]}]}, strict=True)

    def test_invalid_input(self):
        for budget, people, pref in [(0, 3, ""), (True, 3, ""), (50000, 0, ""),
                                     (50000, True, ""), (50000, 3, "x"*501),
                                     (50000, 3, 42)]:
            with self.subTest(budget=budget, people=people), self.assertRaises(BundleInputError):
                self.recommend(budget, people, pref)
        self.llm.generate_structured.assert_not_called()

    def test_quota_error_propagated(self):
        self.llm.generate_structured.side_effect = LLMError("QUOTA_EXCEEDED", "Kuota habis.", 429)
        with self.assertRaises(LLMError) as context:
            self.recommend()
        self.assertEqual(context.exception.status_code, 429)

    def test_prompt_contains_budget_preference_and_only_eligible_catalog(self):
        import json
        self.llm.generate_structured.return_value = proposal([("MOCHI_TIRAMISU", 1)])
        self.recommend(10000, 2, "coklat")
        prompt = self.llm.generate_structured.call_args.args[0]
        data = json.loads(prompt.split("DATA JSON:\n",1)[1])
        self.assertEqual((data["budget"], data["people"], data["preference"]), (10000, 2, "coklat"))
        self.assertTrue(all(p["price"] <= 10000 for p in data["catalog"]))
        self.assertNotIn("MOCHI_OREO_CHEESE", {p["menu_id"] for p in data["catalog"]})


if __name__ == "__main__":
    unittest.main()
