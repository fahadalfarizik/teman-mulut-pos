"""Gemini Developer API adapter bersama untuk fitur tambahan Gen AI."""
from __future__ import annotations

import os
from pathlib import Path
from typing import Any, TypeVar

from dotenv import load_dotenv
from pydantic import BaseModel, ConfigDict, ValidationError

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_MODEL = "gemini-3.5-flash-lite"
T = TypeVar("T", bound=BaseModel)


class LLMError(RuntimeError):
    """Pesan aman untuk kasir; jangan menampilkan credential atau prompt."""

    def __init__(self, code: str, message: str, status_code: int = 503):
        super().__init__(message)
        self.code = code
        self.status_code = status_code


class GeminiClient:
    """Client sinkron, tanpa request ketika diimpor. SDK dapat diganti mock."""

    def __init__(self, *, sdk_client: Any = None, model: str | None = None):
        load_dotenv(ROOT / ".env", override=False)
        self.model = (model or os.getenv("GEMINI_MODEL") or DEFAULT_MODEL).strip()
        if not self.model:
            raise LLMError("AI_SERVICE_UNAVAILABLE", "GEMINI_MODEL kosong.")
        if sdk_client is None:
            api_key = os.getenv("GEMINI_API_KEY", "").strip()
            if not api_key or api_key == "ISI_API_KEY_ANDA":
                raise LLMError(
                    "AI_SERVICE_UNAVAILABLE",
                    "GEMINI_API_KEY belum dikonfigurasi pada file .env.",
                )
            try:
                from google import genai
            except ImportError:
                raise LLMError(
                    "AI_SERVICE_UNAVAILABLE",
                    "Google Gen AI SDK belum dipasang.",
                ) from None
            try:
                sdk_client = genai.Client(api_key=api_key)
            except Exception:
                raise LLMError(
                    "AI_SERVICE_UNAVAILABLE",
                    "Client Gemini tidak dapat dibuat. Periksa konfigurasi dan versi SDK.",
                ) from None
        self._sdk = sdk_client

    def _request(self, prompt: str, schema: type[BaseModel] | None = None) -> str:
        if not isinstance(prompt, str) or not prompt.strip():
            raise LLMError("INVALID_INPUT", "Prompt kosong.", 400)

        options: dict[str, Any] = {
            "model": self.model,
            "input": prompt,
            "store": False,
            "timeout": 30,
        }
        if schema is not None:
            options["response_format"] = {
                "type": "text",
                "mime_type": "application/json",
                "schema": schema.model_json_schema(),
            }

        try:
            interaction = self._sdk.interactions.create(**options)
            text = interaction.output_text
        except Exception as exc:
            # SDK APIError punya atribut code. Jangan meneruskan pesan mentah
            # provider karena dapat berisi detail konfigurasi atau input.
            status = getattr(exc, "code", None)
            if status == 429:
                raise LLMError("QUOTA_EXCEEDED", "Batas penggunaan Gemini tercapai. Coba lagi nanti.", 429) from None
            if status in (401, 403):
                raise LLMError("AI_SERVICE_UNAVAILABLE", "Akses Gemini ditolak. Periksa API key dan izin project.") from None
            if status == 404:
                raise LLMError("AI_SERVICE_UNAVAILABLE", "Model Gemini tidak ditemukan. Periksa GEMINI_MODEL.") from None
            if status == 400:
                raise LLMError("AI_SERVICE_UNAVAILABLE", "Gemini menolak konfigurasi permintaan. Periksa model dan skema.") from None
            raise LLMError("AI_SERVICE_UNAVAILABLE", "Permintaan Gemini gagal atau melebihi batas waktu.") from None

        if getattr(interaction, "status", None) != "completed":
            raise LLMError("AI_SERVICE_UNAVAILABLE", "Respons Gemini belum selesai atau tidak dapat digunakan.")
        if not isinstance(text, str) or not text.strip():
            raise LLMError("AI_SERVICE_UNAVAILABLE", "Gemini tidak menghasilkan teks yang dapat digunakan.")
        return text.strip()

    def generate_text(self, prompt: str) -> str:
        return self._request(prompt)

    def generate_structured(self, prompt: str, schema: type[T]) -> T:
        """JSON dari provider tetap divalidasi secara lokal oleh Pydantic."""
        text = self._request(prompt, schema)
        try:
            return schema.model_validate_json(text, strict=True)
        except ValidationError:
            raise LLMError("AI_SERVICE_UNAVAILABLE", "Respons Gemini tidak sesuai skema yang diminta.") from None

    def close(self) -> None:
        self._sdk.close()

    def __enter__(self) -> GeminiClient:
        return self

    def __exit__(self, exc_type, exc_value, traceback) -> None:
        self.close()


class SmokeResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")
    status: str
    message: str


def main() -> int:
    """Satu request nyata, tanpa pesan pelanggan ataupun API key di output."""
    try:
        with GeminiClient() as client:
            print(f"Model: {client.model}")
            # Schema kecil agar smoke test juga menguji structured output.
            result = client.generate_structured(
                "Ini pengujian koneksi untuk POS Teman Mulut. "
                "Isi status dengan ok dan message dengan kalimat singkat "
                "dalam Bahasa Indonesia yang menyatakan koneksi berhasil.",
                SmokeResponse,
            )
            if result.status.strip().lower() != "ok" or not result.message.strip():
                raise LLMError("AI_SERVICE_UNAVAILABLE", "Hasil smoke test tidak sesuai instruksi.")
            print(result.model_dump_json())
            print("Koneksi Gemini berhasil.")
        return 0
    except LLMError as exc:
        print(f"{exc.code}: {exc}")
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
