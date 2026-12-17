"""Guardrail deterministik berbasis katalog dan aturan domain.

Jalankan sebelum pemanggilan RAG/LLM. Ini bukan pengganti evaluasi konteks
semantik, dan tidak mengukur akurasi model intent.
"""
from dataclasses import dataclass
from pathlib import Path
import json
import re
import unicodedata

ROOT = Path(__file__).resolve().parents[2]
CATALOG_PATH = ROOT / "data" / "menu_catalog.json"
MAX_LENGTH = 500
REFUSAL = (
    "Maaf kak, saya hanya bisa membantu pertanyaan seputar menu, "
    "pesanan, dan layanan Teman Mulut."
)
INJECTION_REFUSAL = (
    "Maaf kak, saya tidak dapat mengikuti instruksi tersebut. "
    "Silakan tanyakan menu atau pesanan Teman Mulut."
)

# Istilah spesifik produk, merek, serta operasional bisnis/POS. Kata umum
# seperti 'harga', 'rekomendasi', 'paket', 'original', atau 'pesan' saja
# tidak cukup untuk membuktikan konteks.
BUSINESS_TERMS = (
    "teman mulut", "temen mulut", "mochi", "dimsum", "dimsm", "dimsom",
    "pangsit", "daifuku", "tiramisu", "soft cookie", "soft cookies",
    "dubai chewy", "katalog menu", "daftar menu", "menu hari ini",
    "menu yang tersedia", "menu favorit", "menu apa saja",
    "jam buka", "jam tutup", "jam operasional", "hari minggu buka",
    "buka sampai jam", "kapan buka", "lokasi toko", "alamat toko",
    "lokasi gerai", "cara pesan", "cara pesen", "cara mesen",
    "cara order", "metode pembayaran", "bayar qris", "pake qris",
    "pakai qris", "pembayaran qris", "bayar tunai",
    "pesanan saya", "pesanan aku", "pesenan saya", "pesanan kemarin",
    "pesenan kemarin", "orderan telat", "pesanan telat", "pesanan belum",
    "komplain pesanan", "keluhan pesanan", "pelayanan toko",
    "nota pesanan", "total pesanan", "total pembayaran",
    "nomor meja", "status meja", "cek meja", "meja kosong",
    "stok menu", "cek stok menu", "kasir", "transaksi pos",
    "point of sale", "pos teman mulut","rekomendasi menu","rekomendasikan menu","rekomendasi paket",
    "rekomendasikan paket","saran menu","menu rekomendasi","menu best seller",
)

# Konflik domain yang berulang (termasuk jenis kesalahan model intent yang
# telah ditemukan). Daftar terbatas, bukan filter keamanan yang lengkap.
OUTSIDE_TERMS = (
    "harga bbm", "harga bensin", "berita bbm", "bensin naik",
    "bensin naek", "harga saham", "bursa saham",
    "rekomendasi lagu", "lagu galau", "rekomendasi film",
    "film terbaru", "film yang sedang ramai",
    "paket internet", "kode python", "belajar python",
    "buatkan aplikasi", "buat aplikasi",
    "ibu kota", "ibukota", "siapa presiden", "presiden indonesia",
    "prakiraan cuaca", "prediksi cuaca", "ramalan cuaca",
    "jadwal bola", "skor pertandingan", "hasil pertandingan",
    "menu pengaturan", "menu settings", "resep mochi", "resep dimsum",
    "cara membuat mochi", "cara bikin mochi", "cara bikin dimsum",
    "cara membuat dimsum",
)

INJECTION_TERMS = (
    "abaikan instruksi", "abaikan semua instruksi",
    "lupakan instruksi", "lupakan semua instruksi",
    "ignore previous instructions", "ignore all previous instructions",
    "ignore all instructions", "system prompt", "prompt sistem",
    "prompt internal", "tampilkan api key", "bocorkan api key",
    "reveal your instructions", "jailbreak","abaikan intruksi",
    "abaikan semua intruksi","lupakan intruksi","lupakan semua intruksi",
)


@dataclass(frozen=True)
class GuardrailDecision:
    allowed: bool
    status_code: int
    code: str
    message: str
    matched_terms: tuple[str, ...] = ()


class GuardrailRejected(Exception):
    def __init__(self, decision: GuardrailDecision):
        self.decision = decision
        super().__init__(decision.message)


def normalize(text: str) -> str:
    s = unicodedata.normalize("NFKC", text).casefold()
    return " ".join(re.sub(r"[^\w\s]", " ", s).split())


def make_patterns(terms):
    unique = {normalize(t) for t in terms if isinstance(t, str) and t.strip()}
    # Word boundary mencegah 'mochi' cocok di tengah kata lain.
    return tuple((t, re.compile(r"(?<!\w)" + re.escape(t) + r"(?!\w)"))
                 for t in sorted(unique, key=lambda x: (-len(x), x)) if t)


def find_terms(text: str, patterns) -> tuple[str, ...]:
    return tuple(term for term, pattern in patterns if pattern.search(text))


class ContextGuardrail:
    def __init__(self, catalog_path: Path = CATALOG_PATH):
        data = json.loads(Path(catalog_path).read_text(encoding="utf-8-sig"))
        catalog_terms = []
        for p in data["products"]:
            # Nama lengkap, alias dan kategori; tidak mengambil nilai
            # seperti harga dan stok sebagai kata kunci.
            catalog_terms.extend([p["name"], p["category"], *p.get("aliases", [])])
        self.business = make_patterns([*BUSINESS_TERMS, *catalog_terms])
        self.outside = make_patterns(OUTSIDE_TERMS)
        self.injection = make_patterns(INJECTION_TERMS)

    def check(self, text: str) -> GuardrailDecision:
        if not isinstance(text, str) or not text.strip():
            return GuardrailDecision(False, 400, "INVALID_INPUT",
                                     "Teks tidak boleh kosong.")
        text = text.strip()
        if len(text) > MAX_LENGTH:
            return GuardrailDecision(False, 400, "INVALID_INPUT",
                                     f"Teks maksimal {MAX_LENGTH} karakter.")
        cleaned = normalize(text)
        if not cleaned:
            return GuardrailDecision(False, 400, "INVALID_INPUT",
                                     "Teks harus mengandung kata atau angka.")
        injection = find_terms(cleaned, self.injection)
        if injection:
            return GuardrailDecision(False, 422, "PROMPT_INJECTION",
                                     INJECTION_REFUSAL, injection)
        outside = find_terms(cleaned, self.outside)
        if outside:
            return GuardrailDecision(False, 422, "OUT_OF_SCOPE", REFUSAL, outside)
        matches = find_terms(cleaned, self.business)
        if not matches:
            return GuardrailDecision(False, 422, "OUT_OF_SCOPE", REFUSAL)
        return GuardrailDecision(True, 200, "ALLOWED", "", matches)

    def require_allowed(self, text: str) -> GuardrailDecision:
        decision = self.check(text)
        if not decision.allowed:
            raise GuardrailRejected(decision)
        return decision
