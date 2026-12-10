# Mock API AI POS Teman Mulut

Respons di sini hanya contoh (belum model AI). Dipakai Full-stack untuk integrasi.

## Menjalankan
```bash
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Dokumentasi interaktif: http://localhost:8000/docs

## Contoh
```bash
curl http://localhost:8000/api/v1/health
curl -X POST http://localhost:8000/api/v1/predict-intent \
  -H "Content-Type: application/json" -d '{"text":"Kak pesan mochi mix 2"}'
```

## Menguji error
Tambahkan header `X-Mock-Error` dengan nilai 422, 429, 500, atau 503:
```bash
curl -X POST http://localhost:8000/api/v1/predict-intent \
  -H "Content-Type: application/json" -H "X-Mock-Error: 429" -d '{"text":"halo"}'
```
Teks kosong atau lebih dari 500 karakter menghasilkan 400 INVALID_INPUT.
