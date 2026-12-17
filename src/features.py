import pandas as pd
from scipy import stats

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
