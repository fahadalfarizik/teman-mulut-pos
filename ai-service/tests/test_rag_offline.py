"""Pengujian logika lokal tanpa download model, Chroma, atau API key."""
import json
import unittest
from src.rag.knowledge_base import load_knowledge_base
from src.rag.retrieval import MenuRetriever, RetrievalHit
from src.rag.service import MenuRAGService, InvalidGeneratedAnswer
from src.rag.evaluate import score


class FakeStore:
    def search(self, question, top_k):
        return {
            "ids": [["DIMSUM_ORIGINAL_4"]],
            "documents": [["Dimsum Original Isi 4: Rp15.000"]],
            "metadatas": [[{"name": "Dimsum Original Isi 4"}]],
            "distances": [[0.15]],
        }


class FakeRetriever:
    def retrieve(self, question, top_k):
        return MenuRetriever(FakeStore()).retrieve(question, top_k)


class TestRagOffline(unittest.TestCase):
    def test_catalog(self):
        kb = load_knowledge_base()
        self.assertEqual(len(kb.documents), 35)
        self.assertEqual(len({d.menu_id for d in kb.documents}), 35)
        d = next(d for d in kb.documents if d.menu_id == "DIMSUM_ORIGINAL_4")
        self.assertEqual(d.metadata["price"], 15000)
        self.assertEqual(d.metadata["pack_size"], 4)
        self.assertNotIn("stock", d.metadata)
        self.assertEqual(sum(d.metadata["requires_variant_confirmation"]
                             for d in kb.documents), 6)

    def test_retrieval_conversion(self):
        hit = MenuRetriever(FakeStore()).retrieve("dimsum")[0]
        self.assertEqual(hit.menu_id, "DIMSUM_ORIGINAL_4")
        self.assertAlmostEqual(hit.similarity, .85)

    def test_blank_question(self):
        with self.assertRaises(ValueError):
            MenuRetriever(FakeStore()).retrieve("   ")

    def test_metrics(self):
        self.assertEqual(score(["a", "b"], ["x", "a"]),
                         {"hit": 1, "recall": .5, "mrr": .5})

    def test_answer(self):
        def generator(prompt):
            self.assertIn("DIMSUM_ORIGINAL_4", prompt)
            return json.dumps({"status": "answered", "answer": "Rp15.000, kak.",
                               "sources": ["DIMSUM_ORIGINAL_4"]})
        svc = MenuRAGService(FakeRetriever(), generator, [])
        self.assertEqual(svc.ask("Harga dimsum original isi 4?")["sources"],
                         ["DIMSUM_ORIGINAL_4"])

    def test_invented_source(self):
        svc = MenuRAGService(FakeRetriever(), lambda _: {
            "status": "answered", "answer": "Rp1", "sources": ["FAKE_ID"]
        }, [])
        with self.assertRaises(InvalidGeneratedAnswer):
            svc.ask("Harga dimsum?")

    def test_missing_source(self):
        svc = MenuRAGService(FakeRetriever(), lambda _: {
            "status": "answered", "answer": "Rp1", "sources": []
        }, [])
        with self.assertRaises(InvalidGeneratedAnswer):
            svc.ask("Harga dimsum?")

    def test_refusal(self):
        svc = MenuRAGService(FakeRetriever(), lambda _: {
            "status": "out_of_scope", "answer": "Jawaban tidak relevan", "sources": []
        }, [])
        self.assertFalse(svc.ask("Siapa presiden?")["in_scope"])


if __name__ == "__main__":
    unittest.main()
