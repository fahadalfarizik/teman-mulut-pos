import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
from app.main import app
from src.llm.client import LLMError
from src.order.extractor import ExtractOrderOut, OrderItem


class ExtractEndpointTests(unittest.TestCase):
    def setUp(self):
        # Tanpa lifespan: model intent/joblib tidak diperlukan untuk unit test.
        self.client = TestClient(app)

    @patch("app.main.extract_order_data")
    def test_success(self, extractor):
        extractor.return_value = ExtractOrderOut(
            items=[OrderItem(menu_id="DIMSUM_MENTAI_6", name="Dimsum Mentai Isi 6", qty=1, matched=True)],
            unmatched=[], note="", needs_review=False,
        )
        response = self.client.post("/api/v1/extract-order", json={"text":"pesan dimsum mentai 1"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["items"][0]["menu_id"], "DIMSUM_MENTAI_6")
        extractor.assert_called_once_with("pesan dimsum mentai 1")

    def test_blank_or_too_long(self):
        for text in ["", "   ", "x"*501]:
            response = self.client.post("/api/v1/extract-order", json={"text":text})
            self.assertEqual(response.status_code, 400)
            self.assertEqual(response.json()["error"]["code"], "INVALID_INPUT")

    @patch("app.main.extract_order_data")
    def test_provider_quota(self, extractor):
        extractor.side_effect = LLMError("QUOTA_EXCEEDED", "Kuota habis.", 429)
        response = self.client.post("/api/v1/extract-order", json={"text":"pesan mochi 1"})
        self.assertEqual(response.status_code, 429)
        self.assertEqual(response.json()["error"]["code"], "QUOTA_EXCEEDED")

    @patch("app.main.extract_order_data")
    def test_mock_header(self, extractor):
        response = self.client.post("/api/v1/extract-order", json={"text":"pesan mochi 1"},
                                    headers={"X-Mock-Error":"503"})
        self.assertEqual(response.status_code, 503)
        extractor.assert_not_called()


if __name__ == "__main__":
    unittest.main()
