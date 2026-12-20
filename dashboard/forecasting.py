"""Forecasting model from the Data Science team."""
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error

RANDOM_STATE = 42

def run_forecasting(df: pd.DataFrame) -> dict:
    """Bangun fitur time-series per produk, bandingkan 3 model (Baseline, Linear Regression, Random Forest),
    dan buat proyeksi 7 hari ke depan dengan model terbaik."""
    harian = df.groupby(["date", "item_name"], as_index=False)["qty"].sum()
    tanggal = pd.date_range(df["date"].min(), df["date"].max(), freq="D")
    produk = sorted(df["item_name"].unique())
    grid = pd.MultiIndex.from_product([tanggal, produk], names=["date", "item_name"]).to_frame(index=False)
    harian = grid.merge(harian, how="left", on=["date", "item_name"]).fillna({"qty": 0})
    harian = harian.sort_values(["item_name", "date"]).reset_index(drop=True)

    g = harian.groupby("item_name")["qty"]
    harian["lag_1"] = g.shift(1)
    harian["lag_7"] = g.shift(7)
    harian["roll_7"] = g.transform(lambda s: s.shift(1).rolling(7).mean())
    harian["dow"] = harian["date"].dt.dayofweek
    harian["is_weekend"] = (harian["dow"] >= 5).astype(int)
    harian["is_payday"] = ((harian["date"].dt.day >= 25) | (harian["date"].dt.day <= 3)).astype(int)
    harian["t"] = (harian["date"] - harian["date"].min()).dt.days
    harian = harian.dropna().reset_index(drop=True)

    if len(harian) < 60 or harian["date"].nunique() < 35:
        return {"error": "Rentang data kurang dari 35 hari sehingga belum cukup untuk evaluasi forecasting 30 hari."}

    feature_cols = ["item_name", "dow", "is_weekend", "is_payday", "t", "lag_1", "lag_7", "roll_7"]
    X_all = pd.get_dummies(harian[feature_cols], columns=["item_name"], dtype=int)
    y_all = harian["qty"]

    batas = harian["date"].max() - pd.Timedelta(days=29)
    latih = harian["date"] < batas
    uji = ~latih

    X_train, y_train = X_all[latih], y_all[latih]
    X_test, y_test = X_all[uji], y_all[uji]

    def rmse(a, b) -> float:
        return float(np.sqrt(mean_squared_error(a, b)))

    models = {
        "Linear Regression": LinearRegression(),
        "Random Forest": RandomForestRegressor(
            n_estimators=200, max_depth=8, random_state=RANDOM_STATE, n_jobs=-1
        ),
    }

    preds = {"Baseline (rata-rata 7 hari)": (X_train["roll_7"].values, X_test["roll_7"].values)}
    fitted = {}
    for nama, mdl in models.items():
        mdl.fit(X_train, y_train)
        fitted[nama] = mdl
        preds[nama] = (np.clip(mdl.predict(X_train), 0, None), np.clip(mdl.predict(X_test), 0, None))

    rows = []
    for nama, (p_tr, p_te) in preds.items():
        rows.append(
            {
                "Model": nama,
                "MAE Latih": round(mean_absolute_error(y_train, p_tr), 3),
                "MAE Uji": round(mean_absolute_error(y_test, p_te), 3),
                "RMSE Uji": round(rmse(y_test, p_te), 3),
            }
        )
    tabel_fc = pd.DataFrame(rows).sort_values("MAE Uji").reset_index(drop=True)
    best_name = tabel_fc.iloc[0]["Model"]

    eval_df = harian.loc[uji, ["date", "item_name"]].copy()
    eval_df["aktual"] = y_test.values
    eval_df["prediksi"] = preds[best_name][1]

    # Latih ulang model terbaik pada seluruh data untuk proyeksi 7 hari ke depan
    future_rows = []
    last_date = harian["date"].max()
    min_date = harian["date"].min()
    history = harian[["date", "item_name", "qty"]].copy()

    if best_name in fitted:
        best_model_full = (
            LinearRegression()
            if best_name == "Linear Regression"
            else RandomForestRegressor(n_estimators=200, max_depth=8, random_state=RANDOM_STATE, n_jobs=-1)
        )
        best_model_full.fit(X_all, y_all)
    else:
        best_model_full = None

    for step in range(1, 8):
        next_date = last_date + pd.Timedelta(days=step)
        dow = next_date.dayofweek
        is_weekend = int(dow >= 5)
        is_payday = int(next_date.day >= 25 or next_date.day <= 3)
        t_val = (next_date - min_date).days

        step_records = []
        for item in produk:
            item_hist = history[history["item_name"] == item].sort_values("date")["qty"].values
            lag_1 = float(item_hist[-1]) if len(item_hist) >= 1 else 0.0
            lag_7 = float(item_hist[-7]) if len(item_hist) >= 7 else lag_1
            roll_7 = float(np.mean(item_hist[-7:])) if len(item_hist) >= 1 else 0.0
            step_records.append(
                {
                    "date": next_date,
                    "item_name": item,
                    "dow": dow,
                    "is_weekend": is_weekend,
                    "is_payday": is_payday,
                    "t": t_val,
                    "lag_1": lag_1,
                    "lag_7": lag_7,
                    "roll_7": roll_7,
                }
            )

        step_df = pd.DataFrame(step_records)
        if best_model_full is not None:
            X_next = pd.get_dummies(step_df[feature_cols], columns=["item_name"], dtype=int)
            X_next = X_next.reindex(columns=X_all.columns, fill_value=0)
            y_next = np.clip(best_model_full.predict(X_next), 0, None)
        else:
            y_next = step_df["roll_7"].values

        step_df["prediksi_porsi"] = np.round(y_next).astype(int)
        future_rows.append(step_df[["date", "item_name", "prediksi_porsi"]])
        history = pd.concat(
            [
                history,
                step_df[["date", "item_name"]].assign(qty=y_next),
            ],
            ignore_index=True,
        )

    future_df = pd.concat(future_rows, ignore_index=True)

    return {
        "error": None,
        "tabel_fc": tabel_fc,
        "best_name": best_name,
        "eval_df": eval_df,
        "future_df": future_df,
        "train_range": (harian.loc[latih, "date"].min().date(), harian.loc[latih, "date"].max().date()),
        "test_range": (harian.loc[uji, "date"].min().date(), harian.loc[uji, "date"].max().date()),
    }
