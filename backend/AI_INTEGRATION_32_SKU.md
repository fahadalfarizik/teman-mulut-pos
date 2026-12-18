# AI integration: 35 SKU

The AI branch feat/ai-intent-model is the catalogue reference. All 35 menu_id values map directly to backend sku. The original 12 IDs are preserved. Six flavour-specific IDs remain separate. AI may still require UMKM confirmation for these flavours; its guardrail is unchanged.

Run `cd backend && node --test test/aiCatalog.test.js` and seed the development database with `npm run db:seed`. Existing stock is preserved; new stock defaults to temporary 100. If the previous 32-row seed was run, reconcile its three obsolete grouped IDs manually before use; do not delete transaction history.

Configure AI_SERVICE_URL and AI_TIMEOUT_MS. POST /api/v1/ai/{predict-intent,extract-order,recommend-bundle,ask-menu,route-intent}. Extract-order maps IDs directly; other responses are forwarded unchanged. Cashier confirmation and database price/stock validation remain mandatory. Frontend and live end-to-end testing remain pending.
