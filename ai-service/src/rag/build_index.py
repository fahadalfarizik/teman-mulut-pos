"""Bangun atau gunakan kembali indeks persisten katalog."""
from src.rag.knowledge_base import load_knowledge_base
from src.rag.embeddings import MenuEmbedder
from src.rag.vector_store import MenuVectorStore


def main():
    kb = load_knowledge_base()
    print(f"Memuat {len(kb.documents)} dokumen dari katalog {kb.schema_version}.")
    embedder = MenuEmbedder()
    store = MenuVectorStore(kb, embedder)
    n = store.build()
    print(f"Jumlah dokumen dalam ChromaDB: {n}")
    print(f"Embedding: {embedder.model_name}")
    print(f"Koleksi: {store.collection_name}")


if __name__ == "__main__":
    main()
