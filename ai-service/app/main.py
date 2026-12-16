"""API AI POS Teman Mulut.

/predict-intent memakai model asli (src/intent/service.py).
/recommend-bundle dan /extract-order memakai Gemini dan katalog.
/ask-menu memakai RAG, Gemini structured output, dan context guardrail.
/route-intent memakai model intent untuk dispatch ke fitur yang sesuai.
Jalankan dari folder ai-service:  uvicorn app.main:app --reload --port 8000
"""
from contextlib import asynccontextmanager
import logging
from typing import Any, Literal, Optional

from fastapi import FastAPI, Header, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from src.catalog import CatalogError
from src.llm.client import GeminiClient, LLMError
from src.recommendation.bundler import BundleInputError, BundleResponse, recommend_bundles
from src.order.extractor import ExtractOrderOut, OrderInputError, extract_order_data

from src.guardrail.validator import (
    ContextGuardrail,
    GuardrailDecision,
    GuardrailRejected,
    REFUSAL,
)
from src.guardrail.fastapi_adapter import register_guardrail_handler
from src.rag.knowledge_base import load_knowledge_base
from src.rag.retrieval import create_retriever
from src.rag.service import (
    GeneratedAnswer, InvalidGeneratedAnswer, MenuRAGService,
)

from src.intent.router import UnsupportedIntent, dispatch_intent
from src.intent.service import (
    MAX_TEXT_LENGTH as MAX_TEXT,
    MODEL_VERSION,
    IntentService,
    InvalidInput,
    LowConfidence,
)

state = {}
logger = logging.getLogger(__name__)


def generate_rag_json(prompt: str) -> dict:
    """Gunakan adapter Gemini yang sudah dibuat Dev AI 1."""
    # Client dibuat per request agar error API key/kuota tidak membuat
    # endpoint intent atau health ikut gagal saat startup.
    with GeminiClient() as client:
        return client.generate_structured(prompt, GeneratedAnswer).model_dump()


def require_guardrail() -> ContextGuardrail:
    guardrail = state.get("guardrail")
    if guardrail is None:
        raise LLMError(
            "AI_SERVICE_UNAVAILABLE",
            "Guardrail atau katalog belum tersedia. Silakan coba lagi nanti.",
        )
    return guardrail


def check_bundle_preference(preference: str | None) -> None:
    """Budget/people sudah memiliki konteks bisnis dari endpoint bundle.

    Preferensi singkat seperti 'tidak pedas' tetap diizinkan. Tolak
    injection, input invalid, atau pola luar domain yang eksplisit.
    """
    if preference is None or not preference.strip():
        return
    decision = require_guardrail().check(preference)
    if not decision.allowed and (
        decision.code != "OUT_OF_SCOPE" or decision.matched_terms
    ):
        raise GuardrailRejected(decision)


@asynccontextmanager
async def lifespan(app: FastAPI):
    state.clear()
    state["intent"] = IntentService()  # model ML dimuat satu kali
    state["guardrail"] = None
    state["rag"] = None
    try:
        state["guardrail"] = ContextGuardrail()
    except Exception as exc:
        # Jangan mencetak data pelanggan, prompt, atau credential.
        logger.error("Guardrail gagal dimuat (%s).", type(exc).__name__)
    if state["guardrail"] is not None:
        try:
            kb = load_knowledge_base()
            retriever = create_retriever()
            state["rag"] = MenuRAGService(
                retriever, generate_rag_json, kb.usage_notes
            )
        except Exception as exc:
            # Jika Chroma/model embedding tidak siap, endpoint lain
            # tetap hidup dan /ask-menu akan mengembalikan 503.
            logger.error("RAG gagal dimuat (%s).", type(exc).__name__)
    try:
        yield
    finally:
        state.clear()


app = FastAPI(
    title="API AI POS Teman Mulut",
    description="Intent, ekstraksi pesanan, rekomendasi paket, RAG tanya menu, guardrail, dan intent routing.",
    version="0.6.0",
    lifespan=lifespan,
)
register_guardrail_handler(app)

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


class RouteIntentIn(TextIn):
    budget: Optional[int] = Field(None, gt=0, strict=True, description="Anggaran rupiah; diperlukan untuk rekomendasi paket")
    people: Optional[int] = Field(None, gt=0, strict=True)
    preference: Optional[str] = Field(None, max_length=MAX_TEXT)


class RouteIntentOut(BaseModel):
    intent: Literal["tanya_produk", "pemesanan", "rekomendasi_paket", "keluhan", "lainnya"]
    confidence: float = Field(ge=0, le=1)
    status: Literal["completed", "needs_clarification", "requires_human"]
    action: Literal["ask_menu", "extract_order", "recommend_bundle", "handoff_to_cashier", "fallback"]
    data: Any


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
        require_guardrail().require_allowed(body.text)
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
        check_bundle_preference(body.preference)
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
    try:
        # Tolak terlebih dahulu, tanpa menjalankan embedding/Gemini.
        require_guardrail().require_allowed(body.question)
        rag = state.get("rag")
        if rag is None:
            return error_response(
                503, "Layanan tanya menu belum tersedia. Silakan coba lagi nanti."
            )

        result = rag.ask(body.question)
        if not result.get("in_scope", True):
            # Lapisan kedua: generative RAG dapat menolak pertanyaan
            # yang lolos aturan kata kunci awal.
            raise GuardrailRejected(GuardrailDecision(
                False, 422, "OUT_OF_SCOPE", REFUSAL
            ))
        return result
    except InvalidGeneratedAnswer:
        return error_response(
            503, "Jawaban AI tidak dapat divalidasi. Silakan coba lagi nanti."
        )
    except LLMError as exc:
        return error_response(exc.status_code, str(exc))


@app.post(
    "/api/v1/route-intent",
    response_model=RouteIntentOut,
    summary="Klasifikasi intent dan jalankan fitur yang sesuai",
    responses={
        400: {"description": "Input tidak valid"},
        422: {"description": "Confidence rendah atau guardrail menolak input"},
        429: {"description": "Kuota layanan generatif habis"},
        500: {"description": "Kesalahan internal"},
        503: {"description": "Model atau layanan AI belum tersedia"},
    },
)
def route_intent(body: RouteIntentIn, x_mock_error: Optional[str] = Header(None)):
    if (err := simulate(x_mock_error)):
        return err
    try:
        # Semua input bebas harus melewati guardrail, termasuk preference
        # opsional. Jangan memanggil LLM jika input ditolak.
        require_guardrail().require_allowed(body.text)
        check_bundle_preference(body.preference)
        intent_service = state.get("intent")
        if intent_service is None:
            return error_response(503, "Model intent belum tersedia.")
        prediction = intent_service.predict(body.text)
        # Panggilan fungsi internal, bukan request HTTP baru. Header mock
        # tidak perlu diteruskan setelah diperiksa di awal.
        return dispatch_intent(
            prediction, body.text,
            ask_menu=lambda text: ask_menu(QuestionIn(question=text), x_mock_error=None),
            extract_order=lambda text: extract_order(TextIn(text=text), x_mock_error=None),
            recommend_bundle=lambda budget, people, preference: recommend_bundle(
                BundleIn(budget=budget, people=people, preference=preference),
                x_mock_error=None,
            ),
            budget=body.budget,
            people=body.people,
            preference=body.preference,
        )
    except InvalidInput as exc:
        return error_response(400, str(exc))
    except LowConfidence as exc:
        return error_response(422, suggested_intent=exc.intent,
                              confidence=round(exc.confidence, 4))
    except UnsupportedIntent:
        return error_response(503, "Label model intent belum didukung oleh routing.")
    except LLMError as exc:
        return error_response(exc.status_code, str(exc))
