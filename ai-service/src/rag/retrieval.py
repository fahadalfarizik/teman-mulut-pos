"""Pencarian semantik dan CLI untuk inspeksi hasil retrieval."""
from dataclasses import dataclass
import argparse

from src.rag.embeddings import MenuEmbedder
from src.rag.knowledge_base import load_knowledge_base
from src.rag.vector_store import MenuVectorStore


@dataclass(frozen=True)
class RetrievalHit:
    menu_id: str
    text: str
    metadata: dict
    distance: float

    @property
    def similarity(self) -> float:
        # Cosine similarity = 1 - cosine distance, bukan probabilitas.
        return 1.0 - self.distance


def validate_question(question: str) -> str:
    if not isinstance(question, str) or not question.strip():
        raise ValueError("Pertanyaan tidak boleh kosong.")
    question = question.strip()
    if len(question) > 500:
        raise ValueError("Pertanyaan maksimal 500 karakter.")
    return question


class MenuRetriever:
    def __init__(self, store, default_top_k: int = 5):
        self.store = store
        self.default_top_k = default_top_k

    def retrieve(self, question: str, top_k: int | None = None) -> list[RetrievalHit]:
        q = validate_question(question)
        k = self.default_top_k if top_k is None else top_k
        if type(k) is not int or k < 1:
            raise ValueError("top_k harus bilangan bulat positif.")
        result = self.store.search(q, k)
        return [
            RetrievalHit(str(id_), str(doc), dict(meta), float(distance))
            for id_, doc, meta, distance in zip(
                result["ids"][0], result["documents"][0],
                result["metadatas"][0], result["distances"][0],
            )
        ]


def create_retriever() -> MenuRetriever:
    kb = load_knowledge_base()
    store = MenuVectorStore(kb, MenuEmbedder())
    store.build()
    return MenuRetriever(store)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("question")
    parser.add_argument("--top-k", type=int, default=5)
    args = parser.parse_args()
    r = create_retriever()
    for i, hit in enumerate(r.retrieve(args.question, args.top_k), 1):
        print(f"\n{i}. {hit.menu_id} | similarity={hit.similarity:.4f}")
        print(hit.text)


if __name__ == "__main__":
    main()
