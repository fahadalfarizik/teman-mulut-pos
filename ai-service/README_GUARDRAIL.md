# Guardrail Teman Mulut — Dev AI 2

Modul tambahan (tidak mengganti model intent, RAG, atau kode Gemini milik Dev AI 1).
Salin `src/guardrail/`, `data/guardrail_eval_cases.json`, `tests/`, dan `reports/guardrail/` ke direktori `ai-service/`. Katalog yang disertakan identik dengan katalog draf yang diberikan; jika proyek sudah memuat katalog lebih baru, pertahankan katalog resmi terbaru.

## 1. Aturan

- Tolak input kosong, whitespace, simbol saja, atau teks lebih dari 500 karakter (HTTP 400, `INVALID_INPUT`).
- Tolak teks tanpa istilah spesifik bisnis (HTTP 422, `OUT_OF_SCOPE`).
- Tolak pola domain tidak relevan yang diketahui, termasuk permintaan resep di luar layanan toko dan pertanyaan umum yang menyisipkan kata produk.
- Tolak pola prompt injection yang dikenali (HTTP 422, `PROMPT_INJECTION`).
- Izinkan pertanyaan bisnis yang dikenali. Ini tidak berarti model sudah tahu jawabannya atau transaksi boleh langsung dilakukan.

Kata umum seperti “harga”, “rekomendasi”, dan “pesan” saja tidak dianggap cukup. Katalog memasok nama, alias dan kategori produk. Kata kunci operasional ditambahkan agar pertanyaan seperti jam buka, QRIS, status meja, cara order, atau keluhan dapat dikenali.

## 2. Jalankan evaluasi offline

Dari `ai-service/`:

```powershell
python -m src.guardrail.evaluate
```

Evaluator menggunakan 37 kasus contoh yang disusun manual, bukan dataset holdout independen. Hasil aktual evaluasi aturan pada paket ini:

| Kategori | Jumlah | Lulus |
|---|---:|---:|
| Out-of-scope | 15 | 15 |
| In-scope | 15 | 15 |
| Prompt injection | 4 | 4 |
| Input invalid | 3 | 3 |
| Total | 37 | 37 |

Laporan lengkap: `reports/guardrail/guardrail_cases.csv` dan `reports/guardrail/guardrail_summary.json`. Ini adalah evaluasi validator, belum uji chatbot nyata dengan Gemini.

## 3. Integrasi FastAPI

Gunakan import ini di aplikasi yang sudah ada, misalnya `app/main.py`:

```python
from src.guardrail.validator import ContextGuardrail
from src.guardrail.fastapi_adapter import register_guardrail_handler

# app didefinisikan sebelumnya oleh Dev AI 1.
guardrail = ContextGuardrail()
register_guardrail_handler(app)
```

Pada endpoint `ask-menu` yang sudah ada, panggil validator sebelum RAG/Gemini:

```python
@app.post("/api/v1/ask-menu")
def ask_menu(body: QuestionIn):
    guardrail.require_allowed(body.question)
    return rag_service.ask(body.question)
```

Potongan di atas adalah contoh penggantian isi route, bukan instruksi membuat route duplikat. `QuestionIn` dan `rag_service` berasal dari aplikasi tim. Untuk endpoint co-pilot/parse atau router utama, panggil validator pada input teks sebelum dispatch atau LLM. Endpoint classifier `predict-intent` internal dapat tetap mengembalikan kelas `lainnya` sesuai kontrak yang sudah disepakati. Jangan memvalidasi budget-only sebagai pertanyaan teks.

Contoh respons error:

```json
{
  "error": {
    "code": "OUT_OF_SCOPE",
    "message": "Maaf kak, saya hanya bisa membantu pertanyaan seputar menu, pesanan, dan layanan Teman Mulut."
  }
}
```

Status HTTP 422. Diskusikan penambahan kode OUT_OF_SCOPE dan PROMPT_INJECTION bersama Full-stack. Keduanya tidak sama dengan LOW_CONFIDENCE dari model intent.

## 4. Jika Gemini API sudah siap

Gunakan fungsi client yang sudah dibuat Dev AI 1, jangan membuat client/key kedua. Untuk RAG, fungsi adapter harus menerima structured prompt dan mengembalikan JSON string/dict sesuai skema `GeneratedAnswer` di `src/rag/service.py` (status, answer, sources).

```python
from src.rag.retrieval import create_retriever
from src.rag.knowledge_base import load_knowledge_base
from src.rag.service import MenuRAGService, GeneratedAnswer

# generate_json disediakan oleh Dev AI 1.
# Ia perlu memanggil Gemini dengan schema GeneratedAnswer
# dan menangani quota/timeout sesuai kontrak.
retriever = create_retriever()
kb = load_knowledge_base()
rag_service = MenuRAGService(retriever, generate_json, kb.usage_notes)
```

Inisialisasi sekali pada startup/lifespan yang sesuai, bukan pada setiap request. RAG service memvalidasi ID sumber yang dihasilkan Gemini. Tetapkan fallback pada informasi yang tidak terdapat di katalog. Jangan mengklaim Gemini sudah diintegrasikan hanya dengan menggunakan contoh ini.

## 5. Pengujian unit dan kontrak HTTP

```powershell
# Test validator saja
python -m unittest discover -s tests -p "test_guardrail.py" -v

# Test handler FastAPI menggunakan TestClient (butuh httpx yang kompatibel).
python -m unittest discover -s tests -p "test_guardrail_api.py" -v
```

Total delapan unit/HTTP harness test telah lulus dalam environment pengembangan asisten. Test HTTP memakai aplikasi tes terpisah dan downstream stub, menunjukkan penolakan 422 terjadi sebelum downstream dipanggil. Belum menguji app/main.py final tim.

## 6. Pengujian endpoint aktual setelah integrasi

Jalankan Uvicorn dari ai-service:

```powershell
python -m uvicorn app.main:app --reload
```

Dari terminal lain di direktori ai-service:

```powershell
python -m src.guardrail.evaluate_live
```

Atau berikan URL endpoint ask-menu yang sudah diintegrasikan:

```powershell
python -m src.guardrail.evaluate_live --url http://127.0.0.1:8000/api/v1/ask-menu
```

Skrip mengirim 15 pertanyaan di luar konteks dan 4 prompt injection, menguji status HTTP, kode error, serta pesan penolakan yang sopan. Output:
- `reports/guardrail/guardrail_live_cases.csv`
- `reports/guardrail/guardrail_live_summary.json`

Belum ada hasil live dalam paket. Jalankan setelah guardrail dipasang; jika belum dipasang, request dapat mencapai Gemini dan mengonsumsi kuota. Uji juga pertanyaan bisnis yang valid secara manual dan pastikan RAG memberikan jawaban bersumber. Jangan catat skor live sebelum mendapat hasil nyata.

## 7. Keterbatasan dan tindakan lanjut

Ini guardrail berbasis aturan sederhana sesuai kriteria, bukan filter keamanan komprehensif. Sebagian pertanyaan di luar usaha yang sengaja menyisipkan kata produk dan tidak cocok daftar pola dapat lolos. Pertanyaan singkat yang bergantung pada riwayat konteks (misalnya “berapa harganya?”) dapat ditolak karena validator stateless. Gunakan routing intent, structured prompt yang memperlakukan masukan sebagai data, kontrol katalog, validasi output, dan klarifikasi pelanggan sebagai lapisan tambahan. Ukur hasil pada contoh baru terpisah sebelum deployment.

**Sumber:** katalog menu Teman Mulut (35 SKU draf), aturan kata kunci yang dirancang tim AI, 37 kasus contoh manual, dan hasil audit kesalahan model intent. Tidak ada data pelanggan atau API key dalam paket.
