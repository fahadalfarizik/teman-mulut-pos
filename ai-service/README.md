# Asisten AI untuk POS Teman Mulut (Gen AI)

Folder `ai-service` berisi bagian **Gen AI** dari proyek capstone Asah 2026 untuk UMKM **Teman Mulut** (F&B, Parakanmuncang, Sumedang). Tim: **A26-CS124**.

Bagian lain dari aplikasi (halaman POS, dasbor, database) berada di folder `frontend`, `backend`, dan `dashboard` pada repositori yang sama.

> **Status:** model klasifikasi intent sudah dilatih dan dievaluasi. Fitur generatif (ekstraksi pesanan, rekomendasi bundling, RAG) masih dalam pengerjaan. Angka di dokumen ini berasal dari dataset awal 150 baris dan akan diperbarui saat data tambahan masuk.

---

## 1. Masalah yang Diselesaikan

### Tentang UMKM

Teman Mulut menjual hidangan penutup dan camilan (Mochi, Dimsum, Pangsit Ayam, Tiramisu Classic) kepada pelajar, mahasiswa, dan warga sekitar. Pesanan datang dari gerai offline, WhatsApp, GrabFood, Instagram, dan TikTok.

### Pengguna sasaran

- **Kasir:** mencatat semua pesanan dan menghitung total pembayaran.
- **Pemilik usaha (Abdul Azis):** memantau penjualan dan menerima keluhan.

### Bagaimana masalah ditangani sebelum ada solusi

1. Pesanan offline dicatat kasir di nota kertas dan dihitung dengan kalkulator.
2. Pesanan online dibaca dari layar HP, lalu **disalin ulang** ke nota kertas agar menyatu dengan penjualan offline.
3. Setiap malam seluruh nota dihitung ulang dengan kalkulator untuk mencocokkan kas dan merekap penjualan.

### Masalah yang muncul

- Kasir kewalahan saat gerai ramai karena harus melayani pelanggan sambil menyalin pesanan online.
- Kesalahan menyalin kuantitas dan salah menjumlahkan total, yang berujung komplain pelanggan dan selisih kas.
- Pelayanan lambat, sehingga pelanggan dan driver ojek online menunggu.
- Pemilik tidak bisa melihat penjualan per kanal secara real-time.

Sumber: wawancara dengan pemilik usaha pada 25 Oktober 2026.

### Peran model AI di proyek ini

Model AI membantu kasir mengurangi pekerjaan menyalin dan memilah pesan dari pelanggan, sedangkan **harga dan total selalu dihitung oleh kode**, bukan oleh AI. Kasir tetap pengambil keputusan akhir: hasil AI berupa saran atau draf yang dikonfirmasi manusia.

---

## 2. Ringkasan Solusi

### Model utama (dilatih sendiri)

**Klasifikasi intent**: membaca satu pesan teks dan menentukan maksudnya.

| Intent | Arti | Diarahkan ke |
|---|---|---|
| `tanya_produk` | Pertanyaan soal menu, harga, isi, penyimpanan | Tanya jawab menu (RAG) |
| `pemesanan` | Pelanggan memesan menu | Ekstraksi pesanan |
| `rekomendasi_paket` | Meminta saran menu atau paket sesuai bujet | Rekomendasi bundling |
| `keluhan` | Komplain soal pesanan atau layanan | Diteruskan ke pemilik |
| `lainnya` | Di luar konteks usaha | Penolakan sopan |

### Fitur pendukung dan status

| Fitur | Endpoint | Status |
|---|---|---|
| Klasifikasi intent (model dilatih sendiri) | `POST /api/v1/predict-intent` | Model dan layanan prediksi selesai. Integrasi ke API sedang dikerjakan. |
| Ekstraksi pesanan dari teks WhatsApp | `POST /api/v1/extract-order` | Belum dimulai |
| Rekomendasi paket sesuai bujet | `POST /api/v1/recommend-bundle` | Belum dimulai |
| Tanya jawab menu dan harga (RAG) | `POST /api/v1/ask-menu` | Belum dimulai |
| Penolakan sopan di luar konteks | bagian dari `ask-menu` | Belum dimulai |

### Alur sistem

1. Pesan pelanggan masuk lewat WhatsApp (nomor uji WhatsApp Cloud API).
2. Pesan diteruskan ke API AI (FastAPI).
3. Model intent memberi label, lalu pesan diarahkan ke fitur yang sesuai.
4. Pesanan hasil ekstraksi masuk ke POS dengan status **menunggu konfirmasi kasir**.
5. Kasir mengecek, mengoreksi bila perlu, lalu mengonfirmasi. Total dihitung back-end dari katalog menu.

### Prinsip rancangan

- Total harga dan kepatuhan bujet divalidasi oleh kode.
- Menu yang tidak dikenal ditandai (`needs_review`), tidak ditebak.
- Jika layanan AI gagal atau kuota habis, API mengembalikan pesan yang jelas dan kasir tetap bisa input manual.
- Jika keyakinan model di bawah ambang, API mengembalikan `LOW_CONFIDENCE` dan kasir diminta memeriksa manual.

---

## 3. Struktur Folder

```
ai-service/
├── data/
│   ├── raw/                  # train.csv, val.csv, test.csv (dari tim Data Science)
│   └── normalization.csv     # kamus normalisasi (dibuat tim Gen AI)
├── src/
│   ├── preprocessing/
│   │   └── text.py           # normalisasi teks
│   ├── intent/
│   │   ├── common.py         # langkah preprocessing di dalam pipeline model
│   │   ├── train.py          # perbandingan model + penilaian akhir di test set
│   │   ├── evaluate.py       # F1 per intent, confusion matrix, analisis salah, ambang
│   │   └── service.py        # memuat model dan menghasilkan prediksi
│   └── api/                  # aplikasi FastAPI
├── models/
│   └── intent_model.joblib   # model terlatih (pipeline lengkap dengan preprocessing)
├── reports/                  # hasil evaluasi
├── tests/
├── requirements.txt
└── README.md
```

---

## 4. Data dan Sumbernya

| Data | Sumber dan cara pembuatan | Penyedia | Jumlah |
|---|---|---|---|
| Dataset intent | Dibuat tim Data Science dengan bantuan LLM (kolom `source` bernilai `llm`). Isinya variasi bahasa formal, santai, singkatan, dan typo. [ISI nama model LLM dan tanggal pembuatan] | Tim Data Science | 150 baris awal, 30 per intent. [UPDATE setelah data tambahan masuk] |
| Split train/val/test | Stratified per intent, near-duplicate dikelompokkan agar tidak bocor antar-split | Tim Data Science | 105 / 20 / 25 |
| Kamus normalisasi | Disusun tim Gen AI dari kata non-baku di `train.csv` dan `val.csv` (bukan dari test set) dan pengetahuan bahasa tim | Tim Gen AI | 38 entri |
| Dataset contoh ekstraksi pesanan | [ISI] | [ISI] | [ISI] |
| Dataset pertanyaan di luar konteks | [ISI] | [ISI] | [ISI] |
| Kasus uji bundling | [ISI, dibuat manual berdasarkan katalog menu dan diperiksa skrip] | Tim Gen AI | [ISI] |
| Katalog menu dan harga | Daftar menu resmi dari pemilik usaha | Teman Mulut | [ISI] |

### Catatan tentang data

- Seluruh data intent saat ini berasal dari LLM, bukan pesan pelanggan asli. Data seperti ini cenderung lebih rapi daripada chat sebenarnya, sehingga performa di dunia nyata bisa lebih rendah.
- Data tidak memuat nama, nomor telepon, atau alamat pelanggan.
- Pemeriksaan data: tidak ada teks kosong dan tidak ada teks duplikat di train maupun val. Train berisi 21 baris per intent dan val 4 baris per intent.
- Aturan pelabelan untuk kasus ambigu: [ISI setelah disepakati dengan tim Data Science]. Lihat bagian 6, analisis kesalahan.

---

## 5. Preprocessing

Tahapan yang diterapkan sebelum teks masuk ke model (`src/preprocessing/text.py`):

1. Mengubah ke huruf kecil.
2. Normalisasi nominal uang dengan aturan regex (misalnya "50rb", "100k", dan "Rp 150.000" menjadi `50000`, `100000`, `150000`).
3. Memisahkan kata berulang bergaya "dtg2" menjadi "dtg dtg".
4. Membersihkan tanda baca dan spasi berlebih.
5. Normalisasi singkatan dan slang dengan `data/normalization.csv` (misalnya "brp" menjadi "berapa", "blm" menjadi "belum").

Contoh:

| Sebelum | Sesudah |
|---|---|
| `Gw udh tf dr tadi pagi tp blm ada kabar` | `saya sudah transfer dari tadi pagi tapi belum ada kabar` |
| `budget Rp 150.000 untuk ultah anak` | `budget 150000 untuk ulang tahun anak` |

Preprocessing menjadi langkah pertama di dalam pipeline model, sehingga model tersimpan sudah memuatnya dan API cukup memanggil `predict` dengan teks mentah. Kamus normalisasi disusun hanya dari data latih dan validasi untuk mencegah kebocoran data.

Pengaruh normalisasi pada macro-F1 (cross-validation pada train+val):

| Model | Tanpa normalisasi | Dengan normalisasi |
|---|---|---|
| TF-IDF karakter + Logistic Regression | 0.739 ± 0.084 | 0.777 ± 0.074 |
| TF-IDF karakter + Linear SVM | 0.737 ± 0.072 | 0.776 ± 0.081 |
| TF-IDF kata + Logistic Regression | 0.667 ± 0.104 | 0.710 ± 0.084 |

Normalisasi menaikkan skor sekitar 4 poin di ketiga model, tetapi selisihnya masih dalam rentang simpangan baku. Kamus disusun dari data yang sama dengan yang dievaluasi, sehingga angkanya sedikit optimistis.

---

## 6. Perbandingan Model (Klasifikasi Intent)

### Metode

- Data: gabungan `train.csv` dan `val.csv` (125 baris). `test.csv` (25 baris) tidak dipakai untuk memilih model maupun ambang.
- Perbandingan model: stratified 5-fold cross-validation diulang 3 kali, metrik **macro-F1** dan akurasi (rata-rata ± simpangan baku).
- Analisis rinci (F1 per intent, confusion matrix, kesalahan, ambang): prediksi out-of-fold dari 5-fold (`src/intent/evaluate.py`).
- Penilaian akhir: model terpilih dilatih ulang pada train+val, lalu diuji **satu kali** pada test set.
- Semua model memakai preprocessing yang sama.

### Perbandingan model

| Model | Macro-F1 (rata-rata ± std) | Akurasi (rata-rata ± std) |
|---|---|---|
| **TF-IDF karakter (2-5) + Logistic Regression** | **0.773 ± 0.051** | **0.784 ± 0.050** |
| TF-IDF karakter (2-5) + Linear SVM | 0.755 ± 0.056 | 0.771 ± 0.052 |
| TF-IDF karakter (2-5) + MLP (neural, dilatih sendiri) | 0.754 ± 0.100 | 0.768 ± 0.088 |
| TF-IDF kata (1-2) + Logistic Regression | 0.681 ± 0.079 | 0.709 ± 0.057 |
| TF-IDF kata (1-2) + Complement Naive Bayes | 0.659 ± 0.071 | 0.693 ± 0.054 |

### Alasan pemilihan model terbaik

TF-IDF karakter + Logistic Regression dipilih karena memiliki macro-F1 tertinggi dan simpangan baku paling kecil di antara tiga model teratas. Namun selisihnya dengan Linear SVM dan MLP hanya sekitar 2 poin, lebih kecil daripada simpangan baku, sehingga ketiganya tidak bisa dibedakan secara meyakinkan. MLP memiliki simpangan baku terbesar (0.100), yang menandakan hasilnya kurang stabil pada data sekecil ini. Fitur karakter jelas lebih baik daripada fitur kata (selisih sekitar 8-11 poin), yang masuk akal karena data banyak berisi singkatan dan typo. Logistic Regression juga menghasilkan probabilitas langsung, yang dibutuhkan untuk ambang keyakinan.

### F1 per intent (out-of-fold)

| Model | keluhan | lainnya | pemesanan | rekomendasi_paket | tanya_produk | macro avg |
|---|---|---|---|---|---|---|
| **Karakter + Logistic Regression** | 0.880 | 0.605 | 0.893 | 0.941 | 0.600 | 0.784 |
| Karakter + Linear SVM | 0.846 | 0.571 | 0.862 | 0.941 | 0.553 | 0.755 |
| Karakter + MLP | 0.816 | 0.500 | 0.862 | 0.960 | 0.642 | 0.756 |
| Kata + Logistic Regression | 0.863 | 0.410 | 0.842 | 0.852 | 0.449 | 0.683 |
| Kata + Complement Naive Bayes | 0.894 | 0.378 | 0.746 | 0.836 | 0.409 | 0.653 |

Macro avg di tabel ini dari satu kali 5-fold, sehingga sedikit berbeda dari tabel sebelumnya yang memakai tiga kali pengulangan.

### Confusion matrix

Out-of-fold pada train+val: `reports/confusion_matrix_cv.png`.
Pada test set (model akhir): `reports/confusion_matrix.png`.

### Analisis kesalahan

Dari 125 prediksi out-of-fold, 26 salah. Hampir semuanya terjadi pada satu pasangan intent:

| Intent sebenarnya | Salah ditebak sebagai | Jumlah |
|---|---|---|
| `lainnya` | `tanya_produk` | 9 |
| `tanya_produk` | `lainnya` | 5 |
| `tanya_produk` | `keluhan` / `pemesanan` | 2 / 2 |
| `keluhan` | `pemesanan` / `tanya_produk` | 2 / 1 |

Contoh:

- `lainnya` yang berbentuk pertanyaan dekat dengan usaha tertukar dengan `tanya_produk`, misalnya "cara bikin mochi biar kenyal gimana sih" dan "gaji karyawan di sini brp ya kak".
- `tanya_produk` yang membahas operasional tertukar dengan `lainnya`, misalnya "bisa bayar pake qris gak kak?", "lokasinya dmn ya", dan "cara pesennya gmn sih kak".

Kesalahan ini lebih mencerminkan **batas definisi intent yang belum jelas** (apakah pertanyaan cara bayar, jam buka, lokasi, dan cara pesan termasuk `tanya_produk`?) daripada kelemahan algoritma. Daftar lengkap ada di `reports/misclassified_cv.csv`. Tindak lanjut: [ISI keputusan aturan label atau penambahan intent bersama tim Data Science].

### Ambang keyakinan

Ambang dipilih dari prediksi out-of-fold (bukan dari test set) dengan syarat akurasi pada pesan yang dijawab minimal 85% dan minimal 70% pesan tetap dijawab otomatis.

| Ambang | Pesan yang dijawab | Akurasi pada yang dijawab |
|---|---|---|
| 0.30 | 99,2% | 79,8% |
| **0.35 (dipakai)** | 83,2% | 85,6% |
| 0.40 | 71,2% | 87,6% |
| 0.45 | 60,0% | 90,7% |
| 0.50 | 55,2% | 91,3% |

Pesan di bawah ambang dikembalikan sebagai `LOW_CONFIDENCE` agar kasir memeriksa manual. Keyakinan model belum dikalibrasi, jadi ambang perlu ditinjau ulang setelah data bertambah. Ambang dapat diubah lewat variabel lingkungan `CONFIDENCE_THRESHOLD`.

### Penilaian akhir pada test set

Model terpilih dilatih pada train+val dan diuji satu kali pada `test.csv`:

| Metrik | Nilai |
|---|---|
| Macro-F1 | 0.719 |
| Akurasi | 0.720 |

Test set hanya 25 baris (5 per intent), sehingga satu salah tebak mengubah akurasi 4 poin. Selain itu, sebelum ambang dipilih secara terpisah dari test set, pernah dilakukan pemeriksaan awal pada test set, sehingga angka ini dianggap **indikatif**. Setelah data tambahan masuk, penilaian akhir akan diulang pada test set baru. [ISI hasil penilaian akhir yang diperbarui]

---

## 7. Pengujian Penolakan di Luar Konteks

Minimal 10 pertanyaan di luar konteks usaha diuji untuk memastikan asisten menolak dengan sopan. Bagian ini diisi setelah fitur tanya jawab dan penolakan selesai.

| No | Pertanyaan di luar konteks | Respons asisten | Lolos? |
|---|---|---|---|
| 1 | [ISI] | [ISI] | [ISI] |
| 2 | [ISI] | [ISI] | [ISI] |
| 3 | [ISI] | [ISI] | [ISI] |
| 4 | [ISI] | [ISI] | [ISI] |
| 5 | [ISI] | [ISI] | [ISI] |
| 6 | [ISI] | [ISI] | [ISI] |
| 7 | [ISI] | [ISI] | [ISI] |
| 8 | [ISI] | [ISI] | [ISI] |
| 9 | [ISI] | [ISI] | [ISI] |
| 10 | [ISI] | [ISI] | [ISI] |

Ringkasan: [ISI jumlah lolos dari total].

---

## 8. Evaluasi Fitur Generatif

| Fitur | Cara evaluasi | Hasil |
|---|---|---|
| Ekstraksi pesanan | Dibandingkan dengan dataset contoh ekstraksi | [ISI] |
| Rekomendasi bundling | Skrip memeriksa total ≤ bujet, menu ada di katalog, `must_include` dan `must_exclude` dipenuhi | [ISI] |
| RAG tanya-jawab menu | [ISI] | [ISI] |

---

## 9. Teknologi dan Sumber

### Komponen

- Model intent: TF-IDF karakter + Logistic Regression, dibangun dan dilatih sendiri dengan scikit-learn.
- Model generation: [ISI, misalnya API proprietary atau SLM/LLM lokal]
- Model embedding: [ISI]
- Vector database: [ISI, ChromaDB atau FAISS]
- Serving: FastAPI dengan dokumentasi Swagger/OpenAPI otomatis
- Kanal: WhatsApp Cloud API (nomor uji)

### Library dan sumber eksternal

| Item | Versi | Kegunaan | Sumber |
|---|---|---|---|
| scikit-learn | 1.10.0 | Model, TF-IDF, cross-validation, metrik | https://scikit-learn.org |
| pandas | 3.1.2 | Pemuatan dan pengolahan data | https://pandas.pydata.org |
| numpy | 2.5.5 | Komputasi numerik | https://numpy.org |
| scipy | 1.18.1 | Dependensi scikit-learn | https://scipy.org |
| joblib | 1.6.0 | Menyimpan dan memuat model | https://joblib.readthedocs.io |
| matplotlib | 3.11.2 | Confusion matrix | https://matplotlib.org |
| FastAPI | [ISI] | REST API | https://fastapi.tiangolo.com |
| [ISI] | [ISI] | [ISI] | [ISI] |

Dataset: lihat bagian 4. Model pralatih tidak dipakai pada model intent.

### Kepatuhan terhadap aturan program

- Model utama (klasifikasi intent) dibangun dan dilatih sendiri, bukan model siap pakai.
- API model generatif hanya dipakai untuk fitur tambahan, bukan sebagai pengganti model utama.
- Tidak memakai AutoML.
- Tidak memodifikasi atau mem-fork proyek AI milik orang lain sebagai dasar proyek.

---

## 10. API

Dokumentasi interaktif (Swagger) tersedia di `/docs` saat server berjalan. Kontrak lengkap (request, response, kode error) disepakati bersama tim Full-stack: [ISI LINK DOKUMEN KONTRAK].

| Endpoint | Fungsi |
|---|---|
| `POST /api/v1/predict-intent` | Klasifikasi maksud pesan |
| `POST /api/v1/extract-order` | Ekstraksi pesanan dari teks |
| `POST /api/v1/recommend-bundle` | Rekomendasi paket sesuai bujet |
| `POST /api/v1/ask-menu` | Tanya jawab menu (RAG) |
| `GET /api/v1/health` | Cek status API dan versi model |

Contoh:

```json
// POST /api/v1/predict-intent
{ "text": "Kak pesan mochi mix 2 sama tiramisu 1" }

// Response
{
  "intent": "pemesanan",
  "confidence": 0.9192,
  "all_scores": {
    "keluhan": 0.0, "lainnya": 0.0, "pemesanan": 0.9192,
    "rekomendasi_paket": 0.0, "tanya_produk": 0.0
  }
}
```

(Nilai `all_scores` selain `pemesanan` dipersingkat pada contoh ini.)

Format error seragam:

```json
{ "error": { "code": "INVALID_INPUT", "message": "Teks tidak boleh kosong." } }
```

| HTTP | Code | Keterangan |
|---|---|---|
| 400 | `INVALID_INPUT` | Input kosong, lebih dari 500 karakter, atau format salah |
| 422 | `LOW_CONFIDENCE` | Keyakinan model di bawah ambang, kasir diminta cek manual |
| 429 | `QUOTA_EXCEEDED` | Kuota API generatif habis |
| 503 | `AI_SERVICE_UNAVAILABLE` | API generatif gagal, timeout, atau model belum termuat |
| 500 | `INTERNAL_ERROR` | Kesalahan tak terduga |

---

## 11. Cara Menjalankan

Perintah di bawah dijalankan dari folder `ai-service` (contoh untuk Windows PowerShell).

```powershell
# 1. Buat dan aktifkan virtual environment (cukup sekali)
python -m venv .venv
.venv\Scripts\activate

# 2. Pasang dependensi
pip install -r requirements.txt
```

Di Mac atau Linux, aktivasi memakai `source .venv/bin/activate`.

### Melatih dan mengevaluasi model

```powershell
# Perbandingan model dan penilaian akhir di test set (menyimpan models/intent_model.joblib)
python -m src.intent.train

# F1 per intent, confusion matrix, analisis kesalahan, ambang keyakinan
python -m src.intent.evaluate
```

Hasil tersimpan di folder `reports/`: `model_comparison.md`, `summary.json`, `classification_report.txt`, `f1_per_intent.csv`, `threshold_table.csv`, `misclassified_cv.csv`, `confusion_matrix.png`, dan `confusion_matrix_cv.png`.

### Menjalankan pengujian

```powershell
pytest
```

### Menjalankan API

```powershell
uvicorn src.api.main:app --reload
```

Dokumentasi API: http://localhost:8000/docs

Catatan: model tersimpan (`.joblib`) harus dibuka dengan versi scikit-learn yang sama dengan saat dilatih (lihat `requirements.txt`). Jika muncul peringatan `InconsistentVersionWarning`, pasang versi yang sesuai atau latih ulang model.

---

## 12. Keterbatasan

- Dataset intent masih kecil (150 baris) dan seluruhnya berasal dari LLM. Hasil evaluasi belum tentu mewakili pesan pelanggan asli.
- Test set kecil (25 baris), sehingga selisih kecil antar-model belum signifikan. Tiga model teratas tidak dapat dibedakan secara meyakinkan.
- Intent `lainnya` dan `tanya_produk` sering tertukar karena batas definisinya belum jelas (lihat bagian 6).
- Keyakinan model belum dikalibrasi, dan ambang 0.35 perlu ditinjau ulang setelah data bertambah.
- Pesanan dari GrabFood, TikTok, dan Instagram tidak dibaca otomatis. Integrasinya di luar cakupan. Pesan dapat ditempel ke sistem untuk diekstraksi.
- Pemakaian WhatsApp sungguhan (di luar nomor uji) memerlukan akun bisnis dan keputusan terpisah dari pemilik usaha.
- Aplikasi tidak terhubung ke rekening bank atau payment gateway.
- Ini prototype/MVP, belum dijanjikan siap operasional penuh.

---

## 13. Tim

| Nama | Peran |
|---|---|
| Fahad Muhammad Alfarizi | [ISI] |
| Azkiya Fauzan Sri Hidayat | [ISI] |
| Ahmad Fadhilah Gumantara | [ISI] |

Tim lain yang terlibat: Data Science ([ISI nama]) dan Full-stack ([ISI nama]).

Program: Asah 2026, dipimpin Dicoding dan didukung GoTo.