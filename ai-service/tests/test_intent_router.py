"""Unit test dispatch: tidak membutuhkan model, Gemini API atau ChromaDB."""
import unittest
from unittest.mock import Mock
from fastapi.responses import JSONResponse
from src.intent.router import UnsupportedIntent, dispatch_intent


class TestIntentRouter(unittest.TestCase):
    def setUp(self):
        self.ask = Mock(return_value={"answer": "Rp15.000", "sources": ["DIMSUM_ORIGINAL_4"]})
        self.order = Mock(return_value={"items": [{"menu_id": "DIMSUM_ORIGINAL_4"}]})
        self.bundle = Mock(return_value={"bundles": []})

    def run_route(self, intent, **params):
        return dispatch_intent(
            {"intent": intent, "confidence": 0.85}, "contoh teks",
            ask_menu=self.ask, extract_order=self.order,
            recommend_bundle=self.bundle, **params,
        )

    def test_menu_dispatch(self):
        result = self.run_route("tanya_produk")
        self.assertEqual(result["action"], "ask_menu")
        self.assertEqual(result["status"], "completed")
        self.assertEqual(result["data"]["answer"], "Rp15.000")
        self.ask.assert_called_once_with("contoh teks")
        self.order.assert_not_called()
        self.bundle.assert_not_called()

    def test_order_dispatch(self):
        result = self.run_route("pemesanan")
        self.assertEqual(result["action"], "extract_order")
        self.order.assert_called_once_with("contoh teks")
        self.ask.assert_not_called()
        self.bundle.assert_not_called()

    def test_bundle_dispatch(self):
        result = self.run_route("rekomendasi_paket", budget=50000, people=2, preference="tidak pedas")
        self.assertEqual(result["action"], "recommend_bundle")
        self.bundle.assert_called_once_with(50000, 2, "tidak pedas")
        self.ask.assert_not_called()
        self.order.assert_not_called()

    def test_bundle_missing_budget(self):
        result = self.run_route("rekomendasi_paket")
        self.assertEqual(result["status"], "needs_clarification")
        self.assertEqual(result["data"]["required_fields"], ["budget"])
        self.bundle.assert_not_called()

    def test_complaint_handoff(self):
        result = self.run_route("keluhan")
        self.assertEqual(result["status"], "requires_human")
        self.assertEqual(result["action"], "handoff_to_cashier")
        self.assertTrue(result["data"]["requires_human"])
        self.ask.assert_not_called()
        self.order.assert_not_called()
        self.bundle.assert_not_called()

    def test_fallback(self):
        result = self.run_route("lainnya")
        self.assertEqual(result["action"], "fallback")
        self.assertEqual(result["status"], "needs_clarification")
        self.ask.assert_not_called()
        self.order.assert_not_called()
        self.bundle.assert_not_called()

    def test_feature_error_preserved(self):
        response = JSONResponse(status_code=429, content={"error": {"code": "QUOTA_EXCEEDED", "message": "Kuota habis"}})
        self.ask.return_value = response
        self.assertIs(self.run_route("tanya_produk"), response)

    def test_unknown_intent(self):
        with self.assertRaises(UnsupportedIntent):
            self.run_route("unknown")
        self.ask.assert_not_called()
        self.order.assert_not_called()
        self.bundle.assert_not_called()


if __name__ == "__main__":
    unittest.main()
