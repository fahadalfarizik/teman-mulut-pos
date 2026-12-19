"""Preprocessing teks pesan pelanggan untuk model intent.

Urutan: huruf kecil -> nominal uang -> kata berulang (dtg2) -> bersihkan tanda baca
-> normalisasi kamus. Kamus hanya disusun dari data latih/validasi, bukan test.
"""
import re
from pathlib import Path
import pandas as pd

_DEFAULT_DICT = Path(__file__).resolve().parents[2] / "data" / "normalization.csv"


def load_dictionary(path=_DEFAULT_DICT):
    df = pd.read_csv(path)
    return dict(zip(df["variant"].str.lower(), df["normal"].str.lower()))


_MONEY_K = re.compile(r"\b(?:rp\.?\s*)?(\d+(?:[.,]\d+)?)\s*(rb|ribu|k)\b")
_MONEY_DOT = re.compile(r"\b(?:rp\.?\s*)?(\d{1,3}(?:\.\d{3})+)\b")
_REPEAT = re.compile(r"\b([a-z]{2,})2\b")


def _money(m):
    num = float(m.group(1).replace(",", "."))
    return f" {int(round(num * 1000))} "


def _dot_money(m):
    return " " + m.group(1).replace(".", "") + " "


def normalize_text(text, dictionary=None):
    if dictionary is None:
        dictionary = load_dictionary()
    t = str(text).lower()
    t = _MONEY_K.sub(_money, t)
    t = _MONEY_DOT.sub(_dot_money, t)
    t = _REPEAT.sub(r"\1 \1", t)
    t = re.sub(r"[^a-z0-9\s]", " ", t)
    tokens = [dictionary.get(w, w) for w in t.split()]
    return " ".join(tokens)
