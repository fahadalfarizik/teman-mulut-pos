import test from 'node:test'
import assert from 'node:assert/strict'
import { createReviewRows, normalizeBundles, resolveAiResponse, reviewOrder } from '../src/utils/aiIntegration.js'

const catalog = [
  { id: 'MOCHI_MIX_3', name: 'Mochi Mix', price: 20000, stock: 10 },
  { id: 'DIMSUM_MENTAI_6', name: 'Dimsum Mentai', price: 30000, stock: 5 },
]

test('extract maps both normalized and native AI SKUs and uses POS prices', () => {
  const rows = createReviewRows({items: [
    {sku:'MOCHI_MIX_3',qty:2,price:1},
    {menu_id:'DIMSUM_MENTAI_6',qty:1,matched:true},
  ], unmatched:[]}, catalog)
  const review = reviewOrder(rows, catalog)
  assert.equal(review.valid, true)
  assert.equal(review.total, 70000)
  assert.deepEqual(review.items,[{productId:'MOCHI_MIX_3',qty:2},{productId:'DIMSUM_MENTAI_6',qty:1}])
})
test('unknown and unmatched items require explicit review', () => {
  const rows = createReviewRows({items:[{sku:'PENDING_SKU',qty:1},{sku:'MOCHI_MIX_3',qty:1}],unmatched:['varian belum jelas']},catalog)
  assert.equal(reviewOrder(rows,catalog).valid,false)
  rows[0].ignored = rows[2].ignored = true
  assert.equal(reviewOrder(rows,catalog).valid,true)
})
test('duplicate quantities cannot bypass stock limits', () => {
  const rows = createReviewRows({items:[{sku:'DIMSUM_MENTAI_6',qty:3},{sku:'DIMSUM_MENTAI_6',qty:3}]},catalog)
  assert.equal(reviewOrder(rows,catalog).valid,false)
})
test('bundles use current price and reject excess budget', () => {
  const data = {bundles:[{title:'Paket',items:[{menu_id:'MOCHI_MIX_3',qty:2}],total_price:1}]}
  const [bundle] = normalizeBundles(data,catalog,30000)
  assert.equal(bundle.total,40000)
  assert.equal(bundle.valid,false)
  assert.equal(normalizeBundles(data,catalog,40000)[0].valid,true)
})
test('routed intents support all features and human handoff/clarification', () => {
  for (const [action,kind] of Object.entries({extract_order:'extract',ask_menu:'ask',recommend_bundle:'recommend'})) {
    assert.equal(resolveAiResponse('auto',{status:'completed',action,data:{}}).kind,kind)
  }
  for (const status of ['needs_clarification','requires_human']) {
    assert.equal(resolveAiResponse('auto',{status,data:{message:'periksa'}}).kind,'message')
  }
  assert.throws(()=>resolveAiResponse('auto',{status:'completed',action:'unknown',data:{}}))
})
test('malformed order response is rejected', () => assert.throws(()=>createReviewRows({items:null},catalog)))
