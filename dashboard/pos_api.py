"""Read-only adapter for the Teman Mulut Express API."""
import os
import pandas as pd

PRODUCTION_URL = "https://teman-mulut-api.vercel.app/api/v1"
LOCAL_URL = "http://127.0.0.1:5050/api/v1"
REQUIRED_COLS = ["transaction_id", "date", "item_name", "category", "qty", "total_price", "payment_method"]
COLUMNS = REQUIRED_COLS + ["sku", "hour", "channel"]


class PosApiError(ValueError):
    pass


def pos_base_url():
    base = os.getenv("POS_API_BASE_URL", PRODUCTION_URL).rstrip("/")
    if base not in {PRODUCTION_URL, LOCAL_URL}:
        raise PosApiError("Endpoint POS tidak diizinkan.")
    return base


def positive_int(value):
    if type(value) is not int or value <= 0:
        raise PosApiError("Nilai transaksi API tidak valid.")
    return value


def flatten_pos_transactions(records, products):
    if not isinstance(records, list) or not isinstance(products, list):
        raise PosApiError("Format data POS tidak valid.")
    catalog = {}
    for p in products:
        if not isinstance(p, dict) or not all(isinstance(p.get(k), str) and p[k] for k in ("sku", "category")) or p["sku"] in catalog:
            raise PosApiError("Katalog POS tidak valid.")
        catalog[p["sku"]] = p["category"].lower()
    rows, seen = [], set()
    for t in records:
        if not isinstance(t, dict):
            raise PosApiError("Format transaksi tidak valid.")
        payment = t.get("payment")
        if not isinstance(payment, dict) or not isinstance(payment.get("status"), str):
            raise PosApiError("Status pembayaran tidak valid.")
        if payment["status"] != "paid":
            continue
        tid = t.get("id")
        if not isinstance(tid, str) or not tid or tid in seen:
            raise PosApiError("ID transaksi tidak valid atau duplikat.")
        seen.add(tid)
        try:
            date = pd.Timestamp(t["createdAt"])
            if pd.isna(date) or date.tzinfo is None:
                raise ValueError()
            date = date.tz_convert("Asia/Jakarta").tz_localize(None)
        except (ValueError, TypeError, KeyError, OverflowError):
            raise PosApiError("Tanggal transaksi API tidak valid.") from None
        items = t.get("items")
        if not isinstance(items, list) or not items or payment.get("method") not in {"cash", "qris"}:
            raise PosApiError("Item atau metode pembayaran tidak valid.")
        total, skus = 0, set()
        for i in items:
            if not isinstance(i, dict):
                raise PosApiError("Item transaksi tidak valid.")
            sku = i.get("sku")
            if not isinstance(sku, str) or sku not in catalog or sku in skus:
                raise PosApiError("SKU transaksi tidak dikenal atau duplikat.")
            skus.add(sku)
            qty, price, subtotal = (positive_int(i.get(k)) for k in ("qty", "price", "subtotal"))
            if qty * price != subtotal:
                raise PosApiError("Subtotal transaksi tidak konsisten.")
            total += subtotal
            if not all(isinstance(i.get(k), str) and i[k] for k in ("name", "variant")):
                raise PosApiError("Nama atau varian produk tidak valid.")
            rows.append(dict(transaction_id=tid, date=date.normalize(), hour=date.hour,
                             sku=sku, item_name=f"{i['name']} ({i['variant']})", category=catalog[sku],
                             qty=qty, total_price=subtotal, payment_method=payment["method"],
                             channel=t.get("channel") or "tidak_diketahui"))
        if total != positive_int(t.get("total")):
            raise PosApiError("Total transaksi tidak konsisten.")
    return pd.DataFrame(rows, columns=COLUMNS)


def fetch_pos_transactions(username, password, getter=None):
    base = pos_base_url()
    if not username or not password or ":" in username:
        raise PosApiError("Masukkan kredensial analitik.")
    if getter is None:
        import requests
        getter = requests.get

    def fetch(endpoint):
        try:
            response = getter(base + endpoint, auth=(username, password), timeout=15, allow_redirects=False)
            if response.status_code != 200:
                raise PosApiError(f"API POS mengembalikan HTTP {response.status_code}.")
            payload = response.json()
        except PosApiError:
            raise
        except Exception:
            raise PosApiError("Tidak dapat membaca API POS.") from None
        if not isinstance(payload, dict) or payload.get("status") != "success" or not isinstance(payload.get("data"), list):
            raise PosApiError("Respons API POS tidak valid.")
        return payload["data"]

    return flatten_pos_transactions(fetch("/transactions"), fetch("/products"))
