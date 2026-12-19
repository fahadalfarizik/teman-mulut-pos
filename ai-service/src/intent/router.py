"""Dispatch hasil model intent ke fitur yang tepat; tidak melatih model baru."""
from typing import Any, Callable
from fastapi.responses import Response


class UnsupportedIntent(ValueError):
    """Label model belum didukung oleh kontrak routing."""


def dispatch_intent(
    prediction: dict,
    text: str,
    *,
    ask_menu: Callable[[str], Any],
    extract_order: Callable[[str], Any],
    recommend_bundle: Callable[[int, int | None, str | None], Any],
    budget: int | None = None,
    people: int | None = None,
    preference: str | None = None,
) -> dict | Response:
    """Eksekusi hanya fitur yang dipilih, tanpa HTTP request ke localhost.

    Input harus sudah divalidasi, lolos guardrail dan lolos confidence
    threshold. Output error dari feature handler diteruskan tanpa perubahan.
    """
    intent = prediction["intent"]
    result = {
        "intent": intent,
        "confidence": prediction["confidence"],
        "status": "completed",
    }
    if intent == "tanya_produk":
        action = "ask_menu"
        data = ask_menu(text)
    elif intent == "pemesanan":
        action = "extract_order"
        data = extract_order(text)
    elif intent == "rekomendasi_paket":
        action = "recommend_bundle"
        if budget is None:
            return {
                **result,
                "status": "needs_clarification",
                "action": action,
                "data": {
                    "message": "Kak, berapa anggaran paket yang diinginkan dalam rupiah?",
                    "required_fields": ["budget"],
                },
            }
        data = recommend_bundle(budget, people, preference)
    elif intent == "keluhan":
        return {
            **result,
            "status": "requires_human",
            "action": "handoff_to_cashier",
            "data": {
                "message": "Maaf atas kendalanya, Kak. Silakan hubungi kasir Teman Mulut agar keluhan dapat ditangani.",
                "requires_human": True,
            },
        }
    elif intent == "lainnya":
        return {
            **result,
            "status": "needs_clarification",
            "action": "fallback",
            "data": {
                "message": "Boleh diperjelas, Kak? Saya dapat membantu informasi menu, pesanan, rekomendasi paket, dan keluhan terkait Teman Mulut.",
            },
        }
    else:
        raise UnsupportedIntent(intent)

    if isinstance(data, Response):
        return data
    return {**result, "action": action, "data": data}
