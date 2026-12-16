"""API AI POS Teman Mulut.

/predict-intent memakai model asli (src/intent/service.py).
/recommend-bundle dan /extract-order memakai Gemini dan katalog. Tanya menu masih MOCK.
Jalankan dari folder ai-service:  uvicorn app.main:app --reload --port 8000
"""
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI, Header, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from src.catalog import CatalogError
from src.llm.client import LLMError
from src.recommendation.bundler import BundleInputError, BundleResponse, recommend_bundles
from src.order.extractor import ExtractOrderOut, OrderInputError, extract_order_data

from src.intent.service import (
    MAX_TEXT_LENGTH as MAX_TEXT,
    MODEL_VERSION,
    IntentService,
    InvalidInput,
    LowConfidence,
)

state = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    state["intent"] = IntentService()  # muat model sekali saat server mulai
    yield


app = FastAPI(
    title="API AI POS Teman Mulut",
    description="Intent, rekomendasi paket, dan ekstraksi pesanan: implementasi nyata. Tanya menu: mock.",
    version="0.4.0",
    lifespan=lifespan,
)

# ---------- Format error seragam ----------
ERRORS = {
    400: ("INVALID_INPUT", "Input tidak valid."),
    422: ("LOW_CONFIDENCE", "Keyakinan model rendah, mohon cek manual."),
    429: ("QUOTA_EXCEEDED", "Kuota API generatif habis."),
    500: ("INTERNAL_ERROR", "Terjadi kesalahan tak terduga."),
    503: ("AI_SERVICE_UNAVAILABLE", "Layanan AI sedang tidak tersedia."),
}


def error_response(status: int, message: Optional[str] = None, **extra) -> JSONResponse:
    code, default_msg = ERRORS[status]
    body = {"code": code, "message": message or default_msg, **extra}
    return JSONResponse(status_code=status, content={"error": body})


@app.exception_handler(RequestValidationError)
async def validation_handler(request: Request, exc: RequestValidationError):
    first = exc.errors()[0]
    msg = first.get("msg", "Input tidak valid.")
    if first.get("type") == "string_too_short":
        msg = "Teks tidak boleh kosong."
    elif first.get("type") == "string_too_long":
        msg = f"Teks terlalu panjang (maksimal {MAX_TEXT} karakter)."
    return error_response(400, msg)


@app.exception_handler(Exception)
async def unexpected_handler(request: Request, exc: Exception):
    return error_response(500)


def simulate(x_mock_error: Optional[str]) -> Optional[JSONResponse]:
    """Uji Full-stack: kirim header  X-Mock-Error: 429  (atau 422/500/503)."""
    if x_mock_error and x_mock_error.isdigit() and int(x_mock_error) in ERRORS:
        return error_response(int(x_mock_error))
    return None


# ---------- Skema ----------
class TextIn(BaseModel):
    text: str = Field(..., min_length=1, max_length=MAX_TEXT)


class QuestionIn(BaseModel):
    question: str = Field(..., min_length=1, max_length=MAX_TEXT)


class BundleIn(BaseModel):
    budget: int = Field(..., gt=0, strict=True, description="Bujet dalam rupiah")
    people: Optional[int] = Field(None, gt=0, strict=True)
    preference: Optional[str] = Field(None, max_length=MAX_TEXT)


# ---------- Endpoint ----------
@app.get("/api/v1/health")
def health():
    return {"status": "ok", "model_version": MODEL_VERSION}


@app.post("/api/v1/predict-intent")
def predict_intent(body: TextIn, x_mock_error: Optional[str] = Header(None)):
    if (err := simulate(x_mock_error)):
        return err
    try:
        return state["intent"].predict(body.text)
    except InvalidInput as e:
        return error_response(400, str(e))
    except LowConfidence as e:
        # Saran intent tetap dikirim agar POS bisa menampilkannya ke kasir.
        return error_response(422, suggested_intent=e.intent,
                              confidence=round(e.confidence, 4))


@app.post("/api/v1/extract-order", response_model=ExtractOrderOut)
def extract_order(body: TextIn, x_mock_error: Optional[str] = Header(None)):
    if (err := simulate(x_mock_error)):
        return err
    try:
        return extract_order_data(body.text)
    except OrderInputError as exc:
        return error_response(400, str(exc))
    except CatalogError:
        return error_response(503, "Katalog menu belum tersedia atau tidak valid.")
    except LLMError as exc:
        return error_response(exc.status_code, str(exc))


@app.post("/api/v1/recommend-bundle", response_model=BundleResponse)
def recommend_bundle(body: BundleIn, x_mock_error: Optional[str] = Header(None)):
    if (err := simulate(x_mock_error)):
        return err
    try:
        return recommend_bundles(body.budget, body.people, body.preference)
    except BundleInputError as exc:
        return error_response(400, str(exc))
    except CatalogError:
        return error_response(503, "Katalog menu belum tersedia atau tidak valid.")
    except LLMError as exc:
        return error_response(exc.status_code, str(exc))


@app.post("/api/v1/ask-menu")
def ask_menu(body: QuestionIn, x_mock_error: Optional[str] = Header(None)):
    if (err := simulate(x_mock_error)):
        return err
    # MOCK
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