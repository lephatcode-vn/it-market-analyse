import re

import numpy as np
import pandas as pd

LUONG_CHU = ["Thoả thuận", "Thương lượng", "Không lương"]
LUONG_AN = ["Sign in to view salary", "Login to view salary"]

# dưới mức này là lỗi nhập (0.0 hoặc 0.2 triệu); tin thực tập thấp nhất là 0.5 - 1 triệu
LUONG_TOI_THIEU = 0.5

KHUYET = (np.nan, np.nan)


def la_usd(s):
    return s.str.contains(r"\$|USD", na=False)


def parse_salary(s):
    if pd.isna(s) or "$" in s or "USD" in s:
        # giáo trình không có bước quy đổi tỷ giá nên bỏ qua tin trả bằng USD
        return KHUYET
    so = [float(x) for x in re.findall(r"\d+(?:\.\d+)?", s)]
    if not so:
        return KHUYET
    if "/năm" in s:
        so = [x / 12 for x in so]
    if max(so) < LUONG_TOI_THIEU:
        return KHUYET
    if len(so) == 2:
        return tuple(so)
    if s.startswith("Tới"):
        return (np.nan, so[0])
    if s.startswith(("Từ", "Trên")):
        return (so[0], np.nan)
    return KHUYET


def trang_thai_luong(goc):
    """Xếp mỗi chuỗi lương gốc vào đúng một trạng thái."""
    goc = goc.str.strip()
    khoang = pd.DataFrame([parse_salary(s) for s in goc], index=goc.index)
    dieu_kien = {
        "Trống": goc.isna(),
        "Thỏa thuận": goc.isin(LUONG_CHU),
        "Đăng nhập để xem": goc.isin(LUONG_AN),
        "USD": la_usd(goc),
        "Một cận": goc.str.startswith(("Tới", "Từ", "Trên"), na=False),
        "Lỗi nhập": khoang.isna().any(axis=1),
    }
    return pd.Series(np.select(list(dieu_kien.values()), list(dieu_kien), "Có khoảng lương"), index=goc.index)


def add_salary(df):
    df = df.copy()
    df["salary"] = df["salary"].str.strip().replace(LUONG_CHU + LUONG_AN, np.nan)
    df[["salary_min", "salary_max"]] = [parse_salary(s) for s in df["salary"]]
    df["salary_mid"] = (df["salary_min"] + df["salary_max"]) / 2
    return df


def parse_exp(s):
    if pd.isna(s):
        return np.nan
    if s in ("Dưới 1 năm", "Không yêu cầu"):
        return 0.0
    m = re.fullmatch(r"(?:Trên )?(\d+) năm", s)
    return float(m.group(1)) if m else np.nan


def add_exp(df):
    df = df.copy()
    tu_chu = df["experience_level"].map(parse_exp).astype(float)
    df["exp_years"] = tu_chu.fillna(df["experience_months"] / 12)
    return df


def parse_date(x):
    if x is None or (isinstance(x, float) and np.isnan(x)):
        return pd.NaT
    # LinkedIn ghi mili-giây, các trang khác ghi chuỗi ISO
    if isinstance(x, (int, float)):
        return pd.Timestamp(x, unit="ms").normalize()
    return pd.Timestamp(x).tz_localize(None).normalize()


def add_extra(df):
    df = df.copy()
    df["date"] = pd.to_datetime(df["date_posted"].map(parse_date))
    df["n_tech"] = df["tech_stack"].map(len)
    df["n_keywords"] = df["keywords"].map(len)
    df["is_tech"] = (df["is_tech"] == "tech").astype(int)
    nhom = [c for c in df.columns if c.endswith("_category")]
    df[nhom] = df[nhom].apply(lambda c: c.str.strip())
    return df


def clean(df):
    return df.pipe(add_salary).pipe(add_exp).pipe(add_extra)


def nguong_iqr(s):
    q1, q3 = s.quantile([0.25, 0.75])
    iqr = q3 - q1
    return {"Q1": q1, "Q3": q3, "IQR": iqr, "nguong_duoi": q1 - 1.5 * iqr, "nguong_tren": q3 + 1.5 * iqr}


def bo_ngoai_le(df):
    co_luong = df[df["salary_mid"].notna()]
    return co_luong[co_luong["salary_mid"] <= nguong_iqr(co_luong["salary_mid"])["nguong_tren"]]


def bo_mo_hinh(df):
    """Bộ tin cuối cùng: có lương, không phải ngoại lệ, có số năm kinh nghiệm."""
    d = bo_ngoai_le(df)
    return d[d["exp_years"].notna()].reset_index(drop=True)


def _test():
    assert parse_salary("15 - 25 triệu") == (15, 25)
    assert parse_salary("20tr-50tr ₫/tháng") == (20, 50)
    assert parse_salary("240tr-480tr ₫/năm") == (20, 40)
    assert parse_salary("6.8 - 10 triệu") == (6.8, 10)
    assert parse_salary("0.5 - 1 triệu") == (0.5, 1)
    for s, vi_tri, gia_tri in [("Tới 30 triệu", 1, 30), ("Từ 15 triệu", 0, 15), ("Trên 15 triệu", 0, 15)]:
        kq = parse_salary(s)
        assert kq[vi_tri] == gia_tri and np.isnan(kq[1 - vi_tri])
    for s in ["$ 1,200-1,800 /tháng", "Tới 1,900 USD", "0.0 - 0.0 triệu", "0.2 - 0.2 triệu", "Thoả thuận", None]:
        assert np.isnan(parse_salary(s)).all()
    assert [parse_exp(s) for s in ["Không yêu cầu", "Dưới 1 năm", "3 năm", "Trên 5 năm"]] == [0, 0, 3, 5]
    assert np.isnan(parse_exp("Manager")) and np.isnan(parse_exp("Experienced (non-manager)"))
    assert parse_date(1784190426000) == parse_date("2026-07-16T08:27:06.000Z") == pd.Timestamp("2026-07-16")


if __name__ == "__main__":
    _test()
    print("Các test đều qua")
