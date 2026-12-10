"""Mock API AI POS Teman Mulut.

Semua respons di sini CONTOH (belum memakai model AI).
Bentuk request/response mengikuti dokumen Rancangan Fitur AI (draf kontrak).
Nanti isi tiap endpoint diganti dengan model asli tanpa mengubah bentuk responsnya.
"""
from typing import List, Optional

from fastapi import FastAPI, Header, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

MAX_TEXT = 500
MODEL_VERSION = "mock-v0"

app = FastAPI(
    title="API AI POS Teman Mulut (MOCK)",
    description="Versi contoh untuk integrasi tim Full-stack. Respons belum dari model asli.",
    version="0.1.0",
)

# ---------- Format error seragam ----------
ERRORS = {
    400: ("INVALID_INPUT", "Input tidak valid."),
    422: ("LOW_CONFIDENCE", "Keyakinan model rendah, mohon cek manual."),
    429: ("QUOTA_EXCEEDED", "Kuota API generatif habis."),
    500: ("INTERNAL_ERROR", "Terjadi kesalahan tak terduga."),
    503: ("AI_SERVICE_UNAVAILABLE", "Layanan AI sedang tidak tersedia."),
}


def error_response(status: int, message: Optional[str] = None) -> JSONResponse:
    code, default_msg = ERRORS[status]
    return JSONResponse(
        status_code=status,
        content={"error": {"code": code, "message": message or default_msg}},
    )


@app.exception_handler(RequestValidationError)
async def validation_handler(request: Request, exc: RequestValidationError):
    # Semua kesalahan validasi dijadikan 400 INVALID_INPUT agar seragam.
    first = exc.errors()[0]
    msg = first.get("msg", "Input tidak valid.")
    if first.get("type") == "string_too_short":
        msg = "Teks tidak boleh kosong."
    elif first.get("type") == "string_too_long":
        msg = f"Teks terlalu panjang (maksimal {MAX_TEXT} karakter)."
    return error_response(400, msg)


def simulate(x_mock_error: Optional[str]) -> Optional[JSONResponse]:
    """Untuk uji Full-stack: kirim header  X-Mock-Error: 429  (atau 422/500/503)."""
    if x_mock_error and x_mock_error.isdigit() and int(x_mock_error) in ERRORS:
        return error_response(int(x_mock_error))
    return None


# ---------- Skema ----------
class TextIn(BaseModel):
    text: str = Field(..., min_length=1, max_length=MAX_TEXT)


class QuestionIn(BaseModel):
    question: str = Field(..., min_length=1, max_length=MAX_TEXT)


class BundleIn(BaseModel):
    budget: int = Field(..., gt=0, description="Bujet dalam rupiah")
    people: Optional[int] = Field(None, gt=0)
    preference: Optional[str] = Field(None, max_length=MAX_TEXT)


class OrderItem(BaseModel):
    menu_id: str
    name: str
    qty: int
    matched: bool


class ExtractOrderOut(BaseModel):
    items: List[OrderItem]
    unmatched: List[str]
    note: str
    needs_review: bool


# ---------- Endpoint ----------
@app.get("/api/v1/health")
def health():
    return {"status": "ok", "model_version": MODEL_VERSION}


@app.post("/api/v1/predict-intent")
def predict_intent(body: TextIn, x_mock_error: Optional[str] = Header(None)):
    if (err := simulate(x_mock_error)):
        return err
    t = body.text.lower()
    # Tebakan kata kunci sederhana, hanya supaya Full-stack bisa uji tiap intent.
    if any(k in t for k in ["budget", "bujet", "anggaran", "rekomen", "saran"]):
        intent = "rekomendasi_paket"
    elif any(k in t for k in ["belum sampai", "blm dtg", "kecewa", "komplain", "basi"]):
        intent = "keluhan"
    elif any(k in t for k in ["harga", "brp", "berapa", "pedas", "isi"]):
        intent = "tanya_produk"
    elif any(k in t for k in ["pesan", "pesen", "order", "mau beli"]):
        intent = "pemesanan"
    else:
        intent = "lainnya"
    scores = {k: 0.01 for k in
              ["pemesanan", "tanya_produk", "rekomendasi_paket", "keluhan", "lainnya"]}
    scores[intent] = 0.96
    return {"intent": intent, "confidence": 0.96, "all_scores": scores}


@app.post("/api/v1/extract-order", response_model=ExtractOrderOut)
def extract_order(body: TextIn, x_mock_error: Optional[str] = Header(None)):
    if (err := simulate(x_mock_error)):
        return err
    return {
        "items": [
            {"menu_id": "MOCHI_MIX", "name": "Mochi Mix", "qty": 2, "matched": True},
            {"menu_id": "DIMSUM_MENTAI", "name": "Dimsum Mentai", "qty": 1, "matched": True},
        ],
        "unmatched": [],
        "note": "ambil jam 15.00",
        "needs_review": False,
    }


@app.post("/api/v1/recommend-bundle")
def recommend_bundle(body: BundleIn, x_mock_error: Optional[str] = Header(None)):
    if (err := simulate(x_mock_error)):
        return err
    return {
        "bundles": [
            {
                "title": "Paket Manis Hemat",
                "items": [
                    {"menu_id": "MOCHI_MIX", "qty": 1},
                    {"menu_id": "TIRAMISU", "qty": 2},
                ],
                "total_price": 50000,
                "reason": "Contoh respons. Total harga nanti dihitung dan divalidasi oleh kode.",
            }
        ]
    }


@app.post("/api/v1/ask-menu")
def ask_menu(body: QuestionIn, x_mock_error: Optional[str] = Header(None)):
    if (err := simulate(x_mock_error)):
        return err
    q = body.question.lower()
    if any(k in q for k in ["presiden", "cuaca", "bola", "politik"]):
        return {
            "answer": "Maaf kak, saya hanya bisa membantu soal menu dan pesanan Teman Mulut.",
            "sources": [],
            "in_scope": False,
        }
    return {
        "answer": "Dimsum Original dan Dimsum Keju tidak pedas.",
        "sources": ["DIMSUM_ORIGINAL", "DIMSUM_KEJU"],
        "in_scope": True,
    }