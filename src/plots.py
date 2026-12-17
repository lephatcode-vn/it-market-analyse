from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path

import matplotlib.pyplot as plt
import seaborn as sns
from matplotlib.colors import LinearSegmentedColormap

ROOT = Path(__file__).resolve().parents[1]
FIG_DIR = ROOT / "reports" / "figures"

XANH = "#257de0"
CAM = "#f47230"
NGOC = "#00b894"
XANH_NHAT = "#9dc8f7"
XAM = "#c4c4c4"
CHU = "#191919"
CHU_PHU = "#666666"
LUOI = "#e6e6e6"

THANG_XANH = LinearSegmentedColormap.from_list("xanh", ["#cce3fd", XANH, "#0e3d7e"])
THANG_LECH = LinearSegmentedColormap.from_list("lech", ["#ec4647", "#efefef", XANH])

DON_VI = "triệu VND / tháng"


def setup_style():
    sns.set_theme(style="white")
    plt.rcParams.update({
        "font.family": ["Arial", "Segoe UI", "DejaVu Sans"],
        "font.size": 11,
        "figure.figsize": (8, 4.8),
        "figure.dpi": 100,
        "savefig.dpi": 150,
        "axes.titlesize": 13,
        "axes.titleweight": "bold",
        "axes.titlelocation": "left",
        "axes.titlepad": 12,
        "axes.labelcolor": CHU_PHU,
        "axes.edgecolor": XAM,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "axes.axisbelow": True,
        "text.color": CHU,
        "xtick.color": CHU_PHU,
        "ytick.color": CHU_PHU,
        "grid.color": LUOI,
        "grid.linewidth": 0.8,
        "lines.linewidth": 2,
        "legend.frameon": False,
    })


def save_fig(name, fig=None):
    FIG_DIR.mkdir(parents=True, exist_ok=True)
    fig = fig or plt.gcf()
    fig.savefig(FIG_DIR / f"{name}.png", bbox_inches="tight", facecolor="white")


def so(x, le=0):
    """Viết số kiểu Việt Nam: 3469 -> 3.469, 0.545 -> 0,545."""
    # format mặc định làm tròn 27,25 thành 27,2
    x = Decimal(str(round(float(x), 9))).quantize(Decimal(1).scaleb(-le), ROUND_HALF_UP)
    return f"{x:,}".replace(",", "_").replace(".", ",").replace("_", ".")


def bar_ngang(series, title, xlabel, le=0, colors=XANH, figsize=None, ax=None, ngang=0.62):
    if ax is None:
        _, ax = plt.subplots(figsize=figsize or (8, 0.42 * len(series) + 1.5))
    bars = ax.barh([str(i) for i in series.index], series.values, height=ngang, color=colors)
    ax.bar_label(bars, labels=[so(v, le) for v in series.values], padding=4, color=CHU)
    ax.invert_yaxis()
    ax.margins(x=0.12)
    ax.set(title=title, xlabel=xlabel)
    ax.tick_params(axis="y", length=0)
    return ax


def thac_nuoc(buoc, title, figsize=(9, 4.8)):
    """buoc: danh sách (tên, giá trị, là_mốc). Mốc là số còn lại, không phải mốc là số bị trừ."""
    _, ax = plt.subplots(figsize=figsize)
    con_lai = 0
    for i, (_, gia_tri, la_moc) in enumerate(buoc):
        if la_moc:
            con_lai = gia_tri
            ax.bar(i, gia_tri, width=0.6, color=XANH)
            ax.text(i, gia_tri, so(gia_tri), ha="center", va="bottom", fontweight="bold")
        else:
            ax.bar(i, gia_tri, bottom=con_lai - gia_tri, width=0.6, color=XAM)
            ax.text(i, con_lai, f"−{so(gia_tri)}", ha="center", va="bottom")
            con_lai -= gia_tri
    ax.set_xticks(range(len(buoc)), [b[0] for b in buoc])
    ax.set(title=title, ylabel="Số tin")
    ax.yaxis.set_major_formatter(lambda v, _: so(v))
    ax.grid(axis="y")
    return ax


def box_nhom(df, cot, thu_tu, title, xlabel, figsize=(9, 4.8)):
    dem = df[cot].value_counts()
    _, ax = plt.subplots(figsize=figsize)
    sns.boxplot(data=df, x=cot, y="salary_mid", order=thu_tu, ax=ax, width=0.5, color=XANH_NHAT,
                linecolor="#1757ac", linewidth=1.2, fliersize=3)
    ax.set_xticks(range(len(thu_tu)), [f"{t}\n(n = {dem[t]})" for t in thu_tu])
    ax.set(title=title, xlabel=xlabel, ylabel=f"Lương ({DON_VI})")
    ax.grid(axis="y")
    return ax


setup_style()
