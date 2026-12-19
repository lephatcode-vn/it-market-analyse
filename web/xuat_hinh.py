"""Vẽ các hình matplotlib cho website, khổ mỗi hình bằng đúng ô chứa nó trên trang.

Ghi ảnh vào web/hinh/ và vị trí khung trục vào web/hinh/khung.js để lớp SVG phủ lên đúng tọa độ.
Tiêu đề hình nằm ở HTML nên hình không có tiêu đề.
"""
import io
import json
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[1]))

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from PIL import Image
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.metrics import mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import MinMaxScaler, PolynomialFeatures, StandardScaler

from src import clean
from src.features import BIEN_SO, THU_TU_CAP_BAC, anova, make_X
from src.load import PROCESSED, flatten, read_raw, read_results
from src.plots import CAM, CHU, CHU_PHU, DON_VI, THANG_LECH, XAM, XANH, XANH_NHAT, bar_ngang, box_nhom, so

RA = Path(__file__).with_name("hinh")
RA.mkdir(exist_ok=True)
DPI = 140
# bề ngang (inch) ứng với ô 4, 5, 6, 7, 8 cột trên trang
K4, K5, K6, K7, K8 = 3.75, 4.8, 5.85, 6.9, 8.0
DUT = (0, (6, 4))
KHUNG = {}
DU_LIEU = {}


def luu(fig, ten):
    # không dùng bbox_inches="tight" vì nó cắt ảnh làm lệch vị trí khung trục đã ghi
    fig.set_dpi(DPI)
    if fig.get_layout_engine() is None:
        fig.set_layout_engine("constrained")
    fig.canvas.draw()
    truc = []
    for ax in fig.axes:
        b = ax.get_position()
        truc.append({
            "o": [round(v, 5) for v in (b.x0, 1 - b.y1, b.x1, 1 - b.y0)],
            "x": [float(v) for v in ax.get_xlim()], "y": [float(v) for v in ax.get_ylim()],
            "log": ax.get_xscale() == "log",
        })
    dem = io.BytesIO()
    fig.savefig(dem, format="png", dpi=DPI, facecolor="white")
    plt.close(fig)
    anh = Image.open(dem)
    anh.save(RA / f"{ten}.webp", lossless=True, method=6)
    KHUNG[ten] = {"w": anh.width, "h": anh.height, "truc": truc}


def phay(truc, le=1):
    truc.set_major_formatter(lambda v, _: so(v, le).replace("-", "−"))


def tieu_de_nho(ax, ten):
    ax.set_title(ten, fontsize=11, fontweight="normal", pad=6)


flat = flatten(read_raw())
df = pd.read_csv(PROCESSED / "jobs_clean.csv")
co_luong = df[df["salary_mid"].notna()]
d = pd.read_csv(PROCESSED / "salary537.csv")
kq = read_results()

# chương 1
theo_nguon = flat["site"].value_counts()
ax = bar_ngang(theo_nguon, "", "Số tin", colors=[XANH] + [XANH_NHAT] * (len(theo_nguon) - 1), figsize=(K8, 2.7))
ax.xaxis.set_major_formatter(lambda v, _: so(v))
luu(ax.figure, "02")

# chương 2
dem_tt = clean.trang_thai_luong(flat["salary"]).value_counts()
BUOC_TT = [("Tất cả", None), ("Trống", "Trống"), ("Thỏa\nthuận", "Thỏa thuận"), ("Đăng nhập\nđể xem", "Đăng nhập để xem"),
           ("USD", "USD"), ("Chỉ một\ncận", "Một cận"), ("Lỗi nhập", "Lỗi nhập"), ("Có lương", "Có khoảng lương")]


def thac_nuoc_web(buoc, ten, chon=None):
    """buoc: danh sách (nhãn, giá trị, là_mốc, khóa). Cột có khóa bằng chon được tô đậm."""
    fig, ax = plt.subplots(figsize=(K8, 2.9))
    con_lai = 0
    for i, (_, gt, moc, khoa) in enumerate(buoc):
        sang = chon is not None and khoa == chon
        if moc:
            con_lai = gt
            ax.bar(i, gt, width=0.62, color=(XANH if sang else XAM) if khoa and chon else XANH if i else XANH_NHAT)
            ax.text(i, gt, so(gt), ha="center", va="bottom", fontweight="bold", fontsize=13)
        else:
            ax.bar(i, gt, bottom=con_lai - gt, width=0.62, color=XANH if sang else XAM)
            ax.text(i, con_lai, f"−{so(gt)}", ha="center", va="bottom", fontweight="bold" if sang else "normal")
            con_lai -= gt
    ax.set_xticks(range(len(buoc)), [b[0] for b in buoc])
    ax.set_yticks([])
    ax.spines["left"].set_visible(False)
    ax.tick_params(axis="x", length=0)
    ax.margins(x=0.02, y=0.13)
    luu(fig, ten)


for i, (_, chon) in enumerate(BUOC_TT):
    thac_nuoc_web([(nhan, len(flat) if k is None else int(dem_tt[k]), k in (None, "Có khoảng lương"), k) for nhan, k in BUOC_TT],
                  f"04_{i}", chon)

L = co_luong[["salary_mid"]]
fig, axes = plt.subplots(1, 3, figsize=(K8, 2.2))
for ax, (ten, v, mau) in zip(axes, [("Gốc (triệu / tháng)", L["salary_mid"], XANH),
                                    ("Min-max: từ 0 đến 1", MinMaxScaler().fit_transform(L).ravel(), XANH),
                                    ("Z-score: trung bình 0", StandardScaler().fit_transform(L).ravel(), XANH)]):
    ax.hist(v, bins=40, color=mau, edgecolor="white", linewidth=0.4)
    tieu_de_nho(ax, ten)
    ax.set_yticks([])
    ax.spines["left"].set_visible(False)
axes[1].set_xticks([0, 0.5, 1])
phay(axes[1].xaxis)
luu(fig, "05c")

dem_bin = pd.Series(kq["ch2"]["bin_luong"])
ax = bar_ngang(dem_bin.rename(lambda t: t.replace(" (", "\n(")), "", "", figsize=(K4, 2.2), colors=[XANH_NHAT, XANH, XANH_NHAT])
ax.set_xticks([])
ax.spines["bottom"].set_visible(False)
luu(ax.figure, "05")

# chương 3
rng = np.random.default_rng(1)
x_nhieu = d["exp_years"] + rng.uniform(-0.18, 0.18, len(d))
DU_LIEU["jx"] = (x_nhieu - d["exp_years"]).round(4).tolist()
tb = d.groupby("exp_years")["salary_mid"].mean()
fig, ax = plt.subplots(figsize=(K7, 3.6))
ax.scatter(x_nhieu, d["salary_mid"], s=16, color=XANH, alpha=0.28, linewidths=0)
ax.plot(tb.index, tb, "o-", color=CHU, markersize=7, markeredgecolor="white")
for n, v in tb.items():
    ax.annotate(so(v, 1), (n, v), xytext=(0, 9), textcoords="offset points", ha="center", fontweight="bold",
                bbox={"facecolor": "white", "edgecolor": "none", "alpha": 0.8, "pad": 1})
ax.set(xlabel="Số năm kinh nghiệm (đường đen: trung bình)", ylabel=DON_VI)
ax.grid(axis="y")
luu(fig, "09")

tq = d[["salary_mid", *BIEN_SO]].corr()
fig, ax = plt.subplots(figsize=(K5, 3.6))
sns.heatmap(tq, annot=tq.map(lambda v: so(v, 2)), fmt="", cmap=THANG_LECH, vmin=-1, vmax=1, linewidths=2, ax=ax, cbar=False)
ax.set_xticks(ax.get_xticks(), [t.replace("_", "_\n", 1) for t in tq.columns], rotation=0, fontsize=9)
ax.set_yticks(ax.get_yticks(), tq.columns, rotation=0, fontsize=9)
ax.tick_params(length=0)
luu(fig, "13")

d["cap_bac"] = d["seniority_category"].str.replace(" / ", " /\n")
ax = box_nhom(d, "cap_bac", [t.replace(" / ", " /\n") for t in THU_TU_CAP_BAC], "", "", figsize=(K8, 3.1))
ax.tick_params(axis="x", labelsize=9)
ax.set_ylabel(DON_VI)
luu(ax.figure, "10")
dia_diem = d.groupby("location_category")["salary_mid"].agg(["count", "mean"]).sort_values("mean", ascending=False)
ax = box_nhom(d, "location_category", dia_diem.index, "", "", figsize=(K4, 3.1))
ax.tick_params(axis="x", labelsize=8)
ax.set_ylabel("")
luu(ax.figure, "11")
nghe = d.groupby("title_category")["salary_mid"].agg(["count", "mean"]).sort_values("mean", ascending=False)
ax = bar_ngang(nghe["mean"].rename(lambda t: f"{t} ({nghe.loc[t, 'count']})"), "", f"Lương trung bình ({DON_VI}), trong ngoặc là số tin",
               le=1, figsize=(K8, 3.7), colors=[XANH] * 3 + [XANH_NHAT] * (len(nghe) - 3))
luu(ax.figure, "12")
DU_LIEU["thu_tu"] = {"noi": dia_diem.index.tolist(), "nghe": nghe.index.tolist()}

# chương 4
ch4 = kq["ch4"]
nguong = ch4["nguong"]["nguong_tren"]
fig, ax = plt.subplots(figsize=(K8, 2.8))
_, mep, cot = ax.hist(co_luong["salary_mid"], bins=60, color=XANH, edgecolor="white", linewidth=0.6)
for trai, phai, c in zip(mep, mep[1:], cot):
    if (trai + phai) / 2 > nguong:
        c.set_color(CAM)
cao_nhat = co_luong["salary_mid"].max()
ax.annotate(f"{so(cao_nhat)} triệu", (cao_nhat - 3, 3), xytext=(cao_nhat - 3, 55), ha="center", color="#c2480f", fontweight="bold", fontsize=13,
            arrowprops={"arrowstyle": "->", "color": CAM, "linewidth": 2})
ax.set(xlabel=f"Lương ({DON_VI})", ylabel="Số tin")
ax.grid(axis="y")
luu(fig, "06t")

fig, axes = plt.subplots(2, 1, figsize=(K8, 2.8))
for ax, gioi_han, ten in zip(axes, [None, (0, 70)], ["Toàn bộ 608 tin", "Phóng to đoạn 0 đến 70 triệu"]):
    sns.boxplot(x=co_luong["salary_mid"], ax=ax, width=0.55, color=XANH_NHAT, linecolor="#1757ac", linewidth=1.2,
                flierprops={"markerfacecolor": CAM, "markeredgecolor": CAM, "markersize": 4.5})
    ax.axvline(nguong, color=CHU, linestyle=DUT, linewidth=1.5)
    ax.set(xlabel="", xlim=gioi_han, yticks=[])
    tieu_de_nho(ax, ten)
axes[1].text(nguong + 0.6, -0.34, f"ngưỡng {so(nguong, 2)}", fontweight="bold")
luu(fig, "07")

fig, ax = plt.subplots(figsize=(K4, 2.3))
ax.hist(d["salary_mid"], bins=20, color=XANH, edgecolor="white", linewidth=0.6)
ax.set(xlabel=DON_VI, ylabel="Số tin")
ax.grid(axis="y")
luu(fig, "06s")
fig, ax = plt.subplots(figsize=(K4, 2.3))
sns.boxplot(x=d["salary_mid"], ax=ax, width=0.45, color=XANH_NHAT, linecolor="#1757ac", linewidth=1.2, fliersize=4)
ax.set(xlabel=DON_VI, yticks=[], xlim=(0, 55))
luu(fig, "07b")

thac_nuoc_web([("Tất cả tin", len(df), True, None), ("Không có\nkhoảng lương", len(df) - len(co_luong), False, None),
               ("Có lương", len(co_luong), True, None), ("Ngoại lệ", ch4["so_bo"], False, None),
               ("Thiếu\nkinh nghiệm", ch4["thieu_exp"], False, None), ("Vào mô hình", len(d), True, None)], "14")

# chương 5
X = make_X(d)
y = d["salary_mid"]
pr = pd.DataFrame(kq["ch5"]["pearson"]).T
fig, ax = plt.subplots(figsize=(K6, 2.7))
bars = ax.barh(pr.index, pr["r"], height=0.6, color=[XANH if abs(r) >= 0.5 and p < 0.05 else XAM for r, p in zip(pr["r"], pr["p"])])
ax.bar_label(bars, labels=[so(r, 3) for r in pr["r"]], padding=5, fontweight="bold")
for i, p in enumerate(pr["p"]):
    ax.text(1.0, i, f"p = {p:.1e}".replace(".", ","), va="center", color=CHU_PHU)
ax.axvline(0.5, color=CHU, linestyle=DUT, linewidth=1.5)
ax.text(0.52, len(pr) - 0.9, "ngưỡng 0,5", fontweight="bold")
ax.invert_yaxis()
ax.set_xlim(0, 1.25)
ax.set_xticks([0, 0.25, 0.5, 0.75])
phay(ax.xaxis, 2)
ax.tick_params(axis="y", length=0)
ax.set_xlabel("Hệ số tương quan r với lương")
luu(fig, "15b")
DU_LIEU["pearson"] = pr.index.tolist()

giu = ["seniority_category", "location_category", "title_category"]
bang_f = anova(d).sort_values("F", ascending=False)
fig, ax = plt.subplots(figsize=(K6, 2.7))
bars = ax.barh(bang_f.index, bang_f["F"], height=0.6, color=[XANH if c in giu else XAM for c in bang_f.index])
ax.bar_label(bars, labels=[f"{so(f, 2)}  (p = {p:.1e})".replace(".", ",") for f, p in zip(bang_f["F"], bang_f["p"])], padding=5)
ax.invert_yaxis()
ax.set_xlim(0, 150)
ax.tick_params(axis="y", length=0)
ax.set_xlabel("Giá trị F của ANOVA")
luu(fig, "16")
DU_LIEU["anova"] = bang_f.index.tolist()

# chương 6
b0, b1 = kq["ch6"]["b0"], kq["ch6"]["b1"]
truc = np.array([0, 5])
fig, ax = plt.subplots(figsize=(K7, 3.1))
ax.scatter(x_nhieu, y, s=16, color=XANH, alpha=0.28, linewidths=0)
ax.plot(truc, b0 + b1 * truc, color=CHU, linewidth=3.5)
ax.set(xlabel="Số năm kinh nghiệm", ylabel=DON_VI)
ax.grid(axis="y")
luu(fig, "17")

he_so = pd.Series(kq["ch6"]["he_so"])
he_so = he_so[he_so.abs().nlargest(10).index].sort_values()
fig, ax = plt.subplots(figsize=(K7, 3.2))
bars = ax.barh(range(len(he_so)), he_so, height=0.62, color=XANH)
ax.bar_label(bars, labels=[so(v, 1).replace("-", "−") for v in he_so], padding=4)
ax.set_yticks(range(len(he_so)), [c.split("=")[-1] if "=" in c else "Thêm 1 năm kinh nghiệm" for c in he_so.index])
ax.axvline(0, color=CHU_PHU, linewidth=1)
ax.set_xlim(-8.6, 9.6)
ax.set_xticks([-8, -4, 0, 4, 8])
phay(ax.xaxis, 0)
ax.tick_params(axis="y", length=0)
ax.set_xlabel(f"Chênh so với nhóm gốc ({DON_VI})")
luu(fig, "19")
DU_LIEU["he_so"] = he_so.index.tolist()

luoi = np.linspace(0, 5, 100)
fig, ax = plt.subplots(figsize=(K5, 3.2))
for bac, mau in zip([1, 2, 3], ["#134a8e", XANH, XANH_NHAT]):
    ax.plot(luoi, np.polyval(np.polyfit(d["exp_years"], y, bac), luoi), color=mau, label=f"Bậc {bac}")
ax.plot(tb.index, tb, "o", color=CHU, markersize=7, markeredgecolor="white", label="Trung bình thật")
ax.set(xlabel="Số năm kinh nghiệm", ylabel=DON_VI)
ax.grid(axis="y")
ax.legend()
luu(fig, "21")


def hai_diem(bang, noi_bat, cao, ten):
    """Hai khung R² và MSE cạnh nhau, tô đậm mô hình noi_bat."""
    fig, (a, b) = plt.subplots(1, 2, figsize=(cao[0], cao[1]), sharey=True)
    for ax, cot, le, nhan in [(a, "R2", 3, "R² (cao là tốt)"), (b, "MSE", 1, "MSE (thấp là tốt)")]:
        bars = ax.barh(bang.index, bang[cot], height=0.62, color=[XANH if t == noi_bat else XAM for t in bang.index])
        for t, v in zip(ax.bar_label(bars, labels=[so(v, le) for v in bang[cot]], padding=4), bang.index):
            t.set_fontweight("bold" if v == noi_bat else "normal")
        ax.margins(x=0.24)
        ax.set_xticks([])
        ax.spines["bottom"].set_visible(False)
        ax.tick_params(axis="y", length=0)
        tieu_de_nho(ax, nhan)
    a.invert_yaxis()
    luu(fig, ten)


diem6 = pd.DataFrame(kq["ch6"]["diem"]).T
hai_diem(diem6, diem6["R2"].idxmax(), (K7, 2.4), "26")
DU_LIEU["mo_hinh_6"] = diem6.index.tolist()

# chương 7
thi = pd.DataFrame(kq["ch7"]["diem_thi"]).T
SAN = -0.15
fig, ax = plt.subplots(figsize=(K8, 3))
vi = np.arange(len(thi))
ax.barh(vi - 0.19, thi["R2 train"], height=0.36, color=XAM, label="Tập học")
ax.barh(vi + 0.19, thi["R2 test"].clip(lower=SAN), height=0.36, color=[XANH if t >= 0.45 else CAM for t in thi["R2 test"]], label="Tập thi")
for i, (tr, te) in enumerate(zip(thi["R2 train"], thi["R2 test"])):
    ax.text(tr + 0.01, i - 0.19, so(tr, 3), va="center", color=CHU_PHU)
    ax.text(max(te, 0) + 0.01, i + 0.19, f"{so(te, 2).replace('-', '−')} (vượt khỏi trục)" if te < SAN else so(te, 3), va="center", fontweight="bold")
ax.set_yticks(vi, thi.index)
ax.axvline(0, color=CHU_PHU, linewidth=1)
ax.set_xlim(SAN, 0.95)
phay(ax.xaxis)
ax.tick_params(axis="y", length=0)
ax.invert_yaxis()
ax.set_xlabel("R² (xám: tập học, màu: tập thi)")
luu(fig, "27")
DU_LIEU["mo_hinh_thi"] = thi.index.tolist()

X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=1)
ong_bac2 = Pipeline([("scale", StandardScaler()), ("poly", PolynomialFeatures(2, include_bias=False)), ("lr", LinearRegression())])
thi_cuoi, doan = {}, {}
for ten, mh, cot in [("Đơn biến", LinearRegression(), ["exp_years"]), ("Đa biến 23 cột", LinearRegression(), list(X)),
                     ("Pipeline bậc 2", ong_bac2, list(X)), ("Ridge α = 10", Ridge(alpha=kq["ch7"]["alpha"]), list(X))]:
    doan[ten] = mh.fit(X_tr[cot], y_tr).predict(X_te[cot])
    thi_cuoi[ten] = {"R2": r2_score(y_te, doan[ten]), "MSE": mean_squared_error(y_te, doan[ten])}
thi_cuoi = pd.DataFrame(thi_cuoi).T
assert abs(thi_cuoi.loc["Ridge α = 10", "R2"] - kq["ch7"]["ridge_test"]) < 1e-9
hai_diem(thi_cuoi, "Ridge α = 10", (K8, 2.2), "29")
DU_LIEU["thi_cuoi"] = {t: r.to_dict() for t, r in thi_cuoi.iterrows()}

diem_alpha = pd.Series(kq["ch7"]["diem_alpha"])
diem_alpha.index = diem_alpha.index.astype(float)
alpha = kq["ch7"]["alpha"]
fig, ax = plt.subplots(figsize=(K6, 3.3))
ax.semilogx(diem_alpha.index, diem_alpha, "o-", color=XANH, markersize=7, markeredgecolor="white")
ax.plot([alpha], [diem_alpha[alpha]], "o", color="#134a8e", markersize=12, markeredgecolor="white")
ax.annotate(f"α = {alpha}: {so(diem_alpha[alpha], 3)}", (alpha, diem_alpha[alpha]), xytext=(0, 11), textcoords="offset points", ha="center", fontweight="bold")
ax.margins(y=0.18)
ax.set(xlabel="α (trục log)", ylabel="R² trung bình 5 phần")
phay(ax.yaxis, 2)
ax.grid(axis="y")
luu(fig, "22")

doan_ridge = doan["Ridge α = 10"]
fig, ax = plt.subplots(figsize=(K6, 3.3))
ax.scatter(doan_ridge, y_te, s=26, color=XANH, alpha=0.5, linewidths=0)
ax.plot([0, 52], [0, 52], color=CHU, linestyle=DUT, linewidth=1.5)
ax.text(44, 39, "đoán đúng", ha="left", fontweight="bold")
ax.set_xlim(0, 54)
ax.set_ylim(0, 54)
ax.set(xlabel=f"Dự đoán ({DON_VI})", ylabel="Lương thật")
ax.grid(axis="y")
luu(fig, "28")
DU_LIEU["ridge_thi"] = [[round(float(a), 3), round(float(b), 3)] for a, b in zip(doan_ridge, y_te)]

# kết luận
bang_tra = pd.DataFrame(kq["ch7"]["bang_tra"]).T
bang_tra.index = bang_tra.index.astype(int)
fig, ax = plt.subplots(figsize=(K7, 3.9))
ax.fill_between(bang_tra.index, bang_tra["thấp (P10)"], bang_tra["cao (P90)"], color=XANH, alpha=0.15, linewidth=0, label="80% tin nằm trong dải này")
ax.plot(bang_tra.index, bang_tra["công thức"], color=XANH, linewidth=3, label="Công thức đơn biến")
ax.plot(bang_tra.index, bang_tra["trung bình thật"], "o", color=CHU, markersize=7, markeredgecolor="white", label="Trung bình thật")
for i, r in bang_tra.iterrows():
    ax.text(i, r["công thức"] + 2.6, so(r["công thức"], 1), ha="center", fontweight="bold")
ax.set(xlabel="Số năm kinh nghiệm", ylabel=DON_VI)
ax.grid(axis="y")
ax.legend(loc="upper left")
luu(fig, "25")

noi_dung = json.dumps({"khung": KHUNG, "du_lieu": DU_LIEU}, ensure_ascii=False, separators=(",", ":"))
(RA / "khung.js").write_text(f"const HINH = {noi_dung};\n", encoding="utf-8")
for f in RA.glob("*.webp"):
    if f.stem not in KHUNG:
        f.unlink()
tong = sum(f.stat().st_size for f in RA.glob("*.webp"))
print(f"{len(KHUNG)} ảnh, {tong / 1024 / 1024:.1f} MB")
