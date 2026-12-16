"""Pemetaan guardrail ke format error Mock API yang sudah disepakati."""
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from src.guardrail.validator import GuardrailRejected


async def guardrail_exception_handler(
    request: Request, exc: GuardrailRejected
) -> JSONResponse:
    decision = exc.decision
    return JSONResponse(
        status_code=decision.status_code,
        content={"error": {"code": decision.code, "message": decision.message}},
    )


def register_guardrail_handler(app: FastAPI) -> None:
    app.add_exception_handler(GuardrailRejected, guardrail_exception_handler)
