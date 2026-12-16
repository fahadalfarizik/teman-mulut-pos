"""Logika prediksi intent, terpisah dari FastAPI agar mudah diuji."""
import os
from pathlib import Path

import joblib
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
MODEL_PATH = Path(os.getenv("INTENT_MODEL_PATH", ROOT / "models" / "intent_model.joblib"))
MODEL_VERSION = os.getenv("MODEL_VERSION", "intent-v1")
MAX_TEXT_LENGTH = int(os.getenv("MAX_TEXT_LENGTH", "500"))
# Ambang keyakinan dipilih berdasarkan evaluasi out-of-fold
# pada 504 data train dan validation.
# Coverage: 92.3%, accuracy accepted: 95.7%.
# Probabilitas model belum dikalibrasi.
CONFIDENCE_THRESHOLD = float(os.getenv("CONFIDENCE_THRESHOLD", "0.45"))


class InvalidInput(ValueError):
    pass


class LowConfidence(Exception):
    def __init__(self, intent, confidence):
        super().__init__("Keyakinan model rendah.")
        self.intent = intent
        self.confidence = confidence


class IntentService:
    def __init__(self, model_path=MODEL_PATH):
        self.model = joblib.load(model_path)
        self.classes = [str(c) for c in self.model.classes_]

    def _scores(self, text):
        if hasattr(self.model, "predict_proba"):
            return self.model.predict_proba([text])[0]
        # Model tanpa predict_proba (mis. LinearSVC): softmax dari decision_function
        z = np.asarray(self.model.decision_function([text])[0], dtype=float)
        e = np.exp(z - z.max())
        return e / e.sum()

    def predict(self, text, threshold=CONFIDENCE_THRESHOLD):
        if not isinstance(text, str) or not text.strip():
            raise InvalidInput("Teks tidak boleh kosong.")
        text = text.strip()
        if len(text) > MAX_TEXT_LENGTH:
            raise InvalidInput(f"Teks terlalu panjang (maksimal {MAX_TEXT_LENGTH} karakter).")

        scores = self._scores(text)
        best = int(np.argmax(scores))
        intent, confidence = self.classes[best], float(scores[best])
        if confidence < threshold:
            raise LowConfidence(intent, confidence)
        return {
            "intent": intent,
            "confidence": round(confidence, 4),
            "all_scores": {c: round(float(s), 4) for c, s in zip(self.classes, scores)},
        }
