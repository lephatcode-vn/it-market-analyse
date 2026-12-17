import json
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


def save_results(chuong, **so_lieu):
    """Ghi số liệu của một chương vào reports/so_lieu.json để báo cáo và slide lấy lại."""
    path = ROOT / "reports" / "so_lieu.json"
    tat_ca = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    tat_ca[chuong] = so_lieu
    noi_dung = json.dumps(dict(sorted(tat_ca.items())), ensure_ascii=False, indent=2, default=float)
    path.write_text(noi_dung + "\n", encoding="utf-8")


def read_results():
    return json.loads((ROOT / "reports" / "so_lieu.json").read_text(encoding="utf-8"))


MO_TA_COT = {
    "site": "Trang đăng tin",
    "job_url": "Đường dẫn tới tin",
    "title": "Tên tin gốc",
    "company": "Tên công ty",
    "location": "Địa điểm ghi trong tin",
    "work_model": "Hình thức làm việc do trang ghi",
    "role_type": "Loại vị trí do trang ghi",
    "salary": "Lương dạng chuỗi, chưa xử lý",
    "posted_at": "Thời điểm đăng dạng tương đối",
    "skills": "Kỹ năng do trang gắn thẻ",
    "description": "Nội dung mô tả công việc",
    "date_posted": "Ngày đăng, có hai định dạng",
    "employment_type": "Loại hợp đồng",
    "experience_months": "Kinh nghiệm tính bằng tháng",
    "is_tech": "Có phải việc công nghệ hay không",
    "tech_confidence": "Độ tin cậy của nhãn is_tech, từ 0 đến 1",
    "experience_level": "Kinh nghiệm hoặc cấp bậc dạng chữ",
    "industries": "Ngành nghề của tin",
    "title_cleaned": "Tên vị trí đã chuẩn hóa",
    "tech_stack": "Danh sách công nghệ trong tin",
    "keywords": "Danh sách từ khóa",
    "title_category": "Nhóm nghề",
    "seniority_category": "Cấp bậc",
    "location_category": "Nhóm địa điểm",
    "work_model_category": "Nhóm hình thức làm việc",
}
