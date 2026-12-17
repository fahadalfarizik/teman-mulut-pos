# Dokumentasi AI Engineer B — POS Teman Mulut

**Program:** ASAH 2026 — Dicoding  
**Tim:** A26-CS124  
**Peran:** Gen AI, AI Engineer B  
**Pembaruan:** 17 Desember 2026  
**Branch:** `feat/ai-order-bundling`  
**Referensi implementasi yang telah di-push:** commit `232ec58` (kode AI Engineer B), di atas `fe2e84e` dan baseline intent model AI Engineer A.

> Dokumen ini melengkapi README utama AI service. Detail dataset intent, preprocessing, perbandingan model, metrik klasifikasi, dan RAG menjadi bagian dokumentasi AI Engineer A. Hasil pengujian di bawah berasal dari lingkungan lokal pengembangan sebelumnya; commit baru sudah terunggah, tetapi pengujian ulang pada branch baru, deployment, dan integrasi dengan Backend belum dinyatakan selesai.

## 1. Latar belakang dan kontribusi

Teman Mulut merupakan UMKM makanan dan minuman. Berdasarkan rancangan awal tim yang merujuk wawancara UMKM tanggal 25 Oktober 2026, kasir perlu membaca dan menyalin pesanan dari beberapa kanal serta menghitung harga secara manual. Pemilik juga membutuhkan rekomendasi paket menu berdasarkan permintaan atau bujet pelanggan.

AI Engineer B mengembangkan:
- Katalog menu terstruktur dari pricelist yang diberikan oleh UMKM.
- Adapter Gemini yang digunakan bersama oleh fitur generatif.
- Ekstraksi teks pesanan menjadi draf item terstruktur.
- Rekomendasi kombinasi produk sesuai bujet.
- Serving fitur melalui FastAPI, validasi hasil AI, format error, dokumentasi Swagger, dan kontrak API.
- Unit/API tests serta evaluasi skenario fitur.

Sasaran pengguna adalah kasir dan pemilik UMKM. AI menghasilkan **draf atau saran, bukan transaksi final**. Kasir tetap memeriksa hasil dan Backend menghitung ulang harga berdasarkan katalog resmi sebelum transaksi.

## 2. Data, sumber, dan batasan

| Sumber | Kegunaan | Status dan keterbatasan |
| --- | --- | --- |
| Pricelist langsung dari UMKM: `pricelist 1.webp` dan `pricelist 2.webp` | Nama menu, kategori, harga, isi paket | Data primer, ditranskripsi ke `data/menu_catalog.json`. Tanggal berlaku harga belum diketahui. File gambar sumber tersedia pada tim; belum termasuk dalam commit ini. |
| Rancangan Fitur AI POS Teman Mulut | Kebutuhan, alur, dan kontrak awal endpoint | Draf tim, mencatat kebutuhan UMKM dan pembagian integrasi. |
| Dataset intent dari tim Data Science | Model klasifikasi intent untuk memahami maksud pesan | Dokumentasi sumber, split, dan metrik final merupakan tanggung jawab AI Engineer A; lihat README utama dan laporan model. |
| Skenario uji yang disusun untuk proyek | Menguji bundling dan ekstraksi termasuk input ambigu, tidak dikenal, dan error | Data sintetis/manual dalam `scripts/evaluate_ai_features.py` dan `tests/`; bukan percakapan pelanggan nyata atau dataset benchmark representatif. |
| Gemini Developer API (Google) | Menghasilkan kandidat bundling dan hasil ekstraksi terstruktur | Model yang digunakan selama pengujian lokal: `gemini-3.5-flash-lite`, sesuai konfigurasi dan log pengujian. Ketersediaan model dan kuota bergantung pada akun/provider. |

### Katalog menu

Katalog memuat **35 entri** dalam **9 kategori**: Mochi (6), Daifuku Mochi (8), Soft Cookies (6), Dimsum (4), Dubai Chewy Mochi (3), Pangsit Ayam (2), Mochi Mix Varian (2), Mochi Birthday (2), dan Tiramisu (2).

| Field | Keterangan |
| --- | --- |
| `menu_id` | ID unik teknis AI (belum merupakan SKU final database POS). |
| `name`, `aliases`, `category` | Nama resmi dari gambar, alias teknis untuk pencocokan, dan kategori. |
| `price` | Harga integer rupiah per unit jual. |
| `pack_size` | Isi paket jika eksplisit tercantum; jika tidak, `null`. |
| `stock`, `available` | Informasi stok dan ketersediaan; `null` berarti belum diketahui. |
| `description`, `attributes` | Informasi tambahan jika tersedia; informasi yang belum diketahui tidak boleh ditebak. |
| `requires_variant_confirmation` | Penanda varian sementara yang perlu dikonfirmasi kepada pemilik UMKM. |
| `source` | Referensi gambar dan baris pricelist yang menjadi sumber entri. |

Enam entri hasil pemisahan tiga baris varian bergaris miring ditandai perlu konfirmasi dan tidak dipakai sebagai pilihan pasti. Contoh produk: `DIMSUM_ORIGINAL_4` Rp15.000 (isi 4), `MOCHI_MIX_3` Rp20.000 (isi 3), dan `MOCHI_MIX_6` Rp40.000 (isi 6). Kuantitas `qty` selalu berarti **jumlah unit jual**, bukan jumlah potong isi paket. Nama umum yang ambigu harus dikonfirmasi, bukan dipilih otomatis.

Katalog bukan inventaris real-time. Tim Full-stack dan UMKM perlu menyepakati pemetaan `menu_id` ke product ID database, harga, stok, varian, dan atribut produk sebelum digunakan untuk transaksi produksi.

## 3. Teknologi dan sumber eksternal

| Komponen | Kegunaan | Sumber resmi/upstream |
| --- | --- | --- |
| Python | Bahasa pemrograman; project sebelumnya dijalankan dalam environment Python 3.12 | https://www.python.org/ |
| Gemini Developer API | Model generation untuk fitur tambahan, bukan pengganti intent classifier | https://ai.google.dev/gemini-api/docs |
| Google Gen AI SDK (`google-genai`) | Adapter komunikasi API, termasuk panggilan `interactions.create` | https://github.com/googleapis/python-genai |
| FastAPI | REST API dan dokumentasi OpenAPI/Swagger | https://fastapi.tiangolo.com/ |
| Uvicorn | ASGI server | https://www.uvicorn.org/ |
| Pydantic (`>=2,<3`) | Validasi skema input/output dan JSON terstruktur | https://docs.pydantic.dev/ |
| python-dotenv | Membaca konfigurasi environment lokal | https://pypi.org/project/python-dotenv/ |
| HTTPX | Dependency untuk pengujian FastAPI TestClient, jika belum ikut terpasang | https://www.python-httpx.org/ |
| Python unittest | Unit test dan mock dari standard library | https://docs.python.org/3/library/unittest.html |
| Python json, pathlib, dataclasses, re, urllib, time, argparse | Validasi katalog, operasi file, pencocokan, HTTP dan laporan evaluasi | https://docs.python.org/3/library/ |

Dependency model intent seperti scikit-learn, pandas, numpy, scipy, joblib, dan matplotlib mengikuti `requirements.txt` dan dokumentasi AI Engineer A. Dependency tambahan B berada di `requirements-llm.txt`. Versi pasti dependency yang terpasang pada branch baru masih perlu dicatat dari `pip show`; dokumen ini tidak menebak versi yang tidak tercatat. Hindari upgrade sembarangan terhadap dependency yang digunakan model intent terlatih.

## 4. Arsitektur dan implementasi

Arsitektur target (integrasi online belum terverifikasi):

```mermaid
flowchart TD
    F[Frontend POS React] --> B[Backend POS Express]
    B --> A[AI Service FastAPI]
    B --> D[(Database POS)]
    A --> I[Intent model - Engineer A]
    A --> E[Order extractor]
    A --> R[Bundle recommender]
    A -. target .-> Q[RAG ask-menu - Engineer A]
    E --> L[Gemini client]
    R --> L
    E --> C[Katalog JSON]
    R --> C
    L --> G[Gemini Developer API]
```

Frontend akan mengakses Express, bukan Gemini atau FastAPI langsung. API key hanya berada dalam environment AI service. Intent model memberikan intent dan confidence; routing terintegrasi ke fitur sesuai intent masih perlu dikoordinasikan.

### 4.1 Gemini client

`src/llm/client.py`

- Membaca `GEMINI_API_KEY` dan `GEMINI_MODEL` dari environment atau file `.env`.
- Meminta hasil terstruktur sesuai skema Pydantic dan memvalidasi JSON lagi di Python.
- Menangani kegagalan provider, JSON tidak valid, respons kosong/tidak lengkap, dan batas penggunaan.
- Mengirim konfigurasi `store=False` dan `timeout=30` pada permintaan SDK. Ini bukan jaminan kebijakan retensi provider maupun batas waktu end-to-end; durasi API tetap perlu diukur.

### 4.2 Ekstraksi pesanan

`src/order/extractor.py` dan `src/catalog.py`

1. Memvalidasi teks (maksimum 500 karakter).
2. Mengirim prompt terstruktur yang meminta kutipan nama produk, kuantitas, dan catatan pelanggan, tanpa menebak.
3. Memeriksa apakah hasil sesuai teks sumber, lalu memasangkan item ke katalog.
4. Menolak/mengalihkan hasil ambigu, kuantitas tidak jelas, satuan potong versus paket, menu tidak dikenal, serta katalog tidak tersedia sesuai aturan validasi.
5. Menghasilkan `items`, `unmatched`, `note`, dan `needs_review`. Seluruh draf tetap diperiksa kasir.

Structured prompt memuat instruksi, skema, contoh pemisahan isi paket dari jumlah paket, serta data terstruktur. Isi pesan pelanggan diperlakukan sebagai data; jangan menganggap ini perlindungan sempurna dari prompt injection.

### 4.3 Rekomendasi bundling

`src/recommendation/bundler.py`

1. Memvalidasi bujet integer positif, jumlah orang opsional, dan preferensi opsional.
2. Mencari produk yang memenuhi aturan katalog dan keterbatasan harga/stok yang diketahui.
3. Mengirim katalog yang memenuhi syarat dan preferensi kepada Gemini agar menghasilkan kandidat kombinasi.
4. Memvalidasi ID produk, kuantitas integer positif, duplikasi, ketersediaan/stok yang diketahui, dan harga.
5. Menghitung ulang total dari katalog menggunakan kode Python. Hanya kandidat yang tidak melebihi bujet dikembalikan.
6. Menghasilkan sampai tiga opsi unik; jika tidak ada produk terjangkau, respons berisi array kosong. Jika seluruh usulan dari LLM tidak valid, layanan mengembalikan error sesuai implementasi.

Preferensi dan jumlah orang merupakan masukan untuk rekomendasi, bukan jaminan kecukupan porsi, kesesuaian rasa, atau stok. Alasan yang ditampilkan berasal dari informasi yang diperiksa oleh kode, bukan klaim bahan, pedas, alergen, atau stok yang tidak diketahui.

## 5. Struktur file

```text
ai-service/
├── .env.example
├── app/
│   ├── __init__.py
│   └── main.py
├── data/
│   └── menu_catalog.json
├── docs/
│   ├── AI_API_HANDOFF.md
│   └── AI_ENGINEER_B.md    # dokumen ini
├── scripts/
│   ├── __init__.py
│   └── evaluate_ai_features.py
├── src/
│   ├── catalog.py
│   ├── llm/client.py
│   ├── order/extractor.py
│   └── recommendation/bundler.py
├── tests/
├── INTEGRASI_BUNDLING.md
├── INTEGRASI_EXTRACT_ORDER.md
└── requirements-llm.txt
```

Struktur tersebut hanya memperlihatkan kontribusi B dan tidak menggantikan struktur intent, preprocessing, model, atau data milik A.

## 6. Cara menjalankan (Windows PowerShell)

Jalankan dari root project lalu masuk ke folder `ai-service`. Gunakan interpreter yang kompatibel dengan model dan versi dependency tim. Contoh jika Python 3.12 terpasang dan belum ada environment:

```powershell
cd ai-service
py -3.12 -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt -r requirements-llm.txt
python -m pip install httpx
python -m pip check
```

Jika environment sudah ada, aktifkan yang sesuai tanpa membuat ulang. Jika model intent tidak kompatibel dengan library pada environment baru, konfirmasi versi kepada Engineer A dan jangan mengubah dependency/artefak model sembarangan. HTTPX diperlukan untuk test suite yang menggunakan TestClient bila belum terpasang.

Buat `.env` hanya apabila belum tersedia:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Isi `.env` secara lokal:

```dotenv
GEMINI_API_KEY=ISI_API_KEY_ANDA
GEMINI_MODEL=gemini-3.5-flash-lite
```

Ganti placeholder dengan API key valid. Pastikan `.env` dan virtual environment tidak dilacak Git; jangan membagikan credential melalui commit, screenshot, atau log.

```powershell
# Memeriksa katalog tanpa LLM
python -m src.catalog

# Satu request nyata untuk menguji Gemini (menggunakan kuota)
python -m src.llm.client

# Menjalankan API
python -m uvicorn app.main:app --reload --port 8000
```

Akses lokal: http://127.0.0.1:8000/docs. Penggunaan `--reload` hanya untuk pengembangan. FastAPI saat startup juga memuat model intent A; file model dan dependensinya harus tersedia.

Catat versi package pada environment yang lulus pengujian untuk reproduksibilitas:

```powershell
python --version
python -m pip show google-genai python-dotenv pydantic fastapi uvicorn httpx
```

## 7. Kontrak API dan contoh

Base path: `/api/v1`. Request/response JSON; harga rupiah integer.

| Method | Endpoint | Implementasi |
| --- | --- | --- |
| GET | `/health` | Status dan versi model intent |
| POST | `/predict-intent` | Intent model AI Engineer A |
| POST | `/extract-order` | Ekstraksi Gemini + validasi katalog |
| POST | `/recommend-bundle` | Rekomendasi Gemini + validasi harga |
| POST | `/ask-menu` | Masih mock pada commit B; RAG sedang dikembangkan oleh A |

### Ekstraksi pesanan

Request:

```json
{"text":"Kak pesan mochi mix isi 3 sebanyak 2 paket, dimsum mentai 1 paket, ambil jam 3 sore."}
```

Contoh respons yang sesuai skema dan katalog (hasil note aktual dapat menyertakan titik akhir):

```json
{
  "items": [
    {"menu_id":"MOCHI_MIX_3","name":"Mochi Mix Varian Isi 3","qty":2,"matched":true},
    {"menu_id":"DIMSUM_MENTAI_6","name":"Dimsum Mentai Isi 6","qty":1,"matched":true}
  ],
  "unmatched": [],
  "note": "ambil jam 3 sore",
  "needs_review": false
}
```

Untuk pesan “dimsum mentai 2 pcs”, hasil sebelumnya tidak menebak dua paket: item kosong, `unmatched` berisi kebutuhan konfirmasi satuan, dan `needs_review=true`. Kasir harus memeriksa pesan asli, termasuk ketika `needs_review=false`.

### Rekomendasi bundling

Request:

```json
{"budget":50000,"people":3,"preference":"yang manis"}
```

Contoh satu opsi valid dari respons lokal sebelumnya (respons lengkap dapat memuat sampai tiga paket):

```json
{
  "bundles": [
    {
      "title": "Paket 1 - Mochi Mix Varian & Tiramisu & Soft Cookies",
      "items": [
        {"menu_id":"MOCHI_MIX_3","qty":1},
        {"menu_id":"TIRAMISU_CLASSIC","qty":1},
        {"menu_id":"SOFT_COOKIES_NUTELLA","qty":1}
      ],
      "total_price": 45000,
      "reason": "Pilihan AI dari kategori Mochi Mix Varian, Tiramisu, Soft Cookies. Sisa budget Rp5.000. Jumlah orang yang diminta: 3; kecukupan porsi perlu dikonfirmasi. Preferensi digunakan sebagai masukan AI; kesesuaiannya perlu diperiksa kasir. Ketersediaan produk belum dipastikan."
    }
  ]
}
```

Perhitungan: Rp20.000 + Rp15.000 + Rp10.000 = Rp45.000, sisa Rp5.000. Hasil LLM tidak deterministik; kombinasi yang berbeda boleh lulus selama memenuhi aturan. Jika tidak ada produk terjangkau, `{"bundles":[]}` adalah respons valid.

### Error response

```json
{"error":{"code":"INVALID_INPUT","message":"Input tidak valid."}}
```

| HTTP | Code | Penanganan |
| --- | --- | --- |
| 400 | INVALID_INPUT | Perbaiki input |
| 422 | LOW_CONFIDENCE | Periksa intent manual atau pilih fitur secara eksplisit |
| 429 | QUOTA_EXCEEDED | Tampilkan pesan keterbatasan kuota, pertahankan pilihan input manual |
| 500 | INTERNAL_ERROR | Tampilkan pesan umum, jangan tampilkan detail credential |
| 503 | AI_SERVICE_UNAVAILABLE | Layanan/model/Gemini tidak dapat digunakan; pertahankan input manual |

Header `X-Mock-Error` digunakan untuk uji lokal. Sebelum deployment, nonaktifkan atau batasi simulasi error, serta jangan teruskan header tersebut dari pengguna bebas ke layanan produksi.

Kontrak handoff lebih lengkap: [AI_API_HANDOFF.md](AI_API_HANDOFF.md), [INTEGRASI_BUNDLING.md](../INTEGRASI_BUNDLING.md), [INTEGRASI_EXTRACT_ORDER.md](../INTEGRASI_EXTRACT_ORDER.md). Dokumen-dokumen itu adalah draf integrasi; persetujuan final Full-stack perlu dicatat.

## 8. Hasil pengujian

### 8.1 Unit/API tests

```powershell
python -m unittest discover -s tests -v
```

Hasil pengujian lokal sebelumnya, 17 Desember 2026:

| Modul pengujian | Lulus | Total |
| --- | ---: | ---: |
| Catalog | 13 | 13 |
| Gemini LLM Client | 10 | 10 |
| Bundler | 12 | 12 |
| Bundle Endpoint | 5 | 5 |
| Extractor | 18 | 18 |
| Extract Endpoint | 4 | 4 |
| **Total** | **62** | **62** |

Terminal melaporkan `Ran 62 tests in 0.207s` dan `OK`. Unit test dan test API memanfaatkan mock pada batas provider untuk menguji aturan deterministik; durasi ini bukan latensi Gemini. Pengujian ini tidak mencakup evaluasi generalisasi intent ataupun RAG.

### 8.2 Evaluasi skenario fitur

Dengan FastAPI aktif pada port 8000, jalankan dari terminal kedua:

```powershell
python -m scripts.evaluate_ai_features
```

12 skenario sintetis: 7 request normal diperkirakan menggunakan Gemini, tiga validasi/hasil lokal dan dua simulasi error. Pada eksekusi awal tercatat 11/12 lulus; E01 berbeda hanya pada titik terminal catatan. Pengujian ulang extraction-only juga menemukan perbedaan format tersebut. Evaluator kemudian diperbaiki agar mengabaikan kapitalisasi, spasi luar, dan satu titik akhir pada catatan, tetapi tetap menguji isi, waktu, angka, tanda baca internal, item, jumlah, status HTTP, dan kebutuhan review.

Untuk mengevaluasi ulang laporan yang sudah tersimpan, tanpa memanggil FastAPI atau Gemini:

```powershell
python -m scripts.evaluate_ai_features --recheck-report "reports/ai_feature_evaluation_all_20261217_015132_828543.json"
```

| ID | Skenario | HTTP | Hasil awal | Evaluasi ulang offline |
| --- | --- | ---: | --- | --- |
| B01 | Paket bujet Rp50.000, preferensi manis | 200 | PASS | PASS |
| B02 | Paket bujet Rp75.000, dimsum dan pangsit | 200 | PASS | PASS |
| B03 | Bujet Rp1.000; tidak ada produk terjangkau | 200 | PASS | PASS |
| B04 | Bujet tidak valid | 400 | PASS | PASS |
| B05 | Simulasi kuota habis | 429 | PASS | PASS |
| E01 | Multi-item, ukuran eksplisit dan catatan pengambilan | 200 | FAIL (titik akhir) | PASS |
| E02 | Ukuran mochi mix ambigu | 200 | PASS | PASS |
| E03 | Produk tidak dikenal dan produk valid | 200 | PASS | PASS |
| E04 | Kuantitas tidak disebutkan | 200 | PASS | PASS |
| E05 | Pertanyaan harga, bukan pesanan | 200 | PASS | PASS |
| E06 | Teks kosong | 400 | PASS | PASS |
| E07 | Simulasi AI service gagal | 503 | PASS | PASS |
| **Total** | **12 skenario** | | **11/12** | **12/12** |

Bundling: 5/5. Ekstraksi: 7/7 setelah evaluasi ulang offline. Angka 12/12 mengukur kelulusan skenario ini, bukan akurasi 100% semua masukan. Recheck tidak mengulang request generatif dan mempertahankan laporan asal. Simulasi status tidak membuktikan kegagalan provider aktual. Skenario bundling tidak mengukur relevansi porsi/selera secara komprehensif; itu masih perlu pemeriksaan kasir.

### 8.3 Bukti laporan dan latensi

Laporan awal (lokal):
- `reports/ai_feature_evaluation_all_20261217_015132_828543.json`
- `reports/ai_feature_evaluation_all_20261217_015132_828543.md`

Laporan evaluasi ulang (lokal, tidak menimpa laporan awal):
- `reports/ai_feature_evaluation_all_recheck_20261217_020821_906435.json`
- `reports/ai_feature_evaluation_all_recheck_20261217_020821_906435.md`

File laporan di atas belum diikutsertakan pada commit 232ec58; simpan dan tinjau isinya sebelum melampirkan ke dokumentasi final. Gunakan file hasil asli, bukan laporan yang dikarang ulang.

Durasi request awal B01 tercatat 41,28 detik. Pada pengujian ekstraksi terpisah, E04 pernah memerlukan 66,61 detik. Durasi tersebut harus ditindaklanjuti dengan pengukuran end-to-end sebelum penentuan timeout layanan Backend dan pengalaman loading/fallback UI. Penyebab latensi belum terverifikasi.

## 9. Keterbatasan dan tindak lanjut integrasi

- Dataset contoh fitur sintetis belum mencakup seluruh variasi pesan UMKM; hasil AI perlu diverifikasi manusia.
- Ruang lingkup ekstraksi adalah pesan teks yang ditempel/dikirim ke API, bukan koneksi langsung ke kanal WhatsApp/GrabFood/Instagram/TikTok.
- Katalog merupakan snapshot harga dari gambar, bukan ketersediaan live. Tidak menyimpulkan alergen, bahan, atau tingkat pedas tanpa data resmi.
- Pencatatan permintaan AI dan credential harus aman; jangan mengirim PII pelanggan yang tidak diperlukan ke provider. Jangan mengklaim perlindungan sempurna dari prompt injection, retensi, atau halusinasi.
- Endpoint `ask-menu` pada branch B masih mock, bukan RAG siap produksi.
- Integrasi Backend online, database katalog, pemetaan SKU, konfirmasi kasir, rate limiting/autentikasi layanan, konfigurasi timeout, dan penanganan kegagalan UI harus dikonfirmasi dengan Full-stack.
- Branch `feat/ai-order-bundling` sudah di-push; pengujian seluruh dependency serta regresi pada branch baru belum terverifikasi. Setelah A menyelesaikan RAG, lakukan pengujian bersama tanpa menimpa model dan dataset A.
- Periksa aturan .gitignore; credential asli, virtual environment, cache, dan log berisi PII tidak boleh ikut di-commit.

## 10. Hubungan dengan checklist ASAH Gen AI

| Checklist | Bukti kontribusi B | Status |
| --- | --- | --- |
| Main Quest: penjelasan masalah model di README | Bagian 1 (melengkapi README utama) | Terdokumentasi; sinkronisasi README utama bersama A |
| Main Quest: sumber data, library, API | Bagian 2–3 | Sumber B didokumentasikan; catat versi final dan koordinasikan sumber intent A |
| Main Quest: fitur tambahan Gen AI proprietary | `src/llm/`, `src/order/`, `src/recommendation/` | Berhasil pada pengujian lokal sebelumnya |
| Main Quest: model disesuaikan data Data Science, preprocessing, perbandingan minimal dua model | Dokumentasi dan artefak terpisah milik A | Bukan klaim hasil evaluasi B; sinkronkan README utama |
| Main Quest: REST API online diakses Backend | `app/main.py` dan docs handoff | API lokal tersedia; belum memenuhi bukti akses online |
| Side Quest: structured prompt | `bundler.py`, `extractor.py` | Implementasi tersedia |
| Side Quest: validasi dan penanganan error layanan | Test LLM/client, endpoint, evaluator | Lulus lokal; termasuk simulasi error |
| Side Quest: Swagger/OpenAPI | `/docs` | Sudah diuji lokal |
| Side Quest: kontrak API sebelum pengembangan | Rancangan awal dan AI_API_HANDOFF | Draf tersedia; perlu konfirmasi kesepakatan Full-stack |
| Side Quest: RAG, routing intent, penolakan minimal 10 pertanyaan | Pekerjaan A dan integrasi bersama | Belum diklaim selesai pada branch B |

### Checklist sebelum penilaian akhir

- [ ] Tambahkan tautan `docs/AI_ENGINEER_B.md` atau rangkum sumber dan hasil B di README utama bersama A.
- [ ] Catat versi package final dari environment yang lulus.
- [ ] Tinjau dan lampirkan laporan evaluasi asli dan recheck offline yang aman.
- [ ] Jalankan ulang 62 unit test (atau seluruh suite terbaru setelah A menambah test) di branch baru.
- [ ] Selesaikan RAG, uji intent routing dan penolakan di luar konteks bersama A sesuai cakupan tim.
- [ ] Sepakati kontrak API, ID produk, harga, ketersediaan, dan pengukuran timeout bersama Full-stack.
- [ ] Deploy FastAPI dan buktikan Backend online dapat mengakses model/fitur AI.
- [ ] Uji UI kasir untuk hasil normal, hasil kosong/ambigu, validasi, loading, dan kegagalan AI.
- [ ] Simpan bukti pengujian integrasi dan URL lingkungan uji; update README utama dengan status faktual.
