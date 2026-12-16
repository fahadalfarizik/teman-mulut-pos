# Integrasi rekomendasi bundling — tahap 3

Ekstrak ZIP di dalam ai-service. File asli app/main.py, model intent,
katalog, dan client Gemini tidak diganti.

1. Jalankan unit test bundling di root ai-service:
   `python -m unittest discover -s tests -p test_bundler.py -v`
2. Uji Gemini nyata (satu permintaan sintetis): `python -m src.recommendation.bundler`.
3. Edit app/main.py sesuai perubahan berikut.

## Tambah import (jangan menghapus import model intent)

```python
from src.catalog import CatalogError
from src.llm.client import LLMError
from src.recommendation.bundler import BundleInputError, BundleResponse, recommend_bundles
```

## Perbarui skema request yang sudah ada

```python
class BundleIn(BaseModel):
    budget: int = Field(..., gt=0, strict=True, description="Bujet dalam rupiah")
    people: Optional[int] = Field(None, gt=0, strict=True)
    preference: Optional[str] = Field(None, max_length=MAX_TEXT)
```

## Ganti hanya decorator dan fungsi recommend_bundle lama

Jangan menambah endpoint kedua dengan path yang sama.

```python
@app.post("/api/v1/recommend-bundle", response_model=BundleResponse)
def recommend_bundle(body: BundleIn, x_mock_error: Optional[str] = Header(None)):
    if (err := simulate(x_mock_error)):
        return err
    try:
        return recommend_bundles(body.budget, body.people, body.preference)
    except BundleInputError as exc:
        return error_response(400, str(exc))
    except CatalogError:
        return error_response(503, "Katalog menu belum tersedia atau tidak valid.")
    except LLMError as exc:
        return error_response(exc.status_code, str(exc))
```

Perbarui deskripsi FastAPI: intent dan rekomendasi paket nyata; ekstraksi
serta tanya menu masih mock. Jangan mengubah endpoint lain.

## Test endpoint (offline)

FastAPI TestClient mungkin membutuhkan httpx. Jika belum terpasang:
`python -m pip install httpx`.

`python -m unittest discover -s tests -p test_bundle_endpoint.py -v`

Kemudian jalankan semua test:
`python -m unittest discover -s tests -v`

## Server

`python -m uvicorn app.main:app --reload --port 8000`

Buka http://127.0.0.1:8000/docs dan coba POST /api/v1/recommend-bundle:

```json
{"budget": 50000, "people": 3, "preference": "yang manis"}
```

Jika budget terlalu rendah, hasil HTTP 200 adalah {"bundles": []}.
Koordinasikan dengan Full-stack untuk memeriksa list kosong, menampilkan
semua paket (bukan hanya bundles[0]), mengirim angka JSON, dan menampilkan
pesan error HTTP 400/429/503.

Harga selalu dihitung dengan katalog. Reason dibuat dari fakta
yang diverifikasi kode, bukan teks bebas LLM. Preferensi dan jumlah orang
adalah panduan untuk Gemini, bukan bukti kecukupan porsi, ketersediaan,
komposisi, atau kecocokan alergi. Hindari data pribadi pelanggan pada prompt.
Nama SKU provisional bertanda requires_variant_confirmation tidak
dipakai pada rekomendasi otomatis. Harga/ketersediaan harus dikonfirmasi
kasir sebelum transaksi; hasil hanya draf.
