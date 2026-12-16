"""ChromaDB persistent local. Embedding dihitung eksplisit oleh E5."""
import hashlib
from pathlib import Path

from src.rag.knowledge_base import ROOT, KnowledgeBase

STORAGE_PATH = ROOT / "storage" / "chroma"


class MenuVectorStore:
    def __init__(self, kb: KnowledgeBase, embedder,
                 storage_path: Path = STORAGE_PATH):
        import chromadb
        self.kb = kb
        self.embedder = embedder
        token = hashlib.sha256(
            (kb.fingerprint + ":" + embedder.model_name).encode()
        ).hexdigest()[:20]
        self.collection_name = "teman_mulut_menu_" + token
        self.client = chromadb.PersistentClient(path=str(storage_path))
        self.collection = self.client.get_or_create_collection(
            name=self.collection_name,
            embedding_function=None,
            configuration={"hnsw": {"space": "cosine"}},
            metadata={
                "embedding_model": embedder.model_name,
                "catalog_sha256": kb.fingerprint,
            },
        )

    def build(self) -> int:
        docs = self.kb.documents
        # Koleksi memiliki nama berdasarkan versi katalog dan model.
        ids = [d.menu_id for d in docs]
        indexed_ids = set(self.collection.get()["ids"])
        if indexed_ids != set(ids):
            vectors = self.embedder.encode_documents([d.text for d in docs])
            self.collection.upsert(
                ids=ids, documents=[d.text for d in docs],
                metadatas=[d.metadata for d in docs],
                embeddings=vectors,
            )
            # Jangan diam-diam mencampur produk dari sumber berbeda.
            if set(self.collection.get()["ids"]) != set(ids):
                raise RuntimeError("Indeks tidak konsisten dengan katalog.")
        return self.collection.count()

    def search(self, question: str, top_k: int):
        if self.collection.count() == 0:
            raise RuntimeError("Indeks belum dibangun.")
        vector = self.embedder.encode_query(question)
        return self.collection.query(
            query_embeddings=[vector],
            n_results=min(top_k, self.collection.count()),
            include=["documents", "metadatas", "distances"],
        )
