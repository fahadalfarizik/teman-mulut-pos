"""Unit test offline; tidak membutuhkan API key atau mengonsumsi kuota."""
import unittest
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from pydantic import BaseModel, ConfigDict

from src.llm.client import GeminiClient, LLMError


class ExampleResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")
    qty: int


class ProviderError(Exception):
    def __init__(self, code):
        self.code = code
        super().__init__("detail provider yang tidak boleh diteruskan")


class GeminiClientTests(unittest.TestCase):
    def setUp(self):
        self.sdk = MagicMock()
        self.sdk.interactions.create.return_value = SimpleNamespace(
            status="completed", output_text="Halo Teman Mulut"
        )
        self.client = GeminiClient(sdk_client=self.sdk, model="test-model")

    def test_generate_text(self):
        self.assertEqual(self.client.generate_text("halo"), "Halo Teman Mulut")
        self.sdk.interactions.create.assert_called_once_with(
            model="test-model", input="halo", store=False, timeout=30
        )

    def test_generate_structured(self):
        self.sdk.interactions.create.return_value.output_text = '{"qty": 2}'
        result = self.client.generate_structured("contoh", ExampleResponse)
        self.assertEqual(result.qty, 2)
        self.assertEqual(
            self.sdk.interactions.create.call_args.kwargs["response_format"]["mime_type"],
            "application/json",
        )

    def test_invalid_schema(self):
        for invalid in ['bukan JSON', '{"qty": "2"}', '{"qty": 2, "unknown": true}']:
            with self.subTest(invalid=invalid):
                self.sdk.interactions.create.return_value.output_text = invalid
                with self.assertRaises(LLMError):
                    self.client.generate_structured("contoh", ExampleResponse)

    def test_blank_input(self):
        with self.assertRaises(LLMError) as context:
            self.client.generate_text(" ")
        self.assertEqual(context.exception.status_code, 400)
        self.sdk.interactions.create.assert_not_called()

    def test_empty_response(self):
        self.sdk.interactions.create.return_value.output_text = ""
        with self.assertRaises(LLMError):
            self.client.generate_text("halo")

    def test_incomplete_response(self):
        self.sdk.interactions.create.return_value.status = "incomplete"
        with self.assertRaises(LLMError):
            self.client.generate_text("halo")

    def test_quota_and_api_error(self):
        for status, expected in [(429, "QUOTA_EXCEEDED"), (503, "AI_SERVICE_UNAVAILABLE"),
                                 (401, "AI_SERVICE_UNAVAILABLE"), (403, "AI_SERVICE_UNAVAILABLE"),
                                 (404, "AI_SERVICE_UNAVAILABLE"), (400, "AI_SERVICE_UNAVAILABLE")]:
            with self.subTest(status=status):
                self.sdk.interactions.create.side_effect = ProviderError(status)
                with self.assertRaises(LLMError) as context:
                    self.client.generate_text("halo")
                self.assertEqual(context.exception.code, expected)
                self.assertNotIn("detail provider", str(context.exception))

    def test_timeout(self):
        self.sdk.interactions.create.side_effect = TimeoutError()
        with self.assertRaises(LLMError) as context:
            self.client.generate_text("halo")
        self.assertEqual(context.exception.status_code, 503)

    def test_close(self):
        with self.client:
            pass
        self.sdk.close.assert_called_once()

    def test_missing_key(self):
        with patch("src.llm.client.load_dotenv"), patch.dict("os.environ", {"GEMINI_API_KEY": ""}):
            with self.assertRaises(LLMError) as context:
                GeminiClient()
        self.assertIn("belum dikonfigurasi", str(context.exception))


if __name__ == "__main__":
    unittest.main()
