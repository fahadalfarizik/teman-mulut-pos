"""Fungsi bersama untuk model intent (dipakai saat pelatihan dan saat serving API)."""
from functools import lru_cache
from src.preprocessing.text import load_dictionary, normalize_text


@lru_cache(maxsize=1)
def _dictionary():
    return load_dictionary()


def normalize_batch(texts):
    """Dipakai sebagai langkah pertama pipeline, sehingga model tersimpan sudah
    memuat preprocessing dan API cukup memanggil model.predict([teks])."""
    d = _dictionary()
    return [normalize_text(t, d) for t in texts]
