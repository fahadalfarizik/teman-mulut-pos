# RAG katalog Teman Mulut — handoff Dev AI 2

Modul tambahan untuk `ai-service`. Tidak mengganti classifier intent, Mock API, atau file requirements utama. Generation dilakukan oleh Gemini API milik Dev AI 1 melalui adapter; tidak ada API key maupun respons AI dummy sebagai fallback pada implementasi ini.

## 1. Struktur dan instalasi

Salin isi paket ke folder `ai-service/` yang sudah ada, gabungkan folder `src/`, `data/`, dan `tests/`. Katalog `menu_catalog.json` merupakan salinan persis katalog yang diberikan (35 SKU, 9 kategori, schema 1.0-draft). Jika sudah ada versi katalog yang lebih baru, pertahankan versi yang disepakati tim lalu perbarui label kasus evaluasi jika perlu.

Jalankan dari folder `ai-service/` dengan virtual environment aktif:

```powershell
python -m pip install -r requirements-rag.txt
python -m pip check
python -m pip show chromadb sentence-transformers pydantic
```

Catat versi dependensi yang benar-benar berhasil dipasang dalam requirements bersama tim. Jika instalasi di Python 3.13 mengalami masalah wheel/dependensi, jangan menghapus environment model intent: uji environment terpisah (misalnya Python 3.12) dan pastikan kompatibilitas versi scikit-learn/model tersimpan sebelum menggabungkan deployment.

Model `intfloat/multilingual-e5-small` diunduh dari Hugging Face pada penggunaan pertama dan dijalankan secara lokal pada CPU. Pastikan koneksi internet dan ruang disk untuk download model serta dependensi PyTorch. Tidak memerlukan Gemini API key untuk retrieval.

## 2. Tahap 1 — Knowledge base

```powershell
python -m src.rag.knowledge_base
```

Seharusnya menghasilkan 35 dokumen untuk katalog yang disertakan. Satu SKU memiliki satu dokumen yang menyimpan nama, alias, kategori, harga per unit jual, jumlah isi (jika diketahui), dan catatan katalog. Setiap dokumen memiliki metadata ID dan sumber price list.

Katalog berstatus draf. Harga, ID database, serta pemisahan enam SKU yang masih perlu konfirmasi harus divalidasi bersama Full-stack/UMKM. Jangan mengasumsikan stok, bahan, tingkat pedas, alergen, atau informasi operasional dari field yang kosong.

## 3. Tahap 2 — Embedding dan ChromaDB

```powershell
python -m src.rag.build_index
```

Embedding E5 menggunakan prefix `passage: ` untuk dokumen dan `query: ` untuk pertanyaan serta vektor ternormalisasi. ChromaDB memakai cosine distance dan menyimpan vektor ke `storage/chroma/`. Nama koleksi dibentuk dari fingerprint katalog serta nama embedding model untuk mencegah penggunaan indeks lama setelah katalog berubah. Koleksi lama tidak otomatis dihapus.

Tambahkan baris ini pada .gitignore repositori agar indeks lokal yang dapat dibangun ulang tidak masuk Git:

```gitignore
ai-service/storage/chroma/
```

## 4. Tahap 3 — Retrieval

```powershell
python -m src.rag.retrieval "Berapa harga dimsum original isi empat?" --top-k 5
python -m src.rag.retrieval "Mochi mix isi 3 dan isi 6 harganya berapa?" --top-k 5
```

Periksa apakah SKU yang relevan muncul. Similarity adalah 1 minus cosine distance, bukan probabilitas/kepercayaan classifier intent. Tidak ada ambang similarity universal; jangan memakai threshold intent 0.45 pada RAG. Top-k hanya mengambil kandidat, belum membuktikan pertanyaan berada dalam domain.

## 5. Tahap 4 — Evaluasi retrieval

```powershell
python -m src.rag.evaluate --top-k 5
```

Terdapat 12 pertanyaan contoh dengan label SKU manual berdasarkan katalog draf. Output yang akan dibuat:

- `reports/rag/retrieval_cases.csv`: pertanyaan, expected IDs, retrieved IDs, dan metrik tiap kasus.
- `reports/rag/retrieval_metrics.json`: Hit@k (proporsi pertanyaan yang mendapat minimal satu SKU target), Recall@k (rata-rata bagian SKU target yang ditemukan), MRR@k (rata-rata reciprocal rank SKU target pertama).

Tidak ada skor retrieval hasil model asli yang dicantumkan dalam paket. Kasus ini adalah baseline evaluasi katalog, bukan bukti kualitas pada chat pelanggan asli. Setelah membandingkan konfigurasi, gunakan pertanyaan baru untuk validasi akhir. Perlu uji tambahan untuk pertanyaan ambigu, informasi tidak tersedia, kategori dengan banyak SKU, variasi bahasa, dan kasus di luar usaha.

## 6. Tahap 5 — Integrasi generation (Dev AI 1 dan Dev AI 2)

Dev AI 1 perlu menyediakan fungsi `generate_json(prompt: str) -> str | dict` yang memanggil Gemini, meminta structured output, dan mengembalikan JSON/dict sesuai skema `GeneratedAnswer` pada `src/rag/service.py`. Gunakan timeout, error handling, dan API key lokal dari modul Gemini tim. Jangan kirim data pelanggan sensitif; konteks katalog sudah cukup untuk tanya-jawab menu.

Contoh inisialisasi di dalam kode FastAPI/titik integrasi (fungsi `generate_json` diberikan oleh Dev AI 1, belum ada dalam paket):

```python
from src.rag.knowledge_base import load_knowledge_base
from src.rag.retrieval import create_retriever
from src.rag.service import MenuRAGService, GeneratedAnswer

# Lakukan sekali saat startup, reuse service untuk request berikutnya.
retriever = create_retriever()
kb = load_knowledge_base()
# Gunakan schema berikut pada adapter Gemini sesuai SDK/API tim.
schema = GeneratedAnswer.model_json_schema()
rag_service = MenuRAGService(retriever, generate_json, kb.usage_notes)

# Endpoint POST /api/v1/ask-menu dengan field question
result = rag_service.ask("Berapa harga dimsum original isi empat?")
# result: dict dengan answer, sources, in_scope (sesuai Mock API)
```

Structured prompt disediakan pada `prompts.py`. Respons generasi divalidasi; field `sources` hanya boleh memuat ID yang ada di hasil retrieval. Status `out_of_scope` menghasilkan penolakan sopan, dan `insufficient_context` menghasilkan pesan bahwa informasi belum tersedia. Validasi ID sumber tidak membuktikan bahwa klaim faktual dalam answer sudah benar; evaluasi jawaban dan guardrail independen tetap diperlukan. RAG tidak membuat transaksi atau memodifikasi database POS. Untuk harga dan stok final, backend/kasir harus melakukan konfirmasi.

Dev AI 1 harus memetakan error input, output invalid, timeout dan quota ke format HTTP yang disepakati (400/422/429/503/500). Jangan mengklaim integrasi Gemini, serving online, routing atau 10 uji guardrail sudah lulus hanya dengan memasang modul retrieval.

## 7. Pengujian

```powershell
python -m unittest discover -s tests -p "test_rag_offline.py" -v
```

Delapan pengujian offline pada katalog, konversi hasil pencarian, metrik, validasi output serta contoh penolakan telah lulus menggunakan fake store/fake generator. Pengujian tersebut tidak memakai embedding real, ChromaDB real, atau Gemini API. Untuk membuktikan kriteria RAG, jalankan tahap 1–4 dengan dependensi asli, lalu integrasikan generation dan uji jawaban berdasarkan katalog.

## 8. Sumber

- Knowledge base: katalog JSON Teman Mulut yang diberikan; ditranskripsi dari `pricelist 1.webp` dan `pricelist 2.webp`. Tanggal harga belum diketahui, SKU adalah usulan teknis dan beberapa varian perlu konfirmasi.
- Model embedding pretrained: https://huggingface.co/intfloat/multilingual-e5-small
- Sentence Transformers: https://www.sbert.net/
- ChromaDB: https://cookbook.chromadb.dev/core/collections/ dan https://cookbook.chromadb.dev/core/configuration/
- Pydantic: https://docs.pydantic.dev/
- Kasus evaluasi: 12 pertanyaan contoh yang disusun manual dari katalog, bukan log pelanggan asli.
- Generation yang direncanakan: Gemini API dari Dev AI 1 (model/version dicatat setelah integrasi).

Masukkan sumber, konfigurasi, hasil retrieval aktual, dan hasil uji end-to-end setelah tersedia dalam README utama.
