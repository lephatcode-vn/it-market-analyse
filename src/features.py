import json

import pandas as pd
from scipy import stats

from src.load import ROOT

MO_HINH_JSON = ROOT / "reports" / "mo_hinh.json"

DICH = "salary_mid"
BIEN_SO = ["exp_years", "n_tech", "n_keywords", "tech_confidence"]
BIEN_CHU = ["seniority_category", "location_category", "work_model_category", "is_tech", "title_category"]

THU_TU_CAP_BAC = [
    "Intern", "Fresher / Entry-level", "Junior", "Mid-level",
    "Senior", "Lead / Principal", "Manager", "Director / Executive",
]


def pearson(df, cot=BIEN_SO, dich=DICH):
    kq = {c: stats.pearsonr(df[c], df[dich]) for c in cot}
    return pd.DataFrame({c: {"r": k.statistic, "p": k.pvalue} for c, k in kq.items()}).T


def anova(df, cot=BIEN_CHU, dich=DICH):
    """ANOVA một chiều cho từng biến chữ, chỉ lấy nhóm có hơn 1 tin."""
    dong = {}
    for c in cot:
        nhom = [g for _, g in df.groupby(c)[dich] if len(g) > 1]
        f, p = stats.f_oneway(*nhom)
        dong[c] = {"số nhóm": len(nhom), "F": f, "p": p}
    return pd.DataFrame(dong).T.astype({"số nhóm": int})


NHOM_GOC = {
    "seniority_category": "Junior",
    "title_category": "Infrastructure / IT Support",
    "location_category": "Ha Noi",
}


def make_X(df, bases=NHOM_GOC, bien_so=("exp_years",)):
    """Tạo dummy rồi bỏ đúng cột của nhóm gốc khai báo trong bases."""
    # drop_first sẽ lấy Director (1 tin) và Đà Nẵng (7 tin) làm gốc, hệ số rất khó đọc
    dummy = pd.get_dummies(df[list(bases)], prefix_sep="=", dtype=float)
    return df[list(bien_so)].astype(float).join(dummy.drop(columns=[f"{c}={g}" for c, g in bases.items()]))


def goi_y_luong(exp, seniority, title, location):
    mh = json.loads(MO_HINH_JSON.read_text(encoding="utf-8"))
    if not 0 <= exp <= 5:
        raise ValueError("Mô hình chỉ học từ tin yêu cầu 0 đến 5 năm kinh nghiệm")
    luong = mh["he_so_chan"] + mh["he_so_kinh_nghiem"] * exp
    for bien, gia_tri in zip(NHOM_GOC, (seniority, title, location)):
        luong += mh["he_so_nhom"][bien][gia_tri]
    return luong
