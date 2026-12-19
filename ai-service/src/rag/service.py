"""RAG retrieval + generation adapter. API proprietary dimiliki Dev AI 1."""
from typing import Callable, Literal
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from src.rag.retrieval import validate_question
from src.rag.prompts import build_prompt

REFUSAL = "Maaf kak, saya hanya bisa membantu seputar menu dan pesanan Teman Mulut."
UNKNOWN = "Maaf kak, informasi itu belum tersedia di katalog. Silakan konfirmasi kepada kasir."


class GeneratedAnswer(BaseModel):
    model_config = ConfigDict(extra="forbid")
    status: Literal[
        "answered", "needs_clarification", "insufficient_context", "out_of_scope"
    ]
    answer: str = Field(min_length=1, max_length=1500)
    sources: list[str]


class InvalidGeneratedAnswer(ValueError):
    """Respons generatif tidak valid atau mencantumkan sumber yang tidak relevan."""


# Adapter harus mengembalikan dict/JSON sesuai GeneratedAnswer.
Generator = Callable[[str], str | dict]


class MenuRAGService:
    def __init__(self, retriever, generate_json: Generator, usage_notes: list[str]):
        self.retriever = retriever
        self.generate_json = generate_json
        self.usage_notes = usage_notes

    def ask(self, question: str, top_k: int = 5) -> dict:
        q = validate_question(question)
        hits = self.retriever.retrieve(q, top_k)
        if not hits:
            return {"answer": UNKNOWN, "sources": [], "in_scope": True}
        prompt = build_prompt(q, hits, self.usage_notes)
        raw = self.generate_json(prompt)
        try:
            data = (GeneratedAnswer.model_validate_json(raw)
                    if isinstance(raw, str) else GeneratedAnswer.model_validate(raw))
        except (ValidationError, TypeError, ValueError) as exc:
            raise InvalidGeneratedAnswer("Format respons AI tidak valid.") from exc

        ids = {h.menu_id for h in hits}
        if not set(data.sources).issubset(ids):
            raise InvalidGeneratedAnswer("Respons AI memakai ID di luar konteks.")
        if data.status == "out_of_scope":
            return {"answer": REFUSAL, "sources": [], "in_scope": False}
        if data.status == "insufficient_context":
            return {"answer": UNKNOWN, "sources": [], "in_scope": True}
        if data.status == "answered" and not data.sources:
            raise InvalidGeneratedAnswer("Jawaban faktual tidak memiliki sumber.")
        if not data.answer.strip():
            raise InvalidGeneratedAnswer("Jawaban AI kosong.")
        return {
            "answer": data.answer.strip(),
            "sources": list(dict.fromkeys(data.sources)),
            "in_scope": True,
        }
