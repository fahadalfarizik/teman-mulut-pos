"""Teman Mulut POS demo: Telegram long polling -> existing AI API."""
import argparse
from collections import OrderedDict
from dataclasses import dataclass
import os
from pathlib import Path
import re
import time
import httpx
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
TTL = 1800
MAX_CACHE = 1000


def parse_budget(text):
    value = text.strip().lower()
    match = re.fullmatch(r"(\d{1,4})\s*(?:ribu|rb)", value)
    if match:
        result = int(match[1]) * 1000
    elif re.fullmatch(r"\d{1,9}", value):
        result = int(value)
    elif re.fullmatch(r"\d{1,3}(?:\.\d{3}){1,2}", value):
        result = int(value.replace(".", ""))
    else:
        return None
    return result if 0 < result <= 999_999_999 else None


def render_reply(status_code, response):
    if status_code != 200:
        code = response.get("error", {}).get("code") if isinstance(response, dict) else None
        if code == "OUT_OF_SCOPE" or code == "PROMPT_INJECTION":
            return "Maaf kak, saya hanya bisa membantu seputar menu, pesanan, dan layanan Teman Mulut."
        if status_code == 422:
            return "Maaf kak, saya belum memahami permintaan tersebut. Coba jelaskan dengan lebih spesifik."
        if status_code == 400:
            return "Mohon kirim pesan yang valid (maksimal 500 karakter)."
        if status_code == 429:
            return "Layanan sedang mencapai batas penggunaan. Silakan coba kembali nanti, ya kak."
        return "Maaf kak, layanan AI sedang tidak tersedia. Silakan coba lagi nanti atau hubungi kasir."

    data = response.get("data") or {}
    action = response.get("action")
    if response.get("status") == "needs_clarification":
        return str(data.get("message") or "Mohon lengkapi informasi kak.") + (
            "\nContoh: 50000 atau 50 ribu." if action == "recommend_bundle" else "")
    if action == "ask_menu":
        return str(data.get("answer") or "Maaf kak, informasi belum tersedia. Silakan konfirmasi ke kasir.")
    if action == "extract_order":
        lines = ["Draf pesanan kak (belum tercatat sebagai transaksi):"]
        for item in data.get("items", []):
            if item.get("matched"):
                lines.append(f"- {item.get('qty', '?')} x {item.get('name') or item.get('menu_id')}")
        if data.get("unmatched"):
            lines.append("Belum teridentifikasi: " + ", ".join(map(str, data["unmatched"])))
        if data.get("note"):
            lines.append("Catatan: " + str(data["note"]))
        lines.append("Ini masih draf, belum tercatat sebagai transaksi. Mohon konfirmasi ke kasir.")
        return "\n".join(lines)
    if action == "recommend_bundle":
        bundles = data.get("bundles", [])
        if not bundles:
            return "Maaf kak, belum ada paket sesuai permintaan. Silakan ubah anggaran atau preferensi."
        lines = ["Rekomendasi paket Teman Mulut (konfirmasi stok dan harga ke kasir):"]
        for i, bundle in enumerate(bundles, 1):
            price = bundle.get("total_price", 0)
            rupiah = f"{price:,.0f}".replace(",", ".") if isinstance(price, (int, float)) else str(price)
            lines.append(f"{i}. {bundle.get('title', 'Paket')} — Rp{rupiah}")
            for item in bundle.get("items", []):
                lines.append(f"   - {item.get('qty', '?')} x {item.get('name') or item.get('menu_id')}")
            if bundle.get("reason"):
                lines.append(str(bundle["reason"]))
        lines.append("Silakan konfirmasi pilihan dan ketersediaan dengan kasir.")
        return "\n".join(lines)
    return str(data.get("message") or "Silakan konfirmasi dengan kasir Teman Mulut, ya kak.")


@dataclass(frozen=True)
class Settings:
    token: str
    allowed_chat_ids: frozenset[int]
    ai_url: str

    @classmethod
    def from_env(cls, discovery=False):
        load_dotenv(ROOT / ".env")
        token = os.getenv("TELEGRAM_BOT_TOKEN", "").strip()
        if not re.fullmatch(r"[0-9]+:[A-Za-z0-9_-]+", token):
            raise ValueError("Isi TELEGRAM_BOT_TOKEN dengan token BotFather.")
        raw = os.getenv("TELEGRAM_ALLOWED_CHAT_IDS", "").strip()
        if not discovery and (not raw or not re.fullmatch(r"[0-9]+(?:\s*,\s*[0-9]+)*", raw)):
            raise ValueError("Isi TELEGRAM_ALLOWED_CHAT_IDS dengan ID chat pribadi; gunakan --discover-chat-id.")
        allowed = frozenset(int(x.strip()) for x in raw.split(",") if x.strip()) if not discovery else frozenset()
        if any(i <= 0 for i in allowed):
            raise ValueError("Gunakan ID chat pribadi positif, bukan ID grup.")
        return cls(token, allowed, os.getenv("AI_SERVICE_URL", "http://127.0.0.1:8000").rstrip("/"))


class TelegramError(Exception):
    def __init__(self, code, retry_after=0):
        self.code = code
        self.retry_after = retry_after
        super().__init__(f"Telegram API: HTTP/kode {code}")


class TelegramAPI:
    def __init__(self, client, token):
        self.client = client
        self.base = f"https://api.telegram.org/bot{token}/"

    def call(self, method, payload=None):
        # Do not log URLs or raw responses; the token is part of the Telegram API URL.
        try:
            response = self.client.post(self.base + method, json=payload or {})
            body = response.json()
        except (httpx.HTTPError, ValueError):
            raise TelegramError("network_or_invalid_response") from None
        if not isinstance(body, dict):
            raise TelegramError("invalid_response")
        if response.is_error or not body.get("ok"):
            code = body.get("error_code")
            code = code if isinstance(code, int) else response.status_code
            retry = (body.get("parameters") or {}).get("retry_after", 0)
            raise TelegramError(code, retry if isinstance(retry, int) and retry > 0 else 0)
        return body.get("result")

    def get_updates(self, offset=None):
        params = {"timeout": 25, "limit": 20, "allowed_updates": ["message"]}
        if offset is not None:
            params["offset"] = offset
        result = self.call("getUpdates", params)
        if not isinstance(result, list):
            raise TelegramError("invalid_updates")
        return result

    def send(self, chat_id, text):
        # Plain text: no Markdown or HTML interpretation.
        return self.call("sendMessage", {"chat_id": chat_id, "text": text[:1800]})


def private_message(update):
    """Handle only real private chats; never process group/channel/edited messages."""
    if not isinstance(update, dict):
        return None
    message = update.get("message")
    if not isinstance(message, dict):
        return None
    chat, sender = message.get("chat") or {}, message.get("from") or {}
    cid = chat.get("id")
    if (chat.get("type") != "private" or not isinstance(cid, int)
            or cid <= 0 or sender.get("is_bot") or sender.get("id") != cid):
        return None
    return cid, message.get("text")


class Bot:
    def __init__(self, allowed_chat_ids, route, send):
        self.allowed = allowed_chat_ids
        self.route = route
        self.send = send
        self.pending = OrderedDict()

    def reply(self, cid, message):
        if not isinstance(message, str):
            return "Mohon kirim pertanyaan dalam bentuk teks, ya kak."
        text = message.strip()
        if not text or len(text) > 500:
            return "Mohon kirim pesan teks 1–500 karakter."
        command = text.lower().split()[0]
        if command in ("/start", "/help"):
            self.pending.pop(cid, None)
            return ("Halo kak! Saya asisten Teman Mulut. Saya bisa membantu informasi menu, "
                    "draf pesanan, rekomendasi paket, dan keluhan.\n"
                    "Contoh: Berapa harga Dimsum Original isi 4?\n"
                    "Ketik /cancel untuk membatalkan klarifikasi paket.")
        if command == "/whoami":
            return "ID chat kamu: " + str(cid)
        now = time.monotonic()
        prev = self.pending.pop(cid, None)
        if command in ("/cancel", "batal"):
            return "Baik kak, permintaan paket dibatalkan."
        payload = {"text": text}
        budget = parse_budget(text)
        if prev and now - prev[1] < TTL and budget is not None:
            payload = {"text": prev[0], "budget": budget}
        try:
            status, response = self.route(payload)
            if (status == 200 and response.get("action") == "recommend_bundle"
                    and response.get("status") == "needs_clarification"
                    and "budget" in (response.get("data") or {}).get("required_fields", [])):
                self.pending[cid] = (payload["text"], now)
                while len(self.pending) > MAX_CACHE:
                    self.pending.popitem(last=False)
            return render_reply(status, response)
        except Exception:
            # Never leak API errors or secrets into chat.
            return "Maaf kak, layanan AI sedang tidak tersedia. Silakan coba lagi nanti."

    def handle(self, update):
        msg = private_message(update)
        if msg is None or msg[0] not in self.allowed:
            return
        cid, text = msg
        self.send(cid, self.reply(cid, text))


def run(cfg, discovery=False):
    # Direct HTTP connections; do not inherit proxy configuration.
    with httpx.Client(timeout=httpx.Timeout(45, connect=5), trust_env=False) as client:
        api = TelegramAPI(client, cfg.token)
        api.call("getMe")
        info = api.call("getWebhookInfo")
        if not isinstance(info, dict) or info.get("url"):
            raise ValueError("Bot memakai webhook. Gunakan bot baru atau nonaktifkan webhook dahulu dengan persetujuan tim.")
        def route(payload):
            username = os.getenv("AI_SERVICE_USERNAME", "")
            password = os.getenv("AI_SERVICE_PASSWORD", "")

            if bool(username) != bool(password):
                raise ValueError("Kredensial AI Service tidak lengkap.")

            if username and not cfg.ai_url.startswith("https://"):
                raise ValueError("Basic Auth membutuhkan URL HTTPS.")

            auth = (
                httpx.BasicAuth(username, password)
                if username and password
                else None
            )

            response = client.post(
                cfg.ai_url + "/api/v1/route-intent",
                json=payload,
                auth=auth,
                headers={
                    "ngrok-skip-browser-warning": "true"
                },
                timeout=httpx.Timeout(120.0, connect=10.0)
            )

            print(f"AI route-intent: HTTP {response.status_code}")

            return response.status_code, response.json()

        bot = Bot(cfg.allowed_chat_ids, route, api.send)
        offset = None
        delay = 2
        if discovery:
            print("Kirim /whoami ke bot baru milikmu melalui chat pribadi. Tekan Ctrl+C jika bukan bot milikmu.")
        else:
            print("Telegram bot aktif. Kirim /start dari chat yang diizinkan. Ctrl+C untuk berhenti.")
        while True:
            try:
                updates = api.get_updates(offset)
                delay = 2
            except TelegramError as exc:
                if exc.code in (401, 403, 404, 409):
                    raise
                wait = max(delay, exc.retry_after)
                print(f"Polling gagal ({exc.code}); menunggu {wait} detik.")
                time.sleep(wait)
                delay = min(delay * 2, 60)
                continue
            for update in updates:
                uid = update.get("update_id") if isinstance(update, dict) else None
                if not isinstance(uid, int):
                    continue
                if offset is not None and uid < offset:
                    continue
                if discovery:
                    msg = private_message(update)
                    if msg is not None and msg[1] == "/whoami":
                        print("TELEGRAM_ALLOWED_CHAT_IDS=" + str(msg[0]))
                        print("Salin ID ini ke .env jika berasal dari chat milikmu.")
                        # Acknowledge the discovery update; do not discard later updates.
                        api.call("getUpdates", {"offset": uid + 1, "timeout": 0, "limit": 1,
                                               "allowed_updates": ["message"]})
                        return
                else:
                    try:
                        bot.handle(update)
                    except TelegramError as exc:
                        # Do not retry sendMessage automatically (uncertain delivery can duplicate).
                        print(f"Pengiriman balasan gagal ({exc.code}).")
                        if exc.retry_after:
                            time.sleep(exc.retry_after)
                offset = uid + 1


def main():
    parser = argparse.ArgumentParser(description="Teman Mulut Telegram bot")
    parser.add_argument("--discover-chat-id", action="store_true",
                        help="Gunakan sekali pada bot baru untuk mencari ID chat pribadi.")
    args = parser.parse_args()
    try:
        run(Settings.from_env(args.discover_chat_id), args.discover_chat_id)
    except KeyboardInterrupt:
        print("\nBot dihentikan.")
    except (ValueError, TelegramError) as exc:
        print(str(exc))
        raise SystemExit(1) from None
    except Exception:
        print("Bot gagal berjalan. Periksa konfigurasi dan koneksi; jangan tampilkan token.")
        raise SystemExit(1) from None


if __name__ == "__main__":
    main()
