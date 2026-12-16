# Tahap 4 — ekstraksi pesanan

1. Pastikan venv aktif dan stage 1, 2, 3 sudah ada.
2. Backup atau compare app/main.py jika ada perubahan anggota lain.
3. Ekstrak file ZIP dari root ai-service. File app/main.py versi 0.4.0
   sudah termasuk endpoint bundling lama dan endpoint ekstraksi baru.
   Tanya menu masih mock (Engineer A).
4. Jalankan `python -m unittest discover -s tests -v`.
   Target: 62 test OK (40 lama + 18 unit extractor + 4 endpoint).
5. Jalankan smoke test Gemini nyata `python -m src.order.extractor`.
   Pakai pesan sintetis; jangan kirim data pribadi pelanggan ke free-tier API.
6. Jalankan server `python -m uvicorn app.main:app --reload --port 8000`.
7. Buka http://127.0.0.1:8000/docs dan coba POST /api/v1/extract-order.

Contoh input:
```json
{"text":"Kak pesan mochi mix isi 3 sebanyak 2 paket, dimsum mentai 1 paket, ambil jam 3 sore."}
```
Target: MOCHI_MIX_3 qty 2, DIMSUM_MENTAI_6 qty 1, catatan verbatim.
Coba juga {"text":"pesan mochi mix 2"} (ambigu, needs_review true),
{"text":"pesan pizza 1"} (menu tidak dikenal, needs_review true),
dan {"text":"pesan dimsum mentai 2 pcs"} (konfirmasi potong vs paket).

API menyimpan item yang cocok, alasan masalah pada unmatched (list string),
catatan pada note, dan needs_review. Nilai matched hanya menyatakan
pencocokan produk/qty yang berhasil, bukan konfirmasi transaksi.
Jika needs_review true, jangan masukkan pesanan otomatis ke keranjang.
Bahkan bila false, kasir wajib verifikasi pesan asli, stok, dan harga.
Model dapat luput menangkap informasi pelanggan; pengujian real dan
dataset gold standard tetap perlu.

File baru tidak menghapus katalog, model intent atau konfigurasi Gemini.
