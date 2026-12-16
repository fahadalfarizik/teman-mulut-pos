# Asisten AI untuk POS Teman Mulut (Gen AI)

Bagian `ai-service` dari proyek capstone Asah 2026 — **Tim A26-CS124**, untuk UMKM **Teman Mulut** (F&B, Parakanmuncang, Sumedang).

Repositori monorepo ini juga berisi `frontend/`, `backend/`, dan `dashboard/` yang dikembangkan bersama tim Full-stack dan Data Science.

> **Status saat ini:** model klasifikasi intent sudah dilatih, dievaluasi dengan dataset final 569 data, dan disimpan sebagai pipeline. Mock API FastAPI sudah tersedia. Integrasi model asli dengan API, fitur generatif, structured prompt, RAG, model sentimen, guardrail final, deployment, dan integrasi WhatsApp masih dalam pengembangan. Angka performa di bawah adalah hasil model intent, bukan hasil Mock API maupun fitur generatif.

## 1. Masalah yang Diselesaikan

### Tentang UMKM

Teman Mulut menjual hidangan penutup dan camilan (Mochi, Dimsum, Pangsit Ayam, dan Tiramisu Classic) kepada pelajar, mahasiswa, serta warga sekitar. Pesanan datang dari gerai offline, WhatsApp, GrabFood, Instagram, dan TikTok.

### Pengguna sasaran

- **Kasir:** mencatat pesanan dan menghitung total pembayaran.
- **Pemilik usaha:** memantau penjualan dan menerima keluhan pelanggan.

### Proses sebelum adanya solusi

1. Pesanan offline ditulis pada nota kertas dan dihitung dengan kalkulator.
2. Pesanan online dibaca dari layar HP, kemudian disalin ulang ke nota kertas agar tergabung dengan penjualan offline.
3. Setiap malam, seluruh nota dihitung ulang untuk mencocokkan kas dan merekap penjualan.

### Permasalahan

- Kasir kewalahan saat gerai ramai karena harus melayani pelanggan sambil menyalin pesanan dari kanal online.
- Kesalahan penyalinan menu atau kuantitas dan kesalahan penjumlahan dapat menyebabkan keluhan pelanggan serta selisih kas.
- Pelayanan lambat sehingga pelanggan dan driver ojek online menunggu.
- Pemilik belum bisa memantau penjualan per kanal secara real-time.

Sumber masalah: wawancara dengan pemilik usaha pada 25 Oktober 2026, sebagaimana didokumentasikan dalam rancangan proyek tim.

### Peran model AI

Model klasifikasi intent mengelompokkan maksud pesan pelanggan untuk membantu menentukan alur penanganan. Fitur generatif dirancang untuk mempercepat penyusunan draf pesanan. Kasir tetap menjadi pengambil keputusan akhir: item, kuantitas, dan harga harus divalidasi; total dihitung oleh kode dari katalog resmi, bukan oleh LLM. Model sentimen tambahan direncanakan untuk melengkapi analisis ulasan pelanggan.

## 2. Ringkasan Solusi

### Model utama: klasifikasi intent

| Intent | Arti | Tujuan routing yang direncanakan |
|---|---|---|
| `pemesanan` | Pelanggan memesan menu | Ekstraksi pesanan dan draf POS |
| `tanya_produk` | Pertanyaan menu, harga, isi, penyimpanan, atau operasional | Tanya jawab berbasis RAG |
| `rekomendasi_paket` | Permintaan rekomendasi menu atau paket sesuai bujet | Rekomendasi bundling |
| `keluhan` | Keluhan tentang pesanan atau layanan | Penerusan keluhan ke pemilik |
| `lainnya` | Pesan lain, termasuk di luar konteks usaha | Penanganan sesuai konteks atau penolakan sopan |

Routing di atas adalah rancangan sistem. Model klasifikasi sudah tersedia tetapi routing end-to-end belum diimplementasikan.

### Status fitur

| Fitur | Endpoint / komponen | Status |
|---|---|---|
| Klasifikasi intent | `src/intent/service.py`, `POST /api/v1/predict-intent` | Model dan layanan prediksi tersedia; endpoint masih memakai mock |
| Ekstraksi pesanan | `POST /api/v1/extract-order` | Mock tersedia; integrasi API generatif belum selesai |
| Rekomendasi paket | `POST /api/v1/recommend-bundle` | Mock tersedia; validasi katalog dan bujet belum selesai |
| Tanya jawab menu (RAG) | `POST /api/v1/ask-menu` | Mock tersedia; embedding, vector database, retrieval, dan generation belum diimplementasikan |
| Guardrail | Bagian dari layanan/routing chatbot | Penolakan berbasis kata kunci terbatas pada mock; pengujian final belum dilakukan |
| Structured prompt | Modul generatif | Direncanakan |
| Klasifikasi sentimen | Model tambahan, untuk aplikasi/dasbor | Direncanakan; minimal kelas positif dan negatif |
| Serving online | FastAPI + integrasi backend | Mock lokal tersedia; model asli dan deployment belum terverifikasi |
| Integrasi WhatsApp | WhatsApp Cloud API | Direncanakan |

### Alur sistem yang direncanakan

1. Pesan pelanggan masuk melalui WhatsApp atau aplikasi POS.
2. Backend mengirim teks ke AI Service.
3. Model intent mengklasifikasikan pesan; input dan confidence diperiksa.
4. Routing mengarahkan pesan ke fitur ekstraksi pesanan, RAG, rekomendasi, keluhan, atau penolakan sopan.
5. Draf pesanan diverifikasi oleh kasir sebelum disimpan ke POS. Backend menghitung harga dari katalog resmi.
6. Model sentimen, secara terpisah dari classifier intent, membantu mengolah ulasan pelanggan untuk dasbor.

## 3. Struktur Folder

```text
ai-service/
├── app/
│   ├── __init__.py
│   └── main.py                         # Mock API FastAPI
├── data/
│   ├── raw/
│   │   ├── train.csv
│   │   ├── val.csv
│   │   ├── test.csv
│   │   └── batch1_dibuang.csv           # Data yang dikecualikan
│   └── normalization.csv               # Kamus normalisasi
├── src/
│   ├── preprocessing/
│   │   └── text.py
│   └── intent/
│       ├── common.py
│       ├── train.py                     # Training, perbandingan, test set
│       ├── evaluate.py                  # Evaluasi out-of-fold
│       ├── experiments.py               # Eksperimen normalisasi / fitur
│       └── service.py                   # Inference model dan threshold
├── models/
│   └── intent_model.joblib
├── reports/
│   ├── model_comparison.csv
│   ├── model_comparison.md
│   ├── summary.json
│   ├── classification_report.txt
│   ├── confusion_matrix.png
│   ├── confusion_matrix_cv.png
│   ├── f1_per_intent.csv
│   ├── misclassified_cv.csv
│   ├── threshold_table.csv
│   └── preprocessing_comparison.csv
├── requirements.txt
└── README.md
```

Modul sentimen, RAG, generative AI, routing, guardrail final, serta automated test akan ditambahkan pada tahap berikutnya. Virtual environment dan API key tidak boleh dimasukkan ke Git.

## 4. Data dan Sumbernya

### Dataset klasifikasi intent

Dataset berasal dari tim Data Science. Kolom utama adalah `text`, `intent`, dan `source`. Data mencakup variasi bahasa formal, informal, singkatan, typo, dan gaya bahasa lokal.

| Split | Jumlah | Sumber |
|---|---:|---|
| Training | 439 | 439 sintetis LLM |
| Validation | 65 | 65 sintetis LLM |
| Test | 65 | 40 sintetis LLM dan 25 manual |
| **Total** | **569** | **544 sintetis LLM dan 25 manual** |

Nama dan versi LLM yang digunakan untuk penyusunan dataset, tanggal pembuatan, serta prosedur anotasi dan penyusunan data manual perlu dikonfirmasi kepada tim Data Science sebelum penyerahan final. Data manual tidak otomatis dapat dianggap sebagai pesan pelanggan asli.

File `data/raw/batch1_dibuang.csv` memuat enam contoh yang dikeluarkan dari dataset. Keenam data tersebut tidak termasuk dalam total 569 data dan tidak digunakan oleh pipeline training/evaluasi.

### Distribusi kelas dan keseimbangan data

| Intent | Train | Validation | Test | Total |
|---|---:|---:|---:|---:|
| `keluhan` | 88 | 13 | 13 | 114 |
| `lainnya` | 87 | 13 | 13 | 113 |
| `pemesanan` | 89 | 13 | 13 | 115 |
| `rekomendasi_paket` | 87 | 13 | 13 | 113 |
| `tanya_produk` | 88 | 13 | 13 | 114 |
| **Total** | **439** | **65** | **65** | **569** |

Training memiliki 87–89 contoh per kelas, sedangkan validation dan test masing-masing mempunyai 13 contoh per kelas. Distribusi antarkelas relatif seimbang. Karena itu, tidak diterapkan oversampling, undersampling, SMOTE, atau pembobotan kelas khusus pada model terpilih.

Pemeriksaan terhadap ketiga CSV menunjukkan tidak ada teks kosong, duplikasi teks persis setelah pengabaian kapitalisasi dan spasi tepi, maupun duplikasi persis antarsplit setelah normalisasi. Audit tersebut tidak membuktikan bahwa seluruh parafrasa atau contoh yang sangat mirip sudah dipisahkan secara semantik; kemiripan template data sintetis masih menjadi keterbatasan.

### Sumber data lain

| Item | Sumber / penyedia | Status |
|---|---|---|
| Kamus normalisasi (38 entri) | Tim Gen AI, dari variasi kata pada train/validation dan pengetahuan bahasa tim | Tersedia di `data/normalization.csv` |
| Katalog menu, harga, FAQ, informasi operasional | Informasi resmi pemilik Teman Mulut | Akan digunakan untuk knowledge base RAG; versi katalog perlu dicatat |
| Dataset ekstraksi pesanan dan uji bundling | Tim Gen AI / Data Science; dilengkapi katalog resmi | Direncanakan |
| Dataset guardrail | Pertanyaan di luar konteks usaha, disusun untuk pengujian oleh tim | Direncanakan |
| Dataset sentimen | Ulasan pelanggan berlabel positif/negatif dari tim Data Science; sumber dan prosedur anotasi harus dicatat | Direncanakan |

Dataset utama belum merupakan representasi lengkap percakapan pelanggan sebenarnya. Data sintetis berpotensi lebih teratur daripada pesan operasional, sehingga hasil evaluasi harus dibaca sesuai konteks tersebut.

## 5. Preprocessing dan Peningkatan Kinerja

### Tahapan preprocessing

Diterapkan pada `src/preprocessing/text.py`, melalui `normalize_batch` di `src/intent/common.py`:

1. Mengubah teks menjadi huruf kecil.
2. Menormalisasi nominal uang menggunakan regex (misalnya `50rb` menjadi `50000`, `Rp 150.000` menjadi `150000`).
3. Memisahkan kata berulang seperti `dtg2` menjadi `dtg dtg`.
4. Menghapus tanda baca/karakter di luar huruf Latin ASCII, angka, dan spasi; merapikan spasi.
5. Menormalisasi slang dan singkatan berdasarkan kamus (misalnya `brp` menjadi `berapa`, `blm` menjadi `belum`).

| Sebelum | Sesudah |
|---|---|
| `Gw udh tf dr tadi pagi tp blm ada kabar` | `saya sudah transfer dari tadi pagi tapi belum ada kabar` |
| `budget Rp 150.000 untuk ultah anak` | `budget 150000 untuk ulang tahun anak` |
| `dtg2 50rb` | `datang datang 50000` |

Preprocessing menjadi langkah pertama pipeline, diikuti TF-IDF dan classifier. Dengan demikian teks mentah dapat diteruskan ke model saat inference. File kamus normalisasi dan modul preprocessing tetap diperlukan ketika pipeline `.joblib` dimuat; kamus eksternal tidak seluruhnya tertanam sebagai data dalam artefak model.

### Eksperimen peningkatan kinerja

Eksperimen membandingkan pengaruh normalisasi custom dan ekstraksi fitur dengan Logistic Regression sebagai classifier tetap. Digunakan 504 data gabungan train+validation, Repeated Stratified 5-Fold Cross-Validation (3 pengulangan, 15 skor fold), macro-F1 dan akurasi. Test set tidak digunakan dalam eksperimen ini.

| Konfigurasi | Macro-F1 (mean ± std) | Akurasi (mean ± std) |
|---|---:|---:|
| Character TF-IDF tanpa normalisasi custom | 0.9167 ± 0.0196 | 0.9166 ± 0.0192 |
| **Character TF-IDF dengan normalisasi** | **0.9255 ± 0.0219** | **0.9252 ± 0.0221** |
| Word TF-IDF dengan normalisasi | 0.8532 ± 0.0328 | 0.8558 ± 0.0318 |

- Normalisasi custom meningkatkan rata-rata macro-F1 sebesar **0,88 poin persentase** dan akurasi sebesar **0,86 poin persentase**. Selisih ini kecil dibanding variasi skor antar-fold.
- Character TF-IDF dibanding Word TF-IDF (keduanya dengan normalisasi) meningkatkan macro-F1 sebesar **7,23 poin persentase** dan akurasi sebesar **6,94 poin persentase**. Representasi karakter cocok dengan variasi ejaan dan singkatan dalam dataset.
- Pada eksperimen tanpa normalisasi custom, preprocessing bawaan TF-IDF tetap aktif. Perbandingan ini bukan penghilangan seluruh preprocessing.

Berdasarkan hasil tersebut, pipeline karakter dengan normalisasi custom tetap digunakan. Hasil tersedia pada `reports/preprocessing_comparison.csv` dan dapat direproduksi dengan `python -m src.intent.experiments`.

Keterbatasan: kamus normalisasi disusun dari train+validation, termasuk data yang menjadi fold evaluasi. Hal ini berpotensi membuat estimasi efek normalisasi sedikit optimistis. Selisih kecil antar-model tidak dianggap signifikan secara statistik tanpa pengujian tambahan. Eksperimen penyetelan hyperparameter menyeluruh maupun augmentasi tambahan tidak diklaim telah dilakukan.

## 6. Perbandingan dan Evaluasi Model Intent

### Metode

- Data pengembangan: 504 baris gabungan train dan validation.
- Data penilaian akhir: 65 baris test terpisah; tidak digunakan dalam skrip cross-validation atau pemilihan ambang.
- Perbandingan kandidat: repeated stratified 5-fold cross-validation, 3 pengulangan, seed 42, dengan macro-F1 dan akurasi (mean ± simpangan baku).
- Analisis per intent, confusion matrix, kesalahan klasifikasi, dan ambang: prediksi out-of-fold (OOF) dari satu Stratified 5-Fold Cross-Validation, di `src/intent/evaluate.py`.
- Penilaian akhir: pipeline Logistic Regression dilatih pada gabungan train+validation, lalu dievaluasi pada test set di `src/intent/train.py`.
- Seluruh kandidat perbandingan utama menggunakan normalisasi yang sama. Model dievaluasi dengan metrik yang sama; TF-IDF dipelajari pada fold training masing-masing.

### Perbandingan lima konfigurasi

| Model | Macro-F1 (mean ± std) | Akurasi (mean ± std) |
|---|---:|---:|
| TF-IDF karakter (2–5) + Linear SVM | **0.930 ± 0.022** | **0.930 ± 0.022** |
| **TF-IDF karakter (2–5) + Logistic Regression — model terpilih** | 0.926 ± 0.022 | 0.925 ± 0.022 |
| TF-IDF karakter (2–5) + MLP (dilatih sendiri) | 0.920 ± 0.027 | 0.920 ± 0.027 |
| TF-IDF kata (1–2) + Logistic Regression | 0.853 ± 0.033 | 0.856 ± 0.032 |
| TF-IDF kata (1–2) + Complement Naive Bayes | 0.845 ± 0.037 | 0.849 ± 0.035 |

Sumber: [model_comparison.csv](reports/model_comparison.csv) dan [model_comparison.md](reports/model_comparison.md).

### Alasan pemilihan Logistic Regression

Linear SVM memiliki rata-rata macro-F1 tertinggi (92,97%), sementara Logistic Regression karakter mencapai 92,55%. Selisih keduanya sekitar 0,42 poin persentase, jauh lebih kecil daripada simpangan baku kedua model.

Logistic Regression dipilih sebagai model akhir karena:

- Performa dekat dengan kandidat yang memperoleh skor tertinggi.
- Menghasilkan probabilitas kelas secara langsung melalui `predict_proba()`, sehingga dapat mendukung mekanisme confidence threshold tanpa mengandalkan softmax atas decision score SVM.
- Arsitektur relatif sederhana dan cocok untuk inference melalui REST API.

Probabilitas Logistic Regression tersebut belum dikalibrasi. Ia tidak boleh diartikan sebagai jaminan bahwa prediksi tertentu benar dengan probabilitas yang persis sama.

Konfigurasi yang menghasilkan laporan ini: `TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5), sublinear_tf=True)` dan `LogisticRegression(C=10, max_iter=3000)`, dengan preprocessing custom di dalam pipeline. Artefak akhir disimpan di `models/intent_model.joblib`.

### F1-score per intent (OOF)

| Model | keluhan | lainnya | pemesanan | rekomendasi_paket | tanya_produk | Macro-F1 |
|---|---:|---:|---:|---:|---:|---:|
| Karakter + Linear SVM | 0.960 | 0.896 | 0.965 | 0.966 | 0.886 | 0.935 |
| **Karakter + Logistic Regression** | **0.946** | **0.887** | **0.965** | **0.960** | **0.877** | **0.927** |
| Karakter + MLP | 0.945 | 0.884 | 0.946 | 0.970 | 0.888 | 0.927 |
| Kata + Logistic Regression | 0.900 | 0.775 | 0.906 | 0.907 | 0.845 | 0.867 |
| Kata + Complement Naive Bayes | 0.911 | 0.773 | 0.866 | 0.918 | 0.820 | 0.857 |

Macro-F1 OOF berbeda sedikit dari rata-rata cross-validation berulang karena cara agregasi dan skema evaluasinya berbeda. Sumber: [f1_per_intent.csv](reports/f1_per_intent.csv).

### Confusion matrix

Confusion matrix pada prediksi out-of-fold dari 504 data train+validation:

![Confusion matrix OOF pada data train dan validation](reports/confusion_matrix_cv.png)

Confusion matrix pada test set model akhir (65 data):

![Confusion matrix test set model intent](reports/confusion_matrix.png)

### Analisis kesalahan klasifikasi

Dari 504 prediksi OOF Logistic Regression, **467 benar** dan **37 salah**, menghasilkan akurasi OOF sekitar 92,66%.

| Intent sebenarnya | Jumlah salah prediksi |
|---|---:|
| `lainnya` | 14 |
| `tanya_produk` | 8 |
| `pemesanan` | 6 |
| `keluhan` | 5 |
| `rekomendasi_paket` | 4 |
| **Total** | **37** |

Pasangan kesalahan yang paling sering muncul:

| Intent sebenarnya | Prediksi model | Jumlah |
|---|---|---:|
| `lainnya` | `tanya_produk` | 8 |
| `tanya_produk` | `lainnya` | 6 |
| `lainnya` | `keluhan` | 4 |
| `rekomendasi_paket` | `tanya_produk` | 4 |
| `keluhan` | `tanya_produk` | 4 |

Contoh:

| Teks | Label sebenarnya | Prediksi | Confidence |
|---|---|---|---:|
| Selamat siang, apakah Anda mengetahui berita terbaru mengenai harga BBM hari ini? | `lainnya` | `tanya_produk` | 0.782 |
| Kak rekomendasi lagu galau yg lagi hits apa yaa 🎧 | `lainnya` | `rekomendasi_paket` | 0.705 |
| dimsm ori 1 porsi isi brp | `tanya_produk` | `pemesanan` | 0.709 |
| Hari Minggu buka gak sihh kak? | `tanya_produk` | `lainnya` | 0.552 |

Kata seperti “harga” dan “rekomendasi” dapat muncul pada pertanyaan di luar konteks usaha. Pertanyaan operasional, ungkapan singkat, dan variasi bahasa lokal juga dapat menyebabkan kebingungan antarkelas. Oleh karena itu, confidence threshold tidak cukup sebagai satu-satunya guardrail. Guardrail konteks bisnis dan pengujian kasus di luar domain harus diterapkan secara terpisah. Tim perlu menyepakati aturan anotasi kasus ambigu; belum diasumsikan ada perubahan label.

Daftar lengkap: [misclassified_cv.csv](reports/misclassified_cv.csv).

### Penentuan confidence threshold

Ambang dipilih dari probabilitas maksimum prediksi OOF Logistic Regression, bukan dari test set. Target evaluasi:

- Accuracy accepted minimal **95%**.
- Coverage minimal **75%**.

Coverage adalah persentase input dengan confidence lebih besar atau sama dengan threshold. Accuracy accepted adalah akurasi khusus pada prediksi yang melewati threshold.

| Threshold | Coverage | Accuracy accepted |
|---|---:|---:|
| 0.20 | 100.0% | 92.7% |
| 0.25 | 99.8% | 92.8% |
| 0.30 | 99.8% | 92.8% |
| 0.35 | 98.0% | 93.3% |
| 0.40 | 96.0% | 94.0% |
| **0.45 (dipilih)** | **92.3%** | **95.7%** |
| 0.50 | 87.1% | 97.0% |
| 0.55 | 82.3% | 97.3% |
| 0.60 | 77.2% | 98.5% |
| 0.65 | 72.6% | 98.6% |
| 0.70 | 64.3% | 98.8% |

Threshold **0.45** dipilih karena merupakan nilai terendah pada grid evaluasi yang memenuhi kedua target sekaligus. Pada OOF, sekitar 465 dari 504 pesan diterima, dengan 445 prediksi benar di antara pesan yang diterima (95,7% setelah pembulatan). Sisanya dialihkan ke pemeriksaan manual atau klarifikasi.

Default threshold pada `src/intent/service.py` telah disesuaikan menjadi `0.45`. Nilai dapat dikonfigurasi melalui environment variable `CONFIDENCE_THRESHOLD`. Jika skor berada di bawah ambang, `IntentService` memunculkan `LowConfidence`; pemetaan menjadi respons HTTP 422 `LOW_CONFIDENCE` pada API asli masih perlu diintegrasikan.

Sumber: [threshold_table.csv](reports/threshold_table.csv). Angka accuracy accepted bukan akurasi seluruh data, bukan hasil test set, dan bukan jaminan performa production.

### Penilaian akhir pada test set

Model terpilih diuji menggunakan 65 data yang disisihkan (13 per kelas). Berikut hasil prediksi kelas biasa tanpa penyaringan confidence threshold:

| Metrik | Nilai |
|---|---:|
| Macro-F1 | **0.922986 (92.30%)** |
| Akurasi | **0.923077 (92.31%)** |
| Jumlah prediksi benar | 60 dari 65 |
| Jumlah prediksi salah | 5 dari 65 |

Laporan klasifikasi (angka dibulatkan sesuai `classification_report.txt`):

| Intent | Precision | Recall | F1-score | Support |
|---|---:|---:|---:|---:|
| `keluhan` | 0.92 | 0.92 | 0.92 | 13 |
| `lainnya` | 0.92 | 0.85 | 0.88 | 13 |
| `pemesanan` | 0.93 | 1.00 | 0.96 | 13 |
| `rekomendasi_paket` | 1.00 | 0.92 | 0.96 | 13 |
| `tanya_produk` | 0.86 | 0.92 | 0.89 | 13 |

Sumber: [summary.json](reports/summary.json) dan [classification_report.txt](reports/classification_report.txt).

Test set masih relatif kecil sehingga satu kesalahan mengubah akurasi sekitar 1,54 poin persentase. Sebagaimana dicatat pada dokumentasi sebelumnya, pernah ada pemeriksaan pada test set awal berukuran 25 data; independensi penuh test set terbaru terhadap proses pengembangan sebelumnya perlu dikonfirmasi. Bila konfigurasi model diubah berdasarkan hasil test yang telah diketahui, gunakan test set baru yang benar-benar disisihkan untuk evaluasi independen.

## 7. Pengujian Guardrail di Luar Konteks

Mock `ask-menu` sudah menolak beberapa kata kunci (misalnya cuaca dan politik), tetapi mekanisme tersebut belum memenuhi guardrail final. Model intent juga dapat salah menganggap pertanyaan di luar domain sebagai pertanyaan produk dengan confidence tinggi.

Rencana guardrail final:

- Validasi konteks bisnis sebelum fitur generatif atau RAG menjawab.
- Tolak pertanyaan di luar lingkup usaha dengan sopan.
- Jika model ragu, minta klarifikasi atau alihkan ke pemeriksaan manusia.
- Jangan mengarang menu, harga, atau kebijakan usaha.

Untuk memenuhi rubrik, uji minimal 10 pertanyaan di luar konteks setelah implementasi final. Catat respons aktual dan status lolos/gagal pada tabel pengujian, serta jumlah penolakan yang sesuai. Tambahkan uji pertanyaan valid sebagai kontrol agar guardrail tidak menolak pelanggan yang sah.

**Status: belum diuji secara final.** Tidak ada angka keberhasilan guardrail yang diklaim saat ini.

## 8. Fitur Generatif, RAG, dan Model Sentimen

| Fitur | Rancangan / evaluasi yang direncanakan | Status |
|---|---|---|
| Ekstraksi pesanan | API model proprietary (rencana: Gemini), structured prompt, validasi JSON, kecocokan item dan kuantitas terhadap katalog | Belum diimplementasikan |
| Rekomendasi bundling | Rekomendasi sesuai anggaran; total dan validitas item harus diperiksa dengan kode | Belum diimplementasikan |
| Structured prompt | Template berisi peran, aturan konteks, gaya bahasa, serta format output; few-shot bila diperlukan | Direncanakan |
| RAG tanya jawab | Knowledge base resmi, embedding multilingual, ChromaDB, retrieval, dan model generation; evaluasi relevansi sumber serta ketepatan jawaban | Direncanakan |
| Klasifikasi sentimen | Model tambahan dilatih dari ulasan berlabel positif/negatif; macro-F1, confusion matrix, dan test set terpisah; integrasi hasil ke aplikasi/dasbor | Direncanakan |

Model generatif akan menjadi fitur pendukung yang terpisah dari model utama klasifikasi intent yang dilatih sendiri. Untuk RAG, nama dan versi embedding model, konfigurasi vector database, versi knowledge base serta model generation akan didokumentasikan setelah pemilihan dan implementasi. Sumber dataset dan prosedur anotasi model sentimen juga akan ditambahkan setelah tersedia.

## 9. Teknologi dan Sumber

### Library yang digunakan

| Item | Versi yang tercatat | Kegunaan | Sumber |
|---|---|---|---|
| scikit-learn | 1.10.0 | TF-IDF, training, cross-validation, metrik | https://scikit-learn.org/ |
| pandas | 3.1.2 | Pemuatan dan pengolahan data | https://pandas.pydata.org/ |
| numpy | 2.5.5 | Komputasi numerik | https://numpy.org/ |
| scipy | 1.18.1 | Dependensi komputasi scikit-learn | https://scipy.org/ |
| joblib | 1.6.0 | Penyimpanan dan pemuatan model | https://joblib.readthedocs.io/ |
| matplotlib | 3.11.2 | Visualisasi confusion matrix | https://matplotlib.org/ |
| FastAPI | 0.168.1 | Mock REST API dan OpenAPI | https://fastapi.tiangolo.com/ |
| Uvicorn | 0.58.0 | Server ASGI | https://www.uvicorn.org/ |
| Pydantic | 2.14.4 | Skema dan validasi input API | https://docs.pydantic.dev/ |
| Python standard library | Python 3.13 pada log environment pengembangan | Regex, JSON, pengelolaan path dan environment | https://docs.python.org/3/ |

Versi library model mengikuti `requirements.txt` yang digunakan untuk training. Versi FastAPI, Uvicorn dan Pydantic diambil dari log instalasi environment pengembangan; pastikan ketiganya juga tercatat di `requirements.txt` terbaru sebelum handoff. Sumber dataset dijelaskan pada bagian 4. Tidak ada model pralatih yang digunakan dalam pipeline klasifikasi intent.

### Komponen yang direncanakan

- Generation: Gemini API (model/version belum dipilih), dokumentasi https://ai.google.dev/gemini-api/docs.
- Embedding: Sentence Transformers multilingual (model/version belum dipilih), dokumentasi https://www.sbert.net/.
- Vector database: ChromaDB, dokumentasi https://docs.trychroma.com/.
- Kanal: WhatsApp Cloud API (nomor uji), dokumentasi https://developers.facebook.com/docs/whatsapp/cloud-api/.

Komponen di atas merupakan rencana, bukan daftar dependensi yang sudah dipasang atau layanan yang sudah berfungsi.

## 10. REST API dan Kontrak Integrasi (Mock)

Mock API terdapat pada `app/main.py` untuk membantu tim Full-stack mengembangkan integrasi sesuai draf kontrak. Seluruh respons AI di endpoint ini masih berupa contoh atau pencocokan kata kunci. `GET /api/v1/health` mengembalikan versi `mock-v0`, bukan verifikasi kesehatan model asli.

| Endpoint | Request utama | Fungsi / status |
|---|---|---|
| `GET /api/v1/health` | — | Health check mock |
| `POST /api/v1/predict-intent` | `text` | Klasifikasi intent mock; akan menggunakan model asli |
| `POST /api/v1/extract-order` | `text` | Ekstraksi pesanan dummy |
| `POST /api/v1/recommend-bundle` | `budget`, opsional `people`, `preference` | Rekomendasi dummy |
| `POST /api/v1/ask-menu` | `question` | Jawaban dummy dan penolakan kata kunci terbatas |

Contoh request `POST /api/v1/predict-intent`:

```json
{
  "text": "Kak pesan mochi mix 2 sama tiramisu 1"
}
```

Contoh respons Mock API (confidence 0.96 adalah nilai dummy, bukan hasil model):

```json
{
  "intent": "pemesanan",
  "confidence": 0.96,
  "all_scores": {
    "pemesanan": 0.96,
    "tanya_produk": 0.01,
    "rekomendasi_paket": 0.01,
    "keluhan": 0.01,
    "lainnya": 0.01
  }
}
```

Format error seragam:

```json
{
  "error": {
    "code": "INVALID_INPUT",
    "message": "Teks tidak boleh kosong."
  }
}
```

| HTTP | Code | Keterangan |
|---|---|---|
| 400 | `INVALID_INPUT` | Input tidak valid, teks kosong atau lebih dari 500 karakter |
| 422 | `LOW_CONFIDENCE` | Prediksi di bawah ambang; perlu pemeriksaan manual (disimulasikan di mock) |
| 429 | `QUOTA_EXCEEDED` | Kuota API generatif habis (disimulasikan di mock) |
| 503 | `AI_SERVICE_UNAVAILABLE` | Layanan tidak tersedia / timeout (disimulasikan di mock) |
| 500 | `INTERNAL_ERROR` | Kesalahan internal (disimulasikan di mock) |

Mock menggunakan Pydantic untuk validasi panjang teks, nilai anggaran, dan jumlah orang. Input berisi whitespace saja masih perlu ditolak secara eksplisit pada API. Header `X-Mock-Error` dapat digunakan untuk simulasi error, tetapi tidak boleh dibiarkan sebagai mekanisme pemicu error saat layanan produksi digunakan.

Kontrak final, termasuk endpoint, skema request/response, kode error, dan mapping intent, perlu dikonfirmasi bersama tim Full-stack dan tautan dokumen kesepakatannya ditambahkan. Endpoint awal `/api/v1/co-pilot/parse` serta label `CHECK_TABLE_STATUS` belum tersedia pada implementasi saat ini; pastikan apakah keduanya masih diwajibkan dalam kontrak akhir.

## 11. Cara Menjalankan

Jalankan perintah dari direktori `ai-service`. Jika virtual environment sudah tersedia, gunakan environment yang sama.

### Instalasi (Windows PowerShell)

```powershell
cd ai-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Untuk macOS/Linux, aktivasi menggunakan `source .venv/bin/activate`. Perintah `cd ai-service` tidak diperlukan jika terminal sudah berada di folder tersebut.

Jika tiga dependensi API belum tercatat dalam requirements, tambahkan versi yang sesuai dengan environment pengembangan:

```txt
fastapi==0.168.1
uvicorn==0.58.0
pydantic==2.14.4
```

### Training dan evaluasi model intent

```powershell
# Perbandingan model, training pipeline akhir, dan evaluasi test set
python -m src.intent.train

# F1 per intent, analisis error, confusion matrix CV, dan threshold
python -m src.intent.evaluate

# Eksperimen normalisasi custom dan ekstraksi fitur
python -m src.intent.experiments
```

Model yang sudah tersedia tidak perlu dilatih ulang untuk sekadar menjalankan eksperimen atau serving. Jika mengubah konfigurasi setelah melihat hasil test, gunakan test set baru untuk penilaian independen. Simpan semua hasil evaluasi di `reports/`.

Gunakan versi scikit-learn yang sama saat melatih dan memuat model. Pastikan `data/normalization.csv` dan modul preprocessing tersedia bersama artefak `.joblib`. Hanya muat artefak joblib dari sumber yang dipercaya.

### Menjalankan Mock API

```powershell
python -m uvicorn app.main:app --reload --port 8000
```

- Swagger UI: http://127.0.0.1:8000/docs
- OpenAPI JSON: http://127.0.0.1:8000/openapi.json
- Health check: http://127.0.0.1:8000/api/v1/health

Dari root repositori, alternatifnya adalah `python -m uvicorn app.main:app --app-dir ai-service --reload`.

### Contoh request lokal (PowerShell)

```powershell
Invoke-RestMethod http://127.0.0.1:8000/api/v1/health

Invoke-RestMethod -Method Post `
  -Uri http://127.0.0.1:8000/api/v1/predict-intent `
  -ContentType "application/json" `
  -Body '{"text":"Kak pesan mochi mix 2"}'
```

Untuk menguji format error pada mock:

```powershell
Invoke-RestMethod -Method Post `
  -Uri http://127.0.0.1:8000/api/v1/predict-intent `
  -Headers @{"X-Mock-Error" = "429"} `
  -ContentType "application/json" `
  -Body '{"text":"halo"}'
```

Uji manual juga dapat dilakukan melalui Swagger. Automated API test, pengujian guardrail final, dan pengujian deployment perlu ditambahkan; belum ada klaim seluruhnya lulus.

## 12. Keterbatasan dan Rencana Tindak Lanjut

- Dataset didominasi data sintetis (544 dari 569). Hasil evaluasi belum tentu mewakili percakapan pelanggan sebenarnya.
- Test set hanya 65 data. Belum ada hasil evaluasi terpisah antara test sintetis dan manual.
- Walaupun tidak ditemukan duplikasi persis setelah normalisasi, kemungkinan parafrasa atau template sintetis yang mirip antarfold masih ada. Kamus normalisasi dibuat dari train+validation, yang dapat membuat estimasi cross-validation optimistis.
- Intent `lainnya` dan `tanya_produk` relatif sering tertukar. Perjelas pedoman anotasi dan lakukan evaluasi guardrail independen.
- Confidence belum dikalibrasi; ambang 0.45 dipilih pada OOF dan perlu dievaluasi kembali pada data representatif ketika sistem digunakan.
- API saat ini mock, bukan serving model asli. Respons generatif dan rekomendasi belum dapat diandalkan untuk pesanan sungguhan.
- RAG, model sentimen, structured prompt, integrasi kanal WhatsApp, dan deployment online masih perlu diimplementasikan.
- Pesanan dari GrabFood, TikTok, dan Instagram tidak dibaca otomatis. Integrasi platform tersebut di luar cakupan langsung; pesan dapat ditempelkan ke sistem sesuai desain.
- Aplikasi tidak terhubung ke rekening bank atau payment gateway. Ini prototipe/MVP, bukan klaim siap produksi.

### Checklist pengerjaan

| Kategori | Kriteria | Status |
|---|---|---|
| Main Quest | Masalah, pengguna sasaran, penanganan sebelumnya | Terdokumentasi |
| Main Quest | Model AI utama berdasarkan data Data Science | Selesai |
| Main Quest | Preprocessing | Selesai |
| Main Quest | Sumber data dan library | Terdokumentasi sebagian; identitas LLM dan data manual perlu dikonfirmasi |
| Main Quest | Fitur generatif proprietary | Belum |
| Main Quest | Perbandingan minimal dua konfigurasi dan alasan pemilihan | Selesai |
| Main Quest | Serving REST API model asli secara online | Mock tersedia, belum selesai |
| Pengembangan Model AI | Keseimbangan kelas | Selesai |
| Pengembangan Model AI | Teknik peningkatan performa | Selesai, dibuktikan dengan eksperimen preprocessing/fitur |
| Pengembangan Model AI | Test set terpisah dan dokumentasi metrik | Selesai; keterbatasan test dijelaskan |
| Pengembangan Model AI | Model tambahan (sentimen) | Direncanakan |
| Fitur Generatif | RAG (generation, embedding, vector database) | Direncanakan |
| Fitur Generatif | Klasifikasi ≥4 intent dan routing | Model 5 intent tersedia; routing belum |
| Fitur Generatif | Structured prompt | Direncanakan |
| Fitur Generatif | Guardrail dan minimal 10 pengujian di luar konteks | Mock terbatas; belum diuji final |
| Penyajian dan Integrasi | Kesepakatan kontrak Full-stack | Draf tersedia; kesepakatan belum dikonfirmasi |
| Penyajian dan Integrasi | Validasi input dan kegagalan AI | Validasi/error mock tersedia; integrasi aktual belum |
| Penyajian dan Integrasi | Integrasi WhatsApp/kanal UMKM | Direncanakan |
| Penyajian dan Integrasi | Swagger/OpenAPI | Tersedia untuk mock; perbarui saat API asli selesai |

## 13. Tim

| Nama | Peran |
|---|---|
| Fahad Muhammad Alfarizi | Perlu dikonfirmasi |
| Azkiya Fauzan Sri Hidayat | Perlu dikonfirmasi |
| Ahmad Fadhilah Gumantara | Dev AI 2 — pengembangan dan evaluasi model AI |

Nama PIC Data Science, Full-stack serta penanggung jawab Dev AI 1 perlu dilengkapi bersama tim.

Program: Asah 2026, dipimpin Dicoding dan didukung GoTo.
