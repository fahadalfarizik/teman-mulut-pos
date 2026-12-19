# Integrasi Telegram — Teman Mulut POS

Proof of concept untuk Side Quest integrasi solusi AI ke kanal UMKM. Menggunakan Telegram Bot API dengan long polling (`getUpdates` dan `sendMessage`), tanpa webhook publik dan tanpa Cloudflare Tunnel. AI Service sebelumnya tetap berjalan lokal pada port 8000. Bot memanggil `POST /api/v1/route-intent` sesuai kontrak v0.6.0 dan menggunakan guardrail, classifier, RAG/Gemini, extract-order, recommend-bundle dan arahan keluhan yang sudah ada.

Tidak perlu menjalankan WhatsApp Bridge. Tidak perlu mengubah app/main.py, melatih model lagi, atau membuat database baru.

## 1. Instalasi

Ekstrak isi ZIP ke dalam `ai-service/`. Arsip berisi:
- `app/telegram_bot.py`: long polling, format respons, panggilan API AI.
- `tests/test_telegram_bot.py`: pengujian otomatis.
- `requirements-telegram.txt`: dependensi tambahan (httpx, python-dotenv).
- `.env.telegram.example`: contoh konfigurasi.
- Panduan ini.

Di PowerShell, dari folder ai-service dengan venv AI Service aktif:

```powershell
python -m pip install -r requirements-telegram.txt
python -m unittest discover -s tests -p test_telegram_bot.py -v
```

Pengujian pengembangan: 12/12 lulus dengan data sintetis dan mock HTTP/AI, belum pengujian Telegram nyata. Tidak membutuhkan token asli maupun kuota Gemini.

## 2. Buat bot via BotFather

1. Buka https://t.me/BotFather (pastikan bot resmi).
2. Kirim `/newbot`.
3. Masukkan nama, contoh: Teman Mulut AI.
4. Masukkan username unik yang diakhiri bot, contoh: TemanMulutPOSDemoBot (sesuaikan jika sudah dipakai).
5. Simpan token dari BotFather secara rahasia. Jangan gunakan token dari contoh dokumentasi dan jangan bagikan token melalui screenshot, chat, atau Git.
6. Buka bot yang baru dibuat melalui tautan dari BotFather. Tambahkan bot hanya untuk chat pribadi dalam demo.

Tambahkan variabel berikut ke .env yang sudah ada di ai-service (jangan menimpa konfigurasi Gemini/model/RAG):

```env
TELEGRAM_BOT_TOKEN=
TELEGRAM_ALLOWED_CHAT_IDS=
AI_SERVICE_URL=http://127.0.0.1:8000
```

Isi token dari BotFather. Cek `git check-ignore .env`, pastikan .env tidak di-track Git. Jika token bocor, revoke lewat BotFather dan ganti token.

## 3. Cari chat ID penguji

Jalankan mode setup khusus pada bot baru yang kamu kontrol:

```powershell
python -m app.telegram_bot --discover-chat-id
```

Buka chat pribadi bot di Telegram, klik Start, lalu kirim `/whoami` (bukan ke BotFather). Program mencetak TELEGRAM_ALLOWED_CHAT_IDS=<ID chat> lalu berhenti. Pastikan ID berasal dari chat sendiri, bukan pengirim lain; jika ragu, buat ulang bot atau ulangi pengujian secara terkendali. Mode discovery tidak memanggil AI atau mengirim pesan.

Salin ID ke .env. Untuk beberapa penguji yang disetujui, pisahkan ID chat dengan koma (angka positif). Jangan commit ID pribadi.

Mode normal hanya menerima pesan dari chat pribadi yang masuk allowlist. Grup, channel, pengirim tak terdaftar, update edit, dan event lain tidak diteruskan ke AI. Bot tidak mengirim pesan proaktif.

## 4. Jalankan bot

Terminal pertama, dari ai-service:

```powershell
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Pastikan `/docs` dan `POST /api/v1/route-intent` sudah berjalan dengan model asli. Gemini API dan katalog memakai konfigurasi proyek yang sudah ada.

Terminal kedua, dari ai-service dengan venv aktif:

```powershell
python -m app.telegram_bot
```

Bot melakukan pemeriksaan getMe dan getWebhookInfo sebelum polling. Gunakan hanya satu proses bot dengan token yang sama. Jika bot sudah memiliki webhook, gunakan bot baru khusus demo atau koordinasikan penghapusan webhook dengan tim terlebih dahulu (program tidak menghapusnya otomatis). Terminal akan menampilkan status aktif bila berhasil.

Kirim `/start` ke bot pribadi. Setelah salam, coba pertanyaan menu. `/help` untuk bantuan, `/cancel` untuk menghapus konteks klarifikasi anggaran. Bot menerima koneksi keluar ke Telegram melalui internet; AI Service tidak terekspos.

## 5. Acceptance test nyata (belum diuji)

| Pesan/tindakan | Hasil yang diharapkan |
|---|---|
| /start | Salam dan contoh pertanyaan |
| Berapa harga Dimsum Original isi 4? | Jawaban dari katalog melalui ask-menu |
| Pesan Dimsum Original isi 4 dua paket | Draf pesanan; belum transaksi |
| Rekomendasi paket dimsum untuk berdua | Meminta budget jika model memilih rekomendasi_paket |
| 50 ribu | Rekomendasi paket atau fallback jika data tidak cukup |
| Pesanan saya salah, Kak | Anjuran menghubungi kasir |
| Siapa presiden Indonesia? | Penolakan ramah dari guardrail |
| Kirim pesan melalui chat tidak terdaftar | Tidak ada respons dan tidak memanggil AI |
| Hentikan AI Service lalu kirim pesan menu | Pesan layanan tidak tersedia; hidupkan kembali AI Service |

Catat respons aktual, model dan confidence bila diperlukan; klasifikasi dapat meminta klarifikasi. Jangan mengubah threshold hanya untuk meloloskan satu contoh. Ambil screenshot hasil nyata tanpa token, nomor/ID pribadi atau data pelanggan. Tambahkan tabel pengujian ke README utama dan sampaikan hasil ke Full-stack. Kriteria Side Quest kanal UMKM baru dapat ditandai setelah alur nyata terbukti berhasil. Serving online stabil untuk backend adalah kriteria terpisah.

## 6. Penanganan masalah

- Bot gagal dengan kode 401/404: cek token dari BotFather; perbarui .env kalau token dicabut.
- 409: pastikan tidak ada proses lain memakai token ini; periksa webhook.
- /start tidak mendapat balasan: cek terminal bot, chat ID allowlist, identitas bot, dan jaringan.
- /start berhasil, menu gagal: uji route-intent via Swagger, model/katalog/Gemini, dan AI_SERVICE_URL.
- 429 dari Telegram: bot menghormati retry_after, tidak mengirim ulang balasan otomatis. 429 dari AI: balasan meminta pengguna mencoba kembali nanti.
- Program memakai koneksi HTTP langsung tanpa proxy environment. Jika jaringan memerlukan proxy, sesuaikan konfigurasi HTTP secara aman.
- Jangan kirim kredensial atau data pribadi dalam chat; teks pertanyaan dapat diteruskan ke Gemini melalui AI Service, tetapi payload route-intent tidak berisi ID chat.

## 7. Batasan PoC

State klarifikasi anggaran berada dalam RAM dengan masa aktif 30 menit, bukan riwayat chat lengkap. Anggaran dapat dimasukkan seperti 50000, 50.000, 50rb atau 50 ribu setelah bot memintanya; people/preference tidak diekstrak otomatis. Input teks maksimal 500 karakter. Balasan dipotong hingga 1800 karakter untuk demo. Media tidak diunduh. Draf, rekomendasi, dan keluhan tidak otomatis membuat transaksi/tiket POS; harus dikonfirmasi/kopel ke backend oleh tim.

Polling memproses satu batch secara berurutan dan memakai offset untuk konfirmasi update. Tidak ada deduplikasi persisten, antrean durable, atau jaminan tepat satu kali pengiriman; restart atau jaringan bermasalah bisa menyebabkan duplikasi/kehilangan balasan. Gunakan satu bot process, periksa log aman (kode error, bukan URL/token/chat mentah), dan gunakan data sintetis. Untuk produksi, implementasikan persistensi/idempotensi, kontrol akses/rate limit, monitoring, autentikasi antarservice, dan host yang selalu aktif. Bot lokal hanya berfungsi selama laptop, AI Service, terminal bot, dan internet tersedia.

## Referensi resmi

- Telegram Bot API: https://core.telegram.org/bots/api
- BotFather: https://core.telegram.org/bots/features#botfather
- Telegram Bots FAQ: https://core.telegram.org/bots/faq
