"""Evaluasi end-to-end fitur B melalui FastAPI yang sedang berjalan.

python -m scripts.evaluate_ai_features
Tidak memerlukan API key dalam skrip ini. Request normal memakai Gemini
melalui FastAPI, sedangkan X-Mock-Error hanya simulasi. Pakai data sintetis.
"""
from __future__ import annotations

import argparse
import json
import time
from datetime import datetime
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from src.catalog import MenuCatalog, CatalogError


CASES = [
    {"id":"B01","feature":"bundle","body":{"budget":50000,"people":3,"preference":"yang manis"},
     "status":200,"kind":"bundles","llm_expected":True},
    {"id":"B02","feature":"bundle","body":{"budget":75000,"people":4,"preference":"dimsum dan pangsit"},
     "status":200,"kind":"bundles","llm_expected":True},
    {"id":"B03","feature":"bundle","body":{"budget":1000,"people":1},
     "status":200,"kind":"empty","llm_expected":False},
    {"id":"B04","feature":"bundle","body":{"budget":0},"status":400,"kind":"error",
     "code":"INVALID_INPUT","llm_expected":False},
    {"id":"B05","feature":"bundle","body":{"budget":50000},"status":429,"kind":"error",
     "code":"QUOTA_EXCEEDED","mock":429,"llm_expected":False},
    {"id":"E01","feature":"extract","body":{"text":"Kak pesan mochi mix isi 3 sebanyak 2 paket, dimsum mentai 1 paket, ambil jam 3 sore."},
     "status":200,"kind":"extraction","items":{"MOCHI_MIX_3":2,"DIMSUM_MENTAI_6":1},
     "review":False,"note":"ambil jam 3 sore","llm_expected":True},
    {"id":"E02","feature":"extract","body":{"text":"Kak pesan mochi mix 2 ya"},
     "status":200,"kind":"extraction","items":{},"review":True,"unmatched_contains":"mochi mix",
     "llm_expected":True},
    {"id":"E03","feature":"extract","body":{"text":"Pesan pizza 1 dan dimsum mentai 1 paket"},
     "status":200,"kind":"extraction","items":{"DIMSUM_MENTAI_6":1},"review":True,
     "unmatched_contains":"pizza","llm_expected":True},
    {"id":"E04","feature":"extract","body":{"text":"Kak pesan dimsum mentai ya"},
     "status":200,"kind":"extraction","items":{},"review":True,"llm_expected":True},
    {"id":"E05","feature":"extract","body":{"text":"Dimsum mentai harganya berapa?"},
     "status":200,"kind":"extraction","items":{},"review":True,"llm_expected":True},
    {"id":"E06","feature":"extract","body":{"text":""},
     "status":400,"kind":"error","code":"INVALID_INPUT","llm_expected":False},
    {"id":"E07","feature":"extract","body":{"text":"Pesan dimsum mentai 1 paket"},
     "status":503,"kind":"error","code":"AI_SERVICE_UNAVAILABLE","mock":503,"llm_expected":False},
]
ROUTES = {"bundle":"/api/v1/recommend-bundle","extract":"/api/v1/extract-order"}
ROOT = Path(__file__).resolve().parents[1]


def request(base_url, path, body=None, mock=None):
    headers = {"Accept": "application/json"}
    data = None
    if body is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
    if mock is not None:
        headers["X-Mock-Error"] = str(mock)
    req = Request(base_url.rstrip("/") + path, data=data, headers=headers)
    try:
        with urlopen(req, timeout=75) as resp:
            status, raw = resp.status, resp.read()
    except HTTPError as exc:
        status, raw = exc.code, exc.read()
    try:
        return status, json.loads(raw)
    except (json.JSONDecodeError, UnicodeError):
        return status, {"_non_json": raw.decode("utf-8", errors="replace")[:1500]}


def menu_quantities(items, catalog, *, extraction=False):
    issues = []
    result = {}
    if not isinstance(items, list):
        return result, ["items bukan list"]
    for row in items:
        if not isinstance(row, dict):
            issues.append("item bukan object")
            continue
        menu_id, qty = row.get("menu_id"), row.get("qty")
        product = catalog.get(menu_id)
        if product is None or product.menu_id != menu_id:
            issues.append(f"menu_id tidak valid: {menu_id!r}")
            continue
        if type(qty) is not int or qty <= 0:
            issues.append(f"qty tidak valid untuk {menu_id}")
            continue
        if product.requires_variant_confirmation:
            issues.append(f"varian belum dikonfirmasi: {menu_id}")
        if product.available is False or (product.stock is not None and qty > product.stock):
            issues.append(f"item tidak tersedia/stok kurang: {menu_id}")
        if menu_id in result:
            issues.append(f"menu_id berulang: {menu_id}")
            continue
        if extraction and (row.get("matched") is not True or row.get("name") != product.name):
            issues.append(f"hasil pencocokan tidak sesuai katalog: {menu_id}")
        result[menu_id] = qty
    return result, issues


def normalize_note(value: str) -> str:
    """Abaikan kapitalisasi, spasi luar, dan satu titik di akhir kalimat.

    Angka, waktu, satuan, dan tanda baca internal tetap dibandingkan.
    """
    return value.strip().removesuffix(".").rstrip().casefold()


def check(case, status, body, catalog):
    if status != case["status"]:
        return [f"HTTP {status}, diharapkan {case['status']}"]
    if not isinstance(body, dict):
        return ["response bukan object JSON"]
    kind = case["kind"]
    if kind == "error":
        err = body.get("error")
        return [] if isinstance(err, dict) and err.get("code") == case["code"] else [
            f"error.code bukan {case['code']}"
        ]
    if kind == "empty":
        return [] if body.get("bundles") == [] else ["bundles seharusnya kosong"]
    if kind == "bundles":
        bundles = body.get("bundles")
        if not isinstance(bundles, list) or not 1 <= len(bundles) <= 3:
            return ["diharapkan 1–3 paket"]
        errors, signatures = [], set()
        for i, bundle in enumerate(bundles, 1):
            if not isinstance(bundle, dict):
                errors.append(f"paket {i} bukan object")
                continue
            quantities, problems = menu_quantities(bundle.get("items"), catalog)
            errors.extend(f"paket {i}: {p}" for p in problems)
            if not quantities:
                errors.append(f"paket {i} kosong")
                continue
            signature = tuple(sorted(quantities.items()))
            if signature in signatures:
                errors.append(f"paket {i} duplikat")
            signatures.add(signature)
            total = catalog.calculate_total(quantities)
            if type(bundle.get("total_price")) is not int or bundle["total_price"] != total:
                errors.append(f"paket {i}: harga tidak sesuai katalog ({total})")
            if total > case["body"]["budget"]:
                errors.append(f"paket {i} melebihi budget")
            for field in ("title", "reason"):
                if not isinstance(bundle.get(field), str) or not bundle[field].strip():
                    errors.append(f"paket {i}: {field} kosong/tidak valid")
        return errors
    if kind == "extraction":
        actual, errors = menu_quantities(body.get("items"), catalog, extraction=True)
        if actual != case["items"]:
            errors.append(f"items aktual {actual!r}, target {case['items']!r}")
        if body.get("needs_review") is not case["review"]:
            errors.append(f"needs_review harus {case['review']}")
        note = body.get("note")
        if not isinstance(note, str):
            errors.append("note bukan string")
        elif "note" in case:
            actual_note = normalize_note(note)
            expected_note = normalize_note(case["note"])
            if actual_note != expected_note:
                errors.append(f"catatan aktual {note!r}, target {case['note']!r}")
        unmatched = body.get("unmatched")
        if not isinstance(unmatched, list) or not all(isinstance(x,str) for x in unmatched):
            errors.append("unmatched harus list string")
        else:
            if case["review"] and not unmatched:
                errors.append("unmatched seharusnya berisi alasan review")
            if not case["review"] and unmatched:
                errors.append("unmatched harus kosong")
            frag = case.get("unmatched_contains")
            if frag and not any(frag.casefold() in x.casefold() for x in unmatched):
                errors.append(f"unmatched tidak menyebut {frag!r}")
        return errors
    raise ValueError(f"kind tak dikenal: {kind}")


def write_reports(outdir, feature, info, records):
    outdir.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().astimezone()
    name = f"ai_feature_evaluation_{feature}_{stamp.strftime('%Y%m%d_%H%M%S_%f')}"
    passed = sum(r["passed"] for r in records)
    report = {"timestamp":stamp.isoformat(), **info, "total":len(records), "passed":passed,
              "failed":len(records)-passed, "cases":records}
    json_path = outdir / (name + ".json")
    json_path.write_text(json.dumps(report, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    md_path = outdir / (name + ".md")
    lines = ["# Evaluasi End-to-End Fitur AI Teman Mulut", "", f"Waktu: {report['timestamp']}",
             f"Endpoint: {info['base_url']}", f"Scope: {feature}",
             f"Mode evaluasi: {info.get('evaluation_mode', 'request baru')}",
             f"Hasil: **{passed}/{len(records)} skenario lulus**.", "",
             "| ID | Fitur | Mode | HTTP | Status | Durasi (s) |", "|---|---|---|---:|---|---:|"]
    for r in records:
        mode = "Simulasi error" if r["case"].get("mock") else (
            "Request generatif" if r["case"]["llm_expected"] else "Validasi lokal"
        )
        lines.append(f"| {r['case']['id']} | {r['case']['feature']} | {mode} | "
                     f"{r['status'] if r['status'] is not None else '-'} | "
                     f"{'LULUS' if r['passed'] else 'GAGAL'} | {r['seconds']:.2f} |")
    if info.get("source_report"):
        lines.extend(["", f"Laporan sumber: {info['source_report']}",
                      f"Waktu request asli: {info.get('source_timestamp')}",
                      f"Hasil sebelumnya pada kasus terpilih: {info['previous_passed']}/{len(records)} lulus.",
                      "Evaluasi ulang dilakukan dari status HTTP dan respons tersimpan; tidak ada request API baru.",
                      "Kriteria catatan: abaikan satu titik terminal, spasi luar dan kapitalisasi. "
                      "Isi, angka, dan tanda baca internal tetap diperiksa. "
                      "Katalog lokal digunakan untuk validasi ulang harga dan ID; pastikan katalog tidak berubah sejak request asli."])
    lines.extend(["", "## Rincian kegagalan"])
    failed = [r for r in records if not r["passed"]]
    lines.extend(
        f"- {r['case']['id']}: {'; '.join(r['issues'])}" for r in failed
    )
    if not failed:
        lines.append("- Tidak ada kegagalan pada skenario ini.")
    lines.extend([
        "", "## Batasan",
        "- Request normal dikirim ke server target. Tes dengan X-Mock-Error merupakan simulasi, bukan bukti kegagalan provider nyata.",
        "- Hasil mengukur kelulusan skenario ini, bukan akurasi generalisasi model atau kualitas produksi.",
        "- Bundling memeriksa ID, quantity, total, dan budget. Relevansi selera/porsi masih perlu tinjauan manual.",
        "- Ekstraksi dibandingkan dengan jawaban yang diharapkan pada pesan sintetis; tidak mewakili seluruh variasi chat asli.",
        "- Ketersediaan dan harga produksi wajib diperiksa kasir dari sumber resmi.",
        "- Durasi mencakup komunikasi lokal dan pemrosesan server/provider.",
        "- Rincian request dan response aktual direkam pada file JSON pasangan laporan ini.",
    ])
    md_path.write_text("\n".join(lines)+"\n", encoding="utf-8")
    return json_path, md_path, passed


def recheck_report(source: Path, outdir: Path, feature: str) -> int:
    """Evaluasi ulang bukti aktual yang tersimpan, tanpa memanggil server."""
    try:
        catalog = MenuCatalog.load()
        original = json.loads(source.read_text(encoding="utf-8"))
        if not isinstance(original, dict) or not isinstance(original.get("cases"), list):
            raise ValueError("Format laporan evaluasi tidak valid.")
        expected = {case["id"]: case for case in CASES}
        records = []
        seen = set()
        for old in original["cases"]:
            case = old["case"]
            # Pertahankan definisi skenario asli dan cegah ID ganda.
            if case != expected.get(case.get("id")) or case["id"] in seen:
                raise ValueError(f"Skenario tidak sesuai paket evaluasi: {case.get('id')}")
            seen.add(case["id"])
            if feature != "all" and case["feature"] != feature:
                continue
            issues = check(case, old["status"], old["response"], catalog)
            records.append({
                **old,
                "previous_passed": old["passed"],
                "previous_issues": old.get("issues", []),
                "passed": not issues,
                "issues": issues,
            })
        if not records:
            raise ValueError("Tidak ada skenario yang cocok dengan filter.")
    except (OSError, UnicodeError, ValueError, KeyError, TypeError) as exc:
        print(f"Gagal membaca atau memeriksa laporan: {exc}")
        return 2

    scope = feature
    if feature == "all":
        features = {r["case"]["feature"] for r in records}
        if len(features) == 1:
            scope = next(iter(features))

    info = {
        "base_url": original.get("base_url", "tidak tercatat"),
        "health": original.get("health"),
        "evaluation_mode": "recheck_offline",
        "source_report": source.name,
        "source_timestamp": original.get("timestamp"),
        "previous_passed": sum(r["previous_passed"] for r in records),
        "note_normalization": "Abaikan satu titik terminal, spasi luar, dan kapitalisasi.",
    }
    print("Evaluasi ulang offline: tidak mengirim request ke FastAPI/Gemini.")
    for r in records:
        print(f"{r['case']['id']}: {'PASS' if r['passed'] else 'FAIL'} | "
              f"Sebelumnya {'PASS' if r['previous_passed'] else 'FAIL'}")
        for issue in r["issues"]:
            print(f"  - {issue}")
    json_path, md_path, passed = write_reports(outdir, scope + "_recheck", info, records)
    print(f"\nHasil sebelumnya: {info['previous_passed']}/{len(records)} lulus.")
    print(f"Hasil evaluasi ulang: {passed}/{len(records)} lulus.")
    print(f"JSON: {json_path}\nMarkdown: {md_path}")
    return 0 if passed == len(records) else 1


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="http://127.0.0.1:8000")
    parser.add_argument("--feature", choices=["all","bundle","extract"], default="all")
    parser.add_argument("--delay", type=float, default=2.0, help="Jeda antarskenario (detik).")
    parser.add_argument("--report-dir", type=Path, default=ROOT/"reports")
    parser.add_argument("--recheck-report", type=Path, help="Nilai ulang response laporan JSON lama tanpa request API.")
    args = parser.parse_args()
    if args.recheck_report is not None:
        return recheck_report(args.recheck_report, args.report_dir, args.feature)
    if args.delay < 0:
        parser.error("--delay harus nonnegatif.")
    try:
        catalog = MenuCatalog.load()
        health_status, health_body = request(args.base_url, "/api/v1/health")
    except (URLError, OSError, CatalogError) as exc:
        print(f"Server/katalog belum siap: {exc}")
        return 2
    if health_status != 200 or not isinstance(health_body, dict) or health_body.get("status") != "ok":
        print(f"Health check gagal: HTTP {health_status}: {health_body}")
        return 2
    selected = [c for c in CASES if args.feature=="all" or c["feature"]==args.feature]
    print(f"Server siap. Menjalankan {len(selected)} skenario. "
          f"{sum(c['llm_expected'] for c in selected)} request normal diperkirakan memakai Gemini.", flush=True)
    records = []
    for i, case in enumerate(selected):
        started = time.monotonic()
        status, body = None, None
        try:
            status, body = request(args.base_url, ROUTES[case["feature"]], case["body"], case.get("mock"))
            issues = check(case, status, body, catalog)
        except (URLError, OSError, CatalogError, ValueError) as exc:
            issues = [f"Koneksi/validasi gagal: {exc}"]
        seconds = round(time.monotonic()-started, 3)
        record = {"case":case,"status":status,"response":body,"seconds":seconds,
                  "passed":not issues,"issues":issues}
        records.append(record)
        print(f"{case['id']}: {'PASS' if record['passed'] else 'FAIL'} | HTTP {status} | {seconds:.2f}s", flush=True)
        for issue in issues:
            print(f"  - {issue}", flush=True)
        if i+1 < len(selected):
            time.sleep(args.delay)

    json_path, md_path, passed = write_reports(
        args.report_dir, args.feature, {"base_url":args.base_url,"health":health_body}, records
    )
    print(f"\nHasil: {passed}/{len(records)} lulus.")
    print(f"JSON: {json_path}\nMarkdown: {md_path}")
    return 0 if passed == len(records) else 1


if __name__ == "__main__":
    raise SystemExit(main())
