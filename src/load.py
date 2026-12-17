from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw" / "step-07-jev-extracted.jsonl"
INTERIM = ROOT / "data" / "interim"
PROCESSED = ROOT / "data" / "processed"

NESTED = ["extracted_info", "classification"]


def read_raw(path=RAW):
    return pd.read_json(path, lines=True)


def flatten(df):
    con = [pd.json_normalize(df[c].tolist()).set_index(df.index) for c in NESTED]
    return pd.concat([df.drop(columns=NESTED), *con], axis=1)


def save_csv(df, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    # utf-8-sig để mở bằng Excel không lỗi dấu
    df.to_csv(path, index=False, encoding="utf-8-sig")
