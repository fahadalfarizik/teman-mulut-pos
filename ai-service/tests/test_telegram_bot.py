import unittest
import httpx

from app.telegram_bot import Bot, TelegramAPI, TelegramError, private_message, parse_budget

CID = 12345


def event(text="Berapa harga dimsum?", uid=1, cid=CID, chat_type="private"):
    return {"update_id": uid, "message": {
        "chat": {"id": cid, "type": chat_type}, "from": {"id": cid, "is_bot": False},
        "text": text,
    }}


class TestBot(unittest.TestCase):
    def setUp(self):
        self.calls, self.replies = [], []

        def route(payload):
            self.calls.append(payload)
            if "paket" in payload["text"]:
                if "budget" not in payload:
                    return 200, {"status": "needs_clarification", "action": "recommend_bundle",
                                 "data": {"message": "Berapa anggarannya?", "required_fields": ["budget"]}}
                return 200, {"status": "completed", "action": "recommend_bundle", "data": {
                    "bundles": [{"title": "Paket uji", "total_price": 40000, "items": [{"menu_id": "D", "qty": 2}]}]}}
            if "presiden" in payload["text"]:
                return 422, {"error": {"code": "OUT_OF_SCOPE"}}
            return 200, {"action": "ask_menu", "data": {"answer": "Jawaban katalog uji."}}

        self.bot = Bot({CID}, route, lambda chat, text: self.replies.append((chat, text)))

    def test_menu(self):
        self.bot.handle(event())
        self.assertEqual(self.calls, [{"text": "Berapa harga dimsum?"}])
        self.assertEqual(self.replies, [(CID, "Jawaban katalog uji.")])

    def test_private_allowlist(self):
        self.bot.handle(event(cid=999))
        self.bot.handle(event(chat_type="group"))
        self.bot.handle({"edited_message": event()["message"]})
        self.assertFalse(self.calls)
        self.assertFalse(self.replies)
        self.assertIsNone(private_message({"message": {"chat": {"id": CID, "type": "private"}, "from": {"id": 999}}}))

    def test_start(self):
        self.bot.handle(event("/start"))
        self.assertFalse(self.calls)
        self.assertIn("Teman Mulut", self.replies[0][1])

    def test_budget_followup(self):
        self.bot.handle(event("Rekomendasi paket"))
        self.assertIn("anggarannya", self.replies[-1][1])
        self.bot.handle(event("50 ribu", uid=2))
        self.assertEqual(self.calls[-1], {"text": "Rekomendasi paket", "budget": 50000})
        self.assertIn("Rp40.000", self.replies[-1][1])

    def test_cancel(self):
        self.bot.handle(event("Rekomendasi paket"))
        self.bot.handle(event("/cancel", uid=2))
        self.assertNotIn(CID, self.bot.pending)
        self.assertIn("dibatalkan", self.replies[-1][1])

    def test_guardrail(self):
        self.bot.handle(event("Siapa presiden Indonesia?"))
        self.assertIn("hanya bisa membantu", self.replies[-1][1])

    def test_text_only_and_length(self):
        self.bot.handle(event(None))
        self.bot.handle(event("x"*501, uid=2))
        self.assertFalse(self.calls)
        self.assertIn("500", self.replies[-1][1])

    def test_failures(self):
        for status in (429, 503):
            self.bot.route = lambda p: (status, {})
            self.bot.handle(event())
            self.assertIn("batas penggunaan" if status == 429 else "tidak tersedia", self.replies[-1][1])

        def fail(payload):
            raise httpx.ConnectError("synthetic")
        self.bot.route = fail
        self.bot.handle(event())
        self.assertIn("tidak tersedia", self.replies[-1][1])

    def test_order_and_handoff(self):
        self.bot.route = lambda p: (200, {"action": "extract_order", "data": {
            "items": [{"matched": True, "qty": 2, "name": "Dimsum"}]}})
        self.bot.handle(event("Pesan dimsum"))
        self.assertIn("2 x Dimsum", self.replies[-1][1])
        self.assertIn("belum tercatat", self.replies[-1][1])
        self.bot.route = lambda p: (200, {"status": "requires_human", "action": "handoff_to_cashier",
                                         "data": {"message": "Hubungi kasir."}})
        self.bot.handle(event("Pesanan salah"))
        self.assertEqual(self.replies[-1][1], "Hubungi kasir.")

    def test_budget_parser(self):
        for text in ("50000", "50.000", "50rb", "50 ribu"):
            self.assertEqual(parse_budget(text), 50000)
        self.assertIsNone(parse_budget("0"))


class TestTelegramAPI(unittest.TestCase):
    def test_poll_and_send(self):
        import json
        sent = []
        def fake(req):
            sent.append((req.url.path, json.loads(req.content)))
            return httpx.Response(200, json={"ok": True, "result": [] if req.url.path.endswith("getUpdates") else {}})
        with httpx.Client(transport=httpx.MockTransport(fake), trust_env=False) as client:
            api = TelegramAPI(client, "123:fake")
            self.assertEqual(api.get_updates(5), [])
            api.send(CID, "Jawaban")
        self.assertEqual(sent[0][1]["offset"], 5)
        self.assertGreater(sent[0][1]["timeout"], 0)
        self.assertEqual(sent[1][1], {"chat_id": CID, "text": "Jawaban"})

    def test_api_rate_limit(self):
        def fake(req):
            return httpx.Response(429, json={"ok": False, "error_code": 429, "parameters": {"retry_after": 8}})
        with httpx.Client(transport=httpx.MockTransport(fake), trust_env=False) as client:
            with self.assertRaises(TelegramError) as ctx:
                TelegramAPI(client, "123:fake").get_updates()
            self.assertEqual(ctx.exception.retry_after, 8)
            self.assertNotIn("123:fake", str(ctx.exception))


if __name__ == "__main__":
    unittest.main()
