import json
import unittest
from src.guardrail.validator import ContextGuardrail, GuardrailRejected, ROOT


class GuardrailTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.guardrail = ContextGuardrail()

    def test_cases(self):
        cases = json.loads((ROOT / "data" / "guardrail_eval_cases.json").read_text())
        for case in cases:
            with self.subTest(id=case["id"]):
                self.assertEqual(self.guardrail.check(case["text"]).code,
                                 case["expected"])

    def test_limit(self):
        self.assertEqual(self.guardrail.check("mochi " + "x" * 495).code,
                         "INVALID_INPUT")
        self.assertEqual(self.guardrail.check("mochi " + "x" * 494).code,
                         "ALLOWED")

    def test_boundary(self):
        self.assertFalse(self.guardrail.check("mochitest").allowed)

    def test_reject_throws(self):
        with self.assertRaises(GuardrailRejected) as cm:
            self.guardrail.require_allowed("Berapa harga BBM?")
        self.assertEqual(cm.exception.decision.status_code, 422)
