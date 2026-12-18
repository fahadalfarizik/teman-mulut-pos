# Integration audit: 32-row price list and FastAPI proxy

This development branch is based on `feature/be-database` (PR #9), **not** `main`.
It is intentionally not deployed or merged yet.

## Price list and source of truth
- Printed Teman Mulut price list has **32 priced rows**.
- Existing POS catalogue: 12 SKUs (preserved).
- Added 20 priced rows in `src/db/products.seed.js`; total **32**.
- AI draft catalogue (`ai-service/data/menu_catalog.json`, PR #8) still contains **35** IDs because three printed rows are split into two flavour choices each.
- Newly grouped POS IDs: `MOCHI_OREO_CHEESE_CREAM`, `DAIFUKU_MOCHI_STRAWBERRY_WHIPCREAM_CHOCOCREAM`, `SOFT_COOKIES_CHEESE_PILIHAN`.
- **Important limitation:** current transaction schema does **not** store the exact choice of grouped flavour. Six flavour-specific AI IDs are therefore withheld from checkout-ready suggestions and returned as `unmatched` for cashier review. A production solution should either add a structured selected-variant field or use 35 individual SKUs with separate stock.
- Backend database alone determines prices, totals and stock. AI never creates a paid transaction automatically.

## Run locally (development only)
Requires Node.js with global `fetch` and `AbortSignal.timeout` (Node.js 18+; Node 22 recommended).

```sh
cd backend
npm install
cp .env.example .env
# configure DATABASE_URL and AI_SERVICE_URL
# apply src/db/schema.sql using your PostgreSQL client
npm run db:seed
npm run dev
node --test test/aiCatalog.test.js
```

`npm run db:seed` upserts prices/names/variants but preserves existing stock on conflict.
Fresh products receive **temporary stock = 100**. This is **not** verified inventory: replace with UMKM-approved stock before real usage.

## API contract

Client -> Express (port 5000):
- `POST /api/v1/ai/predict-intent` body `{"text":"..."}`
- `POST /api/v1/ai/extract-order` body `{"text":"pesan dimsum original isi 6 sebanyak 2 paket"}`
- `POST /api/v1/ai/recommend-bundle` body `{"budget":50000}`
- `POST /api/v1/ai/ask-menu` body `{"question":"ada dimsum?"}`
- `POST /api/v1/ai/route-intent` body `{"text":"..."}`

Express forwards to FastAPI `/api/v1/{endpoint}` at `AI_SERVICE_URL` and returns `{"status":"success","data":...}`.
For `extract-order`, `data.items` contains `sku`, `menu_id`, `name`, `variant`, `qty`, `price`. It always contains `requires_cashier_confirmation: true`, `needs_review: true`, and `unmatched`.

The AI extraction remains a draft; the POS must let the cashier inspect all items, then submit `POST /api/v1/transactions` using `items: [{sku, qty}]` plus payment and channel. That endpoint revalidates prices and stock in PostgreSQL within a transaction.

**Remaining integration gap:** for `route-intent` and `recommend-bundle` the FastAPI payload is currently proxied unchanged; nested `menu_id` references require additional SKU reconciliation before using them as POS cart items. Never automatically checkout these responses.

## Verification still required
1. Confirm interpretation of 32 printed rows vs 35 unique flavour-level SKUs with UMKM and team.
2. Confirm exact selected flavour should be persisted for three combined rows; otherwise switch to 35 SKU design.
3. Test FastAPI with Gemini service locally, then invoke Express proxy with Postman.
4. Test errors 400/422/429/503, unreachable upstream and timeout.
5. Test same 32 SKU mapping in Front-End UI and AI's catalogue/RAG data.
6. Rebuild RAG vector index when its source catalogue changes.
7. Add end-to-end checks and agree API contract before merging into main.

**No deployment or full end-to-end test is claimed by this change.**
