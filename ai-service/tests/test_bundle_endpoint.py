"""Uji route tanpa startup model intent dan tanpa request Gemini asli."""
import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
from app.main import app
from src.llm.client import LLMError
from src.recommendation.bundler import BundleResponse, BundleOut, BundleItem


class BundleEndpointTests(unittest.TestCase):
    def setUp(self):
        # Tidak memakai context manager: lifespan model tidak dijalankan.
        self.client = TestClient(app)

    @patch("app.main.recommend_bundles")
    def test_success(self, recommend):
        recommend.return_value = BundleResponse(bundles=[BundleOut(
            title="Paket 1", items=[BundleItem(menu_id="MOCHI_MIX_3", qty=1)],
            total_price=20000, reason="Contoh hasil tervalidasi"
        )])
        response = self.client.post("/api/v1/recommend-bundle", json={"budget":50000,"people":3,"preference":"manis"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["bundles"][0]["total_price"], 20000)
        recommend.assert_called_once_with(50000, 3, "manis")

    def test_low_budget(self):
        self.assertEqual(self.client.post("/api/v1/recommend-bundle", json={"budget":1000}).json(), {"bundles":[]})

    @patch("app.main.recommend_bundles")
    def test_invalid_budget(self, recommend):
        for budget in [0, -1, True, "50000"]:
            with self.subTest(budget=budget):
                response = self.client.post("/api/v1/recommend-bundle", json={"budget":budget})
                self.assertEqual(response.status_code, 400)
                self.assertEqual(response.json()["error"]["code"], "INVALID_INPUT")
        recommend.assert_not_called()

    @patch("app.main.recommend_bundles")
    def test_provider_error(self, recommend):
        recommend.side_effect = LLMError("QUOTA_EXCEEDED", "Kuota habis.", 429)
        response = self.client.post("/api/v1/recommend-bundle", json={"budget":50000})
        self.assertEqual(response.status_code,429)
        self.assertEqual(response.json()["error"]["code"], "QUOTA_EXCEEDED")

    @patch("app.main.recommend_bundles")
    def test_mock_header(self, recommend):
        response = self.client.post("/api/v1/recommend-bundle",json={"budget":50000},headers={"X-Mock-Error":"503"})
        self.assertEqual(response.status_code,503)
        recommend.assert_not_called()


if __name__ == "__main__":
    unittest.main()
