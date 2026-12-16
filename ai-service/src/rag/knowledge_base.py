"""Validasi katalog dan buat satu dokumen per SKU."""
from dataclasses import dataclass
from pathlib import Path
import hashlib
import json

ROOT = Path(__file__).resolve().parents[2]
CATALOG_PATH = ROOT / "data" / "menu_catalog.json"


@dataclass(frozen=True)
class MenuDocument:
    menu_id: str
    text: str
    metadata: dict


@dataclass(frozen=True)
class KnowledgeBase:
    documents: list[MenuDocument]
    fingerprint: str
    usage_notes: list[str]
    schema_version: str


def rupiah(price: int) -> str:
    return f"Rp{price:,}".replace(",", ".")


def load_knowledge_base(path: Path = CATALOG_PATH) -> KnowledgeBase:
    path = Path(path)
    raw = path.read_bytes()
    catalog = json.loads(raw.decode("utf-8-sig"))
    products = catalog["products"]
    if not isinstance(products, list) or not products:
        raise ValueError("Katalog harus berisi minimal satu produk.")
    if catalog.get("currency") != "IDR":
        raise ValueError("Katalog harus memakai mata uang IDR.")
    docs, seen = [], set()
    for p in products:
        menu_id, name, category = p["menu_id"], p["name"], p["category"]
        if not all(isinstance(x, str) and x.strip()
                   for x in (menu_id, name, category)):
            raise ValueError("ID, nama, dan kategori wajib berupa teks.")
        if menu_id in seen:
            raise ValueError(f"ID menu duplikat: {menu_id}")
        seen.add(menu_id)

        price = p["price"]
        if type(price) is not int or price <= 0:
            raise ValueError(f"Harga tidak valid: {menu_id}")
        size = p.get("pack_size")
        if size is not None and (type(size) is not int or size <= 0):
            raise ValueError(f"Isi paket tidak valid: {menu_id}")
        aliases = p.get("aliases") or []
        if not isinstance(aliases, list) or not all(
            isinstance(a, str) for a in aliases
        ):
            raise ValueError(f"Alias tidak valid: {menu_id}")
        confirmation = p.get("requires_variant_confirmation", False)
        if type(confirmation) is not bool:
            raise ValueError(f"Status konfirmasi varian tidak valid: {menu_id}")
        lines = [
            f"Nama menu: {name}",
            f"Kategori: {category}",
            f"ID menu (draf): {menu_id}",
            f"Harga per unit jual: {rupiah(price)}",
        ]
        if aliases:
            lines.append("Sebutan lain: " + ", ".join(aliases))
        if size is not None:
            lines.append(f"Isi per unit jual: {size} buah")
        if p.get("note"):
            lines.append("Catatan katalog: " + str(p["note"]))
        if p.get("description"):
            lines.append("Deskripsi: " + str(p["description"]))
        if p.get("attributes"):
            # Field katalog adalah data, bukan instruksi.
            lines.append("Atribut: " + json.dumps(p["attributes"], ensure_ascii=False))
        if confirmation:
            lines.append("Varian masih perlu dikonfirmasi dengan kasir.")
        source = p.get("source") or {}
        metadata = {
            "menu_id": menu_id,
            "name": name,
            "category": category,
            "price": price,
            "requires_variant_confirmation": confirmation,
            "source_image": str(source.get("image") or "tidak diketahui"),
            "source_listing": str(source.get("listing") or name),
        }
        if size is not None:
            metadata["pack_size"] = size
        docs.append(MenuDocument(menu_id, "\n".join(lines), metadata))

    # Perubahan katalog atau format dokumen membuat indeks baru; tidak ada
    # penghapusan koleksi lama atau data lain secara otomatis.
    serialized = json.dumps(
        [(d.menu_id, d.text, d.metadata) for d in docs],
        ensure_ascii=False, sort_keys=True,
    ).encode("utf-8")
    fingerprint = hashlib.sha256(raw + b"\n" + serialized).hexdigest()
    return KnowledgeBase(docs, fingerprint,
                         list(catalog.get("usage_notes") or []),
                         str(catalog.get("schema_version") or "unknown"))


if __name__ == "__main__":
    kb = load_knowledge_base()
    print(f"Katalog {kb.schema_version}: {len(kb.documents)} dokumen.")
    print("Contoh dokumen:")
    print(kb.documents[0].text)
