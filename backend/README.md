# Teman Mulut POS - Backend

REST API untuk aplikasi POS Teman Mulut, dibangun dengan Node.js dan Express.js.
Status saat ini: fondasi server. Data masih disimpan in-memory, jadi hilang saat server restart.

## Prasyarat
- Node.js (disarankan versi LTS) dan npm
- Postman (untuk pengujian)

## Setup
```bash
cd backend
npm install
cp .env.example .env     # Windows PowerShell: copy .env.example .env
npm run dev
```
Server berjalan di http://localhost:5000

## Environment
| Variabel | Fungsi | Default |
|---|---|---|
| PORT | Port server | 5000 |

## Scripts
- `npm start`: jalankan server
- `npm run dev`: jalankan dengan nodemon (auto-restart)

## Struktur Folder
```
src/
├── server.js
├── app.js
├── routes/
├── controllers/
├── middlewares/    (errorHandler, validate)
└── validators/     (schema.js)
postman/            (koleksi Postman)
```

## Endpoint
Semua endpoint tersedia di prefix `/api` dan `/api/v1`.

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | /api/health | Cek server hidup |
| GET | /api/products | Daftar produk |
| POST | /api/products | Tambah produk (divalidasi Joi) |
| GET | /api/transactions | Daftar transaksi |
| POST | /api/transactions | Simpan transaksi (divalidasi Joi) |

## Format Response
Sukses:
```json
{ "status": "success", "message": "...", "data": {} }
```
Error:
```json
{ "status": "error", "message": "Validasi gagal", "details": ["..."] }
```

## Hasil Pengujian
Koleksi: `postman/TemanMulut_BE.postman_collection.json`

| Skenario | Request | Hasil diharapkan | Hasil aktual |
|---|---|---|---|
| Transaksi valid | POST /api/transactions | 200 OK | 200 OK |
| Quantity minus | POST /api/transactions | 400 Bad Request | 400 Bad Request |
| Items kosong | POST /api/transactions | 400 Bad Request | 400 Bad Request |
| paymentMethod hilang | POST /api/transactions | 400 Bad Request | 400 Bad Request |
| Produk valid | POST /api/products | 200 OK | 200 OK |
| Harga produk minus | POST /api/products | 400 Bad Request | 400 Bad Request |
| Health check | GET /api/health | 200 OK | 200 OK |
| Route tidak ada | GET /api/xyz | 404 Not Found | 404 Not Found |