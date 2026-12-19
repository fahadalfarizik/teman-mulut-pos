"""Evaluasi retrieval dengan label SKU manual (bukan evaluasi generator)."""
import argparse
import csv
import json

from src.rag.knowledge_base import ROOT, load_knowledge_base
from src.rag.retrieval import create_retriever

CASES = ROOT / "data" / "rag_eval_cases.json"
REPORTS = ROOT / "reports" / "rag"


def score(expected: list[str], actual: list[str]) -> dict:
    if not expected:
        raise ValueError("Label expected_ids tidak boleh kosong.")
    relevant = set(expected)
    found = relevant.intersection(actual)
    first = next((i for i, mid in enumerate(actual, 1) if mid in relevant), None)
    return {
        "hit": int(bool(found)),
        "recall": len(found) / len(relevant),
        "mrr": 1 / first if first else 0.0,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--top-k", type=int, default=5)
    k = parser.parse_args().top_k
    if k < 1:
        parser.error("--top-k harus positif.")
    cases = json.loads(CASES.read_text(encoding="utf-8"))
    known = {d.menu_id for d in load_knowledge_base().documents}
    if not cases or any(not set(c["expected_ids"]).issubset(known)
                        or not c["expected_ids"] for c in cases):
        raise ValueError("Label kasus evaluasi tidak konsisten dengan katalog.")
    retriever = create_retriever()
    rows = []
    for case in cases:
        q, expected = case["question"], case["expected_ids"]
        hits = retriever.retrieve(q, k)
        actual = [h.menu_id for h in hits]
        metrics = score(expected, actual)
        rows.append({
            "question": q, "expected_ids": "|".join(expected),
            "retrieved_ids": "|".join(actual), **metrics,
        })
        print(f"{metrics['hit']} | {q} | {', '.join(actual)}")
    n = len(rows)
    summary = {
        "n_cases": n, "top_k": k,
        "embedding_model": retriever.store.embedder.model_name,
        "catalog_fingerprint": retriever.store.kb.fingerprint,
        "hit_at_k": sum(r["hit"] for r in rows) / n,
        "recall_at_k": sum(r["recall"] for r in rows) / n,
        "mrr_at_k": sum(r["mrr"] for r in rows) / n,
    }
    REPORTS.mkdir(parents=True, exist_ok=True)
    with (REPORTS / "retrieval_cases.csv").open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    (REPORTS / "retrieval_metrics.json").write_text(
        json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
