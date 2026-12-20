import os
import unittest
from unittest.mock import patch
from types import SimpleNamespace
import pandas as pd
from pos_api import flatten_pos_transactions, fetch_pos_transactions, PosApiError, PRODUCTION_URL
from forecasting import run_forecasting

PRODUCTS = [{"sku": "MOCHI_NUTELLA", "category": "Mochi"}, {"sku":"DIMSUM_ORIGINAL_4","category":"Dimsum"}]
def order(**kwargs):
    return dict(id="TRX-00001", createdAt="2026-12-19T18:00:00Z", payment={"method":"cash","status":"paid"},
                channel="offline", total=31000, items=[
                    dict(sku="MOCHI_NUTELLA", name="Mochi Nutella", variant="Satuan", qty=2, price=8000, subtotal=16000),
                    dict(sku="DIMSUM_ORIGINAL_4", name="Dimsum Original", variant="Isi 4", qty=1, price=15000, subtotal=15000)
                ]) | kwargs

class TestPos(unittest.TestCase):
    def test_paid_contract_and_wib(self):
        df = flatten_pos_transactions([order()], PRODUCTS)
        self.assertEqual(df.total_price.sum(), 31000)
        self.assertEqual(df.qty.sum(), 3)
        self.assertEqual(df.transaction_id.nunique(), 1)
        self.assertEqual(str(df.date.iloc[0].date()), "2026-12-20")
        self.assertEqual(df.hour.iloc[0], 1)
        self.assertEqual(df.item_name.iloc[1], "Dimsum Original (Isi 4)")
        self.assertEqual(df.category.tolist(), ["mochi", "dimsum"])

    def test_empty_unpaid(self):
        self.assertTrue(flatten_pos_transactions([], PRODUCTS).empty)
        self.assertTrue(flatten_pos_transactions([order(payment={"status":"pending"})], PRODUCTS).empty)

    def test_bad_rows(self):
        for record in [order(total=1), order(payment={}), order(items=[]), order(createdAt="invalid"), order(items=[dict(order()["items"][0],subtotal=3)]), order(items=[dict(order()["items"][0],sku="UNKNOWN")])]:
            with self.subTest(record=record), self.assertRaises(PosApiError):
                flatten_pos_transactions([record], PRODUCTS)
        with self.assertRaises(PosApiError):
            flatten_pos_transactions([order(),order()],PRODUCTS)

    def test_endpoint_and_auth(self):
        calls = []
        def getter(url, **kwargs):
            calls.append((url,kwargs))
            return SimpleNamespace(status_code=200,json=lambda:{"status":"success","data":[order()] if url.endswith("/transactions") else PRODUCTS})
        with patch.dict(os.environ,{"POS_API_BASE_URL":PRODUCTION_URL}):
            df=fetch_pos_transactions("readonly", "test-secret", getter)
        self.assertEqual(df.total_price.sum(),31000)
        self.assertEqual([u for u,k in calls],[PRODUCTION_URL+"/transactions",PRODUCTION_URL+"/products"])
        for _,k in calls:
            self.assertEqual(k["auth"],("readonly","test-secret"))
            self.assertFalse(k["allow_redirects"])
        with patch.dict(os.environ,{"POS_API_BASE_URL":"https://attacker.example/api/v1"}):
            with self.assertRaises(PosApiError):
                fetch_pos_transactions("readonly","test-secret",getter)
        self.assertEqual(len(calls),2)

    def test_http_failure_no_fallback(self):
        for code in (302,401,403,502):
            with self.subTest(code=code), patch.dict(os.environ,{"POS_API_BASE_URL":PRODUCTION_URL}), self.assertRaises(PosApiError):
                fetch_pos_transactions("readonly","test-secret",lambda *a,**k:SimpleNamespace(status_code=code))

    def test_forecast_validation(self):
        df = flatten_pos_transactions([order()],PRODUCTS)
        self.assertIsNotNone(run_forecasting(df)["error"])

    def test_dummy_aggregate_and_forecast(self):
        orders = pd.read_csv("data/orders.csv",parse_dates=["order_datetime"])
        items = pd.read_csv("data/order_items.csv")
        menu = pd.read_csv("data/menu_catalog.csv")
        merged = items.merge(orders[orders.status.str.lower()=="selesai"],on="order_id").merge(menu[["menu_id","name"]],on="menu_id")
        self.assertEqual(len(orders),4324)
        self.assertEqual(merged.order_id.nunique(),4212)
        self.assertEqual(len(merged),7825)
        self.assertEqual(merged.qty.sum(),15433)
        self.assertEqual(merged.line_total.sum(),351577000)
        df = pd.DataFrame({"date":merged.order_datetime.dt.normalize(),"item_name":merged.name,"qty":merged.qty})
        result=run_forecasting(df)
        self.assertIsNone(result["error"])
        self.assertEqual(len(result["future_df"]),7*8)
        self.assertTrue((result["future_df"].prediksi_porsi>=0).all())
        self.assertEqual(result["best_name"],"Linear Regression")
        print("\nForecast metrics:\n",result["tabel_fc"].to_string(index=False))
