"""Perbandingan model klasifikasi intent.

Jalankan dari folder ai-service:
    python -m src.intent.train

Alur:
1. Bandingkan semua kandidat dengan stratified 5-fold CV (diulang 3x) pada train+val.
2. Latih model akhir (FINAL_MODEL, dipilih berdasarkan hasil CV dan kebutuhan probabilitas).
3. Latih ulang model terpilih pada train+val, evaluasi SEKALI pada test.
4. Simpan model, tabel perbandingan, laporan per-intent, dan confusion matrix.
"""
import json
from pathlib import Path

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (ConfusionMatrixDisplay, accuracy_score,
                             classification_report, f1_score)
from sklearn.model_selection import RepeatedStratifiedKFold, cross_validate
from sklearn.naive_bayes import ComplementNB
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import FunctionTransformer
from sklearn.svm import LinearSVC

from src.intent.common import normalize_batch

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data" / "raw"
MODELS = ROOT / "models"
REPORTS = ROOT / "reports"
SEED = 42
# Model akhir ditetapkan eksplisit. Di data 425 baris, Linear SVM dan Logistic Regression
# selisih skornya jauh di bawah simpangan baku, sehingga dipilih Logistic Regression
# karena menghasilkan probabilitas asli (dibutuhkan untuk ambang keyakinan).
FINAL_MODEL = "TF-IDF karakter + Logistic Regression"


def char_tfidf():
    return TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5), sublinear_tf=True)


def word_tfidf():
    return TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)


def build(vectorizer, clf):
    return Pipeline([
        ("prep", FunctionTransformer(normalize_batch, validate=False)),
        ("vec", vectorizer),
        ("clf", clf),
    ])


def candidates():
    return {
        "TF-IDF karakter + Linear SVM": lambda: build(char_tfidf(), LinearSVC(random_state=SEED)),
        "TF-IDF karakter + Logistic Regression": lambda: build(
            char_tfidf(), LogisticRegression(C=10, max_iter=3000)),
        "TF-IDF kata + Logistic Regression": lambda: build(
            word_tfidf(), LogisticRegression(C=10, max_iter=3000)),
        "TF-IDF kata + Complement Naive Bayes": lambda: build(
            word_tfidf(), ComplementNB(alpha=0.3)),
        "TF-IDF karakter + MLP (neural, dilatih sendiri)": lambda: build(
            char_tfidf(), MLPClassifier(hidden_layer_sizes=(128,), alpha=1e-3,
                                        max_iter=500, random_state=SEED)),
    }


def main():
    MODELS.mkdir(exist_ok=True)
    REPORTS.mkdir(exist_ok=True)
    train = pd.read_csv(DATA / "train.csv")
    val = pd.read_csv(DATA / "val.csv")
    test = pd.read_csv(DATA / "test.csv")
    dev = pd.concat([train, val], ignore_index=True)
    X_dev, y_dev = dev["text"], dev["intent"]

    cv = RepeatedStratifiedKFold(n_splits=5, n_repeats=3, random_state=SEED)
    rows = []
    for name, make in candidates().items():
        res = cross_validate(make(), X_dev, y_dev, cv=cv,
                             scoring=["f1_macro", "accuracy"])
        rows.append({
            "model": name,
            "macro_f1_mean": res["test_f1_macro"].mean(),
            "macro_f1_std": res["test_f1_macro"].std(),
            "accuracy_mean": res["test_accuracy"].mean(),
            "accuracy_std": res["test_accuracy"].std(),
        })
        print(f"{name}: F1 {rows[-1]['macro_f1_mean']:.3f} ± {rows[-1]['macro_f1_std']:.3f}")

    table = pd.DataFrame(rows).sort_values("macro_f1_mean", ascending=False)
    table.to_csv(REPORTS / "model_comparison.csv", index=False)
    with open(REPORTS / "model_comparison.md", "w", encoding="utf-8") as f:
        f.write("| Model | Macro-F1 (rata-rata ± std) | Akurasi (rata-rata ± std) |\n|---|---|---|\n")
        for r in table.itertuples():
            f.write(f"| {r.model} | {r.macro_f1_mean:.3f} ± {r.macro_f1_std:.3f} "
                    f"| {r.accuracy_mean:.3f} ± {r.accuracy_std:.3f} |\n")

    best_name = FINAL_MODEL
    best = candidates()[best_name]()
    best.fit(X_dev, y_dev)

    pred = best.predict(test["text"])  # test dipakai satu kali saja
    test_f1 = f1_score(test["intent"], pred, average="macro")
    test_acc = accuracy_score(test["intent"], pred)
    print(f"\nModel terpilih: {best_name}\nTest: macro-F1 {test_f1:.3f}, akurasi {test_acc:.3f}")

    (REPORTS / "classification_report.txt").write_text(
        classification_report(test["intent"], pred, zero_division=0), encoding="utf-8")
    fig, ax = plt.subplots(figsize=(7, 6))
    ConfusionMatrixDisplay.from_predictions(
        test["intent"], pred, ax=ax, xticks_rotation=30, colorbar=False)
    ax.set_title("Confusion matrix (test set)")
    fig.tight_layout()
    fig.savefig(REPORTS / "confusion_matrix.png", dpi=150)

    joblib.dump(best, MODELS / "intent_model.joblib")
    (REPORTS / "summary.json").write_text(json.dumps({
        "best_model": best_name,
        "cv_macro_f1": float(table.set_index("model").loc[best_name, "macro_f1_mean"]),
        "test_macro_f1": float(test_f1),
        "test_accuracy": float(test_acc),
        "n_train_val": int(len(dev)), "n_test": int(len(test)),
    }, indent=2, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    main()
