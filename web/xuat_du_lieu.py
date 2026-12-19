import json
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[1]))

import pandas as pd

from src.clean import bo_mo_hinh, clean, trang_thai_luong
from src.features import MO_HINH_JSON
from src.load import flatten, read_raw, read_results

goc = flatten(read_raw())
d = clean(goc)
d["trang_thai"] = trang_thai_luong(goc["salary"])

co_luong = d[d["salary_mid"].notna()].copy()
co_luong["vao"] = co_luong["job_url"].isin(bo_mo_hinh(d)["job_url"]).astype(int)

# trang sẽ công khai nên chỉ giữ các cột số và nhóm, không có tên công ty, tên tin hay đường dẫn
ma, cot = {}, {}
for c in ["site", "seniority_category", "title_category", "location_category", "work_model_category"]:
    so, ten = pd.factorize(co_luong[c], sort=True)
    cot[c], ma[c] = so.tolist(), ten.tolist()
for c in ["salary_mid", "exp_years", "n_tech", "n_keywords", "tech_confidence"]:
    cot[c] = [None if pd.isna(v) else round(float(v), 4) for v in co_luong[c]]
cot["is_tech"] = co_luong["is_tech"].astype(int).tolist()
cot["vao"] = co_luong["vao"].tolist()

kq = read_results()
noi_dung = {
    "nguon": d["site"].value_counts().to_dict(),
    "trang_thai": pd.crosstab(d["site"], d["trang_thai"]).to_dict(orient="index"),
    "ma": ma,
    "cot": cot,
    "cot_goc": [[c["cột"], c["ý nghĩa"], c["thiếu (%)"]] for c in kq["ch1"]["mo_ta"]],
    # bỏ những phần có chép lại tên tin và ví dụ gốc
    "kq": {**kq, "ch1": {k: v for k, v in kq["ch1"].items() if k != "mo_ta"},
           "ch4": {k: v for k, v in kq["ch4"].items() if k != "tin_bo"}},
    "mo_hinh": json.loads(MO_HINH_JSON.read_text(encoding="utf-8")),
}
ra = Path(__file__).with_name("du_lieu.js")
ra.write_text("const DL = " + json.dumps(noi_dung, ensure_ascii=False, separators=(",", ":"), default=float) + ";\n", encoding="utf-8")
print(f"{ra.name}: {ra.stat().st_size / 1024:.0f} KB, {len(d)} tin, {len(co_luong)} có lương, {co_luong['vao'].sum()} vào mô hình")
