"""Eksperimen pengaruh normalisasi dan ekstraksi fitur."""

import pandas as pd

from sklearn.model_selection import (
    RepeatedStratifiedKFold,
    cross_validate,
)

from src.intent.train import (
    DATA,
    REPORTS,
    SEED,
    FINAL_MODEL,
    candidates,
)


def main():
    REPORTS.mkdir(exist_ok=True)

    train = pd.read_csv(DATA / "train.csv")
    val = pd.read_csv(DATA / "val.csv")

    dev = pd.concat([train, val], ignore_index=True)

    X = dev["text"]
    y = dev["intent"]

    models = candidates()

    # Model identik, tanpa preprocessing normalisasi custom.
    without_normalization = models[FINAL_MODEL]()
    without_normalization.set_params(prep="passthrough")

    experiments = {
        "Character TF-IDF tanpa normalisasi custom":
            without_normalization,

        "Character TF-IDF dengan normalisasi":
            models[FINAL_MODEL](),

        "Word TF-IDF dengan normalisasi":
            models["TF-IDF kata + Logistic Regression"](),
    }

    cv = RepeatedStratifiedKFold(
        n_splits=5,
        n_repeats=3,
        random_state=SEED,
    )

    results = []

    for name, model in experiments.items():

        scores = cross_validate(
            model,
            X,
            y,
            cv=cv,
            scoring=["f1_macro", "accuracy"],
        )

        results.append({
            "experiment": name,
            "macro_f1_mean": scores[
                "test_f1_macro"
            ].mean(),
            "macro_f1_std": scores[
                "test_f1_macro"
            ].std(),
            "accuracy_mean": scores[
                "test_accuracy"
            ].mean(),
            "accuracy_std": scores[
                "test_accuracy"
            ].std(),
        })

    table = pd.DataFrame(results)

    print("\nHASIL EKSPERIMEN")
    print(table.round(4).to_string(index=False))

    output = REPORTS / "preprocessing_comparison.csv"
    table.to_csv(output, index=False)

    print(f"\nHasil disimpan di: {output}")


if __name__ == "__main__":
    main()