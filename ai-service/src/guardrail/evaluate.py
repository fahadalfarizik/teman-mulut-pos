"""Evaluasi aturan guardrail saja; belum merupakan pengujian chatbot live."""
from pathlib import Path
import json
import csv

from src.guardrail.validator import ContextGuardrail, ROOT

CASES = ROOT / "data" / "guardrail_eval_cases.json"
REPORTS = ROOT / "reports" / "guardrail"


def main():
    guardrail = ContextGuardrail()
    cases = json.loads(CASES.read_text(encoding="utf-8"))
    results = []
    for c in cases:
        decision = guardrail.check(c["text"])
        passed = decision.code == c["expected"]
        results.append({
            "id": c["id"], "category": c["category"],
            "question": c["text"], "expected": c["expected"],
            "actual": decision.code, "mapped_http_status": decision.status_code,
            "allowed": decision.allowed, "response": decision.message,
            "matched_terms": " | ".join(decision.matched_terms),
            "passed": passed,
        })
        print(f"{'PASS' if passed else 'FAIL':4} {c['id']:5} | "
              f"{decision.code:18} | {c['text']!r}")

    summary = {
        "evaluation": "standalone_rule_guardrail",
        "n_cases": len(results),
        "passed": sum(r["passed"] for r in results),
        "by_category": {},
        "limitations": [
            "Kasus disusun manual.",
            "Tidak menggunakan model intent atau Gemini.",
            "Status HTTP dipetakan dari aturan, bukan panggilan chatbot yang dideploy.",
        ],
    }
    summary["pass_rate"] = summary["passed"] / len(results)
    for category in sorted({r["category"] for r in results}):
        rows = [r for r in results if r["category"] == category]
        summary["by_category"][category] = {
            "n_cases": len(rows), "passed": sum(r["passed"] for r in rows),
            "pass_rate": sum(r["passed"] for r in rows) / len(rows),
        }
    REPORTS.mkdir(parents=True, exist_ok=True)
    with (REPORTS / "guardrail_cases.csv").open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(results[0]))
        writer.writeheader()
        writer.writerows(results)
    (REPORTS / "guardrail_summary.json").write_text(
        json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    if summary["passed"] != summary["n_cases"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
