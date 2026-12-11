"""Evaluasi mendalam model intent (tidak menyentuh test.csv).

Jalankan dari folder ai-service:
    python -m src.intent.evaluate

Mengerjakan: cek data, F1 per intent, confusion matrix, analisis salah klasifikasi,
dan pemilihan ambang keyakinan. Semuanya dari prediksi out-of-fold (cross-validation)
pada train+val, sehingga test.csv tetap bersih untuk penilaian akhir.
"""
import warnings
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.metrics import (ConfusionMatrixDisplay, classification_report,
                             f1_score)
from sklearn.model_selection import StratifiedKFold, cross_val_predict

from src.intent.train import DATA, REPORTS, SEED, candidates

warnings.filterwarnings("ignore", category=FutureWarning)

BEST = "TF-IDF karakter + Logistic Regression"
MIN_ACCURACY_ANSWERED = 0.85   # akurasi minimum pada pesan yang dijawab
MIN_COVERAGE = 0.70            # minimal 70% pesan tetap dijawab otomatis


def check_data(df, name):
    print(f"\n[{name}] {len(df)} baris")
    print(df["intent"].value_counts().to_string())
    assert df["text"].notna().all() and (df["text"].str.strip() != "").all(), "ada teks kosong"
    dup = df["text"].str.lower().duplicated().sum()
    print(f"teks duplikat: {dup}")


def main():
    REPORTS.mkdir(exist_ok=True)
    train = pd.read_csv(DATA / "train.csv")
    val = pd.read_csv(DATA / "val.csv")
    check_data(train, "train")
    check_data(val, "val")
    dev = pd.concat([train, val], ignore_index=True)
    X, y = dev["text"], dev["intent"]
    labels = sorted(y.unique())
    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)

    # 1) F1 per intent untuk tiap model (prediksi out-of-fold)
    per_intent = {}
    for name, make in candidates().items():
        pred = cross_val_predict(make(), X, y, cv=skf)
        rep = classification_report(y, pred, output_dict=True, zero_division=0)
        per_intent[name] = {l: rep[l]["f1-score"] for l in labels}
        per_intent[name]["macro avg"] = f1_score(y, pred, average="macro")
    table = pd.DataFrame(per_intent).T.round(3)
    table.to_csv(REPORTS / "f1_per_intent.csv")
    print("\nF1 per intent (out-of-fold, 1x 5-fold):\n", table.to_string())

    # 2) Confusion matrix, salah klasifikasi, dan ambang untuk model terpilih
    proba = cross_val_predict(candidates()[BEST](), X, y, cv=skf, method="predict_proba")
    classes = sorted(y.unique())
    pred = np.array(classes)[proba.argmax(1)]
    conf = proba.max(1)

    fig, ax = plt.subplots(figsize=(7, 6))
    ConfusionMatrixDisplay.from_predictions(y, pred, labels=classes, ax=ax,
                                            xticks_rotation=30, colorbar=False)
    ax.set_title("Confusion matrix (out-of-fold, train+val)")
    fig.tight_layout()
    fig.savefig(REPORTS / "confusion_matrix_cv.png", dpi=150)

    errors = dev.assign(pred=pred, confidence=conf.round(3))
    errors = errors[errors["intent"] != errors["pred"]].sort_values("confidence", ascending=False)
    errors.to_csv(REPORTS / "misclassified_cv.csv", index=False)
    print(f"\nSalah klasifikasi: {len(errors)} dari {len(dev)}")
    print(pd.crosstab(errors["intent"], errors["pred"]).to_string())

    ok = pred == y.values
    rows = []
    for th in np.arange(0.20, 0.71, 0.05):
        keep = conf >= th
        rows.append({"threshold": round(th, 2), "coverage": keep.mean(),
                     "accuracy_answered": ok[keep].mean() if keep.any() else np.nan})
    th_table = pd.DataFrame(rows).round(3)
    th_table.to_csv(REPORTS / "threshold_table.csv", index=False)
    print("\nAmbang keyakinan (out-of-fold):\n", th_table.to_string(index=False))
    good = th_table[(th_table.accuracy_answered >= MIN_ACCURACY_ANSWERED)
                    & (th_table.coverage >= MIN_COVERAGE)]
    if len(good):
        print(f"\nAmbang terpilih: {good.iloc[0]['threshold']}")
    else:
        print("\nTidak ada ambang yang memenuhi kedua syarat; longgarkan syarat atau tambah data.")


if __name__ == "__main__":
    main()
