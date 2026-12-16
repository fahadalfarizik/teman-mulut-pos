# Kontrak Integrasi AI Service — Teman Mulut (draft v0.4.0)

Dokumen handoff AI Engineer B. Konfirmasi bersama Full-stack dan Engineer A
sebelum dinyatakan sebagai kesepakatan final.

## Akses pengembangan

- Express.js POS Backend: http://localhost:5000
- FastAPI AI service: http://127.0.0.1:8000
- Swagger FastAPI: http://127.0.0.1:8000/docs
- Usulan konfigurasi Backend: AI_SERVICE_URL=http://127.0.0.1:8000
- Saat deployment, URL AI harus diganti dengan alamat yang dapat dijangkau
  oleh server Backend; localhost di server terpisah tidak akan berfungsi.
  Frontend hanya mengakses Backend.

## Endpoint AI

| Method | Path FastAPI | Request | Status pengembangan |
|---|---|---|---|
| GET | /api/v1/health | - | Tersedia |
| POST | /api/v1/predict-intent | text | Model intent dilatih Engineer A |
| POST | /api/v1/recommend-bundle | budget, people?, preference? | Implementasi nyata (Gemini + katalog) |
| POST | /api/v1/extract-order | text | Implementasi nyata (Gemini + katalog) |
| POST | /api/v1/ask-menu | question | Mock hingga RAG Engineer A selesai |

### Rekomendasi paket

Request:
```json
{"budget":50000,"people":3,"preference":"yang manis"}
```

Contoh respons (bukan hasil tetap):
```json
{
  "bundles": [
    {
      "title":"Paket 1 - Mochi Mix Varian & Tiramisu",
      "items":[{"menu_id":"MOCHI_MIX_3","qty":1},{"menu_id":"TIRAMISU_CLASSIC","qty":2}],
      "total_price":50000,
      "reason":"Pilihan AI dari katalog, sisa budget Rp0."
    }
  ]
}
```
- budget dan people (jika ada) integer positif; budget dalam IDR.
- Respons 200 dapat berisi 0–3 paket, termasuk {"bundles":[]} jika tidak
  ada produk terjangkau. Frontend harus menangani array kosong dan
  menampilkan semua pilihan yang ada, bukan hanya bundles[0].
- qty berarti jumlah unit jual/paket, bukan jumlah potong di dalam paket.
- Reason dibentuk dari fakta yang tervalidasi dan bukan klaim stok/porsi.
- Rekomendasi hanya draf; preferensi/kecukupan porsi harus diperiksa kasir.

### Ekstraksi pesanan

Request:
```json
{"text":"Pesan mochi mix isi 3 sebanyak 2 paket, dimsum mentai 1 paket, ambil jam 3 sore."}
```

Contoh respons:
```json
{
  "items": [
    {"menu_id":"MOCHI_MIX_3","name":"Mochi Mix Varian Isi 3","qty":2,"matched":true},
    {"menu_id":"DIMSUM_MENTAI_6","name":"Dimsum Mentai Isi 6","qty":1,"matched":true}
  ],
  "unmatched":[],
  "note":"ambil jam 3 sore",
  "needs_review":false
}
```
Text maksimal 500 karakter. Kosong/spasi saja invalid. Item yang ambigu,
tidak diketahui, ukuran/satuan tidak jelas, atau tidak tersedia dapat
masuk unmatched berupa daftar string. needs_review=true berarti ada
masalah yang membutuhkan koreksi. Bahkan bila false, kasir tetap wajib
memeriksa pesan asli dan mengonfirmasi draf sebelum transaksi.

### Model intent / tanya menu

Intent request: {"text":"pesan dimsum mentai 1 paket"}.
Response: intent, confidence, all_scores. HTTP 422 LOW_CONFIDENCE bila
confidence di bawah threshold. Intent dipakai sebagai routing; endpoint
fitur tertentu juga dapat dipanggil secara langsung dari tab pilihan.
Tanya menu request: {"question":"Berapa harga dimsum mentai?"}.
Response: answer, sources, in_scope. Status: masih mock; koordinasi Engineer A.

## Format error

Contoh:
```json
{"error":{"code":"QUOTA_EXCEEDED","message":"Kuota API generatif habis."}}
```

| HTTP | code | UX yang disarankan |
|---|---|---|
| 400 | INVALID_INPUT | Tampilkan pesan dan perbaiki input |
| 422 | LOW_CONFIDENCE | Minta pemeriksaan atau pilih tab secara manual |
| 429 | QUOTA_EXCEEDED | Tampilkan bahwa AI sementara tidak tersedia; input manual tetap dapat digunakan |
| 503 | AI_SERVICE_UNAVAILABLE | Tampilkan kegagalan/timeout; input manual tetap dapat digunakan |
| 500 | INTERNAL_ERROR | Tampilkan kesalahan umum; tidak menampilkan detail internal/credential |

X-Mock-Error adalah header pengujian lokal, jangan meneruskannya dari
request frontend bebas ke deployment produksi.

## Integrasi yang perlu disepakati

1. Full-stack membuat proxy/penghubung backend ke FastAPI. Usulan path
   Backend /api/v1/ai/recommend-bundle dan /api/v1/ai/extract-order;
   path pada FastAPI tetap seperti tabel. Jangan menyimpan API key di frontend.
2. Backend menetapkan timeout dengan mempertimbangkan pemrosesan LLM;
   client saat ini menggunakan 30 detik pada panggilan provider. Tangani
   kegagalan koneksi/timing dari sisi Backend juga.
3. Gunakan menu_id unik yang stabil untuk menghubungkan SKU AI dengan
   productId database POS; sepakat pemetaan final. Kode dalam katalog
   saat ini adalah draft dari pricelist UMKM. Qty API = quantity unit jual.
4. Harga dari database katalog resmi, bukan dari input pengguna atau LLM.
   Backend menghitung ulang total dan mengecek stok/ketersediaan sebelum
   transaksi. Katalog JSON saat ini hanya snapshot pricelist; stok dan
   atribut tertentu belum tersedia.
5. UI menampilkan unmatched, note dan needs_review, memungkinkan edit dan
   konfirmasi kasir sebelum menambah pesanan. Jangan mengubah draf AI menjadi
   transaksi secara otomatis.
6. Gunakan data sintetis atau data yang telah dihilangkan identitasnya;
   jangan meneruskan nomor telepon, alamat atau PII pelanggan ke provider
   free tier tanpa kebijakan dan persetujuan yang sesuai.
7. Untuk layanan online, sepakati pembatasan akses/rate limiting,
   penyimpanan secret, konfigurasi lingkungan, log tanpa PII, serta
   nonaktifkan simulasi publik. Jangan menyertakan .env pada PR.
8. Catat bukti integrasi online (URL uji, request/response dari back-end)
   dan hasil evaluasi nyata di README proyek.

## Pengujian evaluasi

Jalankan server FastAPI pada terminal pertama. Di terminal kedua:
```powershell
python -m scripts.evaluate_ai_features
```
Laporan berpasangan JSON dan Markdown disimpan ke reports.
Metrik lulus skenario ini tidak sama dengan akurasi generalisasi.

## PIC & status

Engineer B: kontrak AI, katalog, Gemini, bundling, ekstraksi, pengujian.
Engineer A: preprocessing/model intent/RAG, evaluasi intent dan penolakan.
Full-stack: proxy Backend, database, UI POS, transaksi, deployment bersama.
Kontrak ini belum menyatakan integrasi online atau kesepakatan bersama selesai.
