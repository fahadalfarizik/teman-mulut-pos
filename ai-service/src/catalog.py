"""Katalog menu Teman Mulut: validasi, pencarian, dan perhitungan harga.

Tidak bergantung pada LLM atau FastAPI. Stok/availability null berarti tidak
diketahui, bukan tersedia. Panggil search() dengan nama produk yang sudah
diekstrak, bukan seluruh pesan pelanggan.
"""
from __future__ import annotations

import json
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable, Mapping

DEFAULT_CATALOG_PATH = Path(__file__).resolve().parents[1] / "data" / "menu_catalog.json"


class CatalogError(ValueError):
    """Data katalog atau permintaan harga tidak valid."""


def normalize(value: str) -> str:
    return " ".join(re.findall(r"[^\W_]+", value.casefold(), flags=re.UNICODE))


def _positive_int(value: object) -> bool:
    return type(value) is int and value > 0


@dataclass(frozen=True)
class MenuProduct:
    menu_id: str
    name: str
    category: str
    price: int
    aliases: tuple[str, ...]
    pack_size: int | None
    stock: int | None
    available: bool | None
    requires_variant_confirmation: bool
    description: str | None
    attributes: tuple[str, ...]
    note: str | None

    @classmethod
    def from_dict(cls, data: object) -> MenuProduct:
        if not isinstance(data, dict):
            raise CatalogError("Produk harus berupa object JSON.")
        for field in ("menu_id", "name", "category"):
            if not isinstance(data.get(field), str) or not normalize(data[field]):
                raise CatalogError(f"Field {field} wajib berupa teks yang tidak kosong.")
        menu_id = data["menu_id"]
        if not re.fullmatch(r"[A-Z0-9]+(?:_[A-Z0-9]+)*", menu_id):
            raise CatalogError(f"Format menu_id tidak valid: {menu_id}")
        price = data.get("price")
        if not _positive_int(price):
            raise CatalogError(f"Harga {menu_id} harus integer rupiah positif.")
        pack_size = data.get("pack_size")
        if pack_size is not None and not _positive_int(pack_size):
            raise CatalogError(f"pack_size {menu_id} harus integer positif atau null.")
        stock = data.get("stock")
        if stock is not None and (type(stock) is not int or stock < 0):
            raise CatalogError(f"stock {menu_id} harus integer nonnegatif atau null.")
        available = data.get("available")
        if available is not None and type(available) is not bool:
            raise CatalogError(f"available {menu_id} harus boolean atau null.")
        confirm = data.get("requires_variant_confirmation", False)
        if type(confirm) is not bool:
            raise CatalogError(f"requires_variant_confirmation {menu_id} harus boolean.")
        for field in ("aliases", "attributes"):
            values = data.get(field, [])
            if not isinstance(values, list) or not all(
                isinstance(value, str) and normalize(value) for value in values
            ):
                raise CatalogError(f"{field} {menu_id} harus list teks nonkosong.")
        for field in ("description", "note"):
            if data.get(field) is not None and not isinstance(data[field], str):
                raise CatalogError(f"{field} {menu_id} harus teks atau null.")
        return cls(
            menu_id=menu_id,
            name=data["name"],
            category=data["category"],
            price=price,
            aliases=tuple(data.get("aliases", [])),
            pack_size=pack_size,
            stock=stock,
            available=available,
            requires_variant_confirmation=confirm,
            description=data.get("description"),
            attributes=tuple(data.get("attributes", [])),
            note=data.get("note"),
        )


class MenuCatalog:
    def __init__(self, products: Iterable[MenuProduct]):
        self.products = tuple(products)
        if not self.products:
            raise CatalogError("Katalog tidak boleh kosong.")
        self._by_id = {item.menu_id: item for item in self.products}
        if len(self._by_id) != len(self.products):
            raise CatalogError("Terdapat menu_id duplikat.")

    @classmethod
    def load(cls, path: str | Path = DEFAULT_CATALOG_PATH) -> MenuCatalog:
        path = Path(path)
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, UnicodeError, json.JSONDecodeError) as exc:
            raise CatalogError(f"Gagal membaca katalog: {path.name}") from exc
        if not isinstance(data, dict) or data.get("currency") != "IDR":
            raise CatalogError("Katalog harus berupa object dengan currency IDR.")
        products = data.get("products")
        if not isinstance(products, list):
            raise CatalogError("Field products harus berupa list.")
        return cls(MenuProduct.from_dict(item) for item in products)

    def get(self, menu_id: str) -> MenuProduct | None:
        if not isinstance(menu_id, str):
            return None
        return self._by_id.get(menu_id.strip().upper())

    def search(self, query: str) -> list[MenuProduct]:
        """Kandidat nama/alias (exact dahulu, lalu semua token pada satu label).

        Tidak memilih otomatis kandidat jika ambigu. Bukan fuzzy search dan
        tidak menginterpretasikan pesan pelanggan atau jumlah pesanan.
        """
        if not isinstance(query, str):
            return []
        query_normalized = normalize(query)
        if not query_normalized:
            return []
        direct = self.get(query)
        if direct is not None:
            return [direct]
        labels = [(item, tuple(normalize(x) for x in (item.name, *item.aliases)))
                  for item in self.products]
        exact = [item for item, forms in labels if query_normalized in forms]
        if exact:
            return exact
        tokens = set(query_normalized.split())
        return [item for item, forms in labels
                if any(tokens <= set(form.split()) for form in forms)]

    def calculate_total(self, quantities: Mapping[str, int]) -> int:
        """Total nominal (IDR) untuk unit jual, bukan validasi stok/transaksi."""
        if not isinstance(quantities, Mapping) or not quantities:
            raise CatalogError("Pesanan harus berisi minimal satu item.")
        total = 0
        seen: set[str] = set()
        for menu_id, qty in quantities.items():
            product = self.get(menu_id)
            if product is None:
                raise CatalogError(f"menu_id tidak ditemukan: {menu_id}")
            if product.menu_id in seen:
                raise CatalogError(f"menu_id berulang: {product.menu_id}")
            seen.add(product.menu_id)
            if not _positive_int(qty):
                raise CatalogError(f"Qty harus integer positif: {product.menu_id}")
            total += product.price * qty
        return total


if __name__ == "__main__":
    catalog = MenuCatalog.load()
    print(f"Katalog valid: {len(catalog.products)} produk, "
          f"{len({p.category for p in catalog.products})} kategori.")
    for query in ("mochi mix", "dimsum mentai", "tiramisu", "pizza"):
        print(f"{query}: {[p.menu_id for p in catalog.search(query)]}")
    total = catalog.calculate_total({"MOCHI_MIX_3": 1, "TIRAMISU_CLASSIC": 2})
    print(f"Contoh total: Rp{total:,}".replace(",", "."))
