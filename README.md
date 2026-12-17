# Mức lương IT bao nhiêu là hợp lý?

Đồ án môn Phân tích và Trực quan dữ liệu. Dùng hồi quy tuyến tính để dự đoán lương (triệu VND / tháng) từ 3.469 tin tuyển dụng IT.

Kết quả chính: **lương ≈ 10,59 + 5,53 × số năm kinh nghiệm**, áp dụng cho tin yêu cầu 0 đến 5 năm. Sai số trung bình khi dự đoán tin mới khoảng 5,3 triệu.

## Cài đặt

Cần Python 3.11 trở lên.

```powershell
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

## Chạy

Chạy các notebook theo thứ tự từ 01 đến 07:

```powershell
jupyter nbconvert --to notebook --execute --inplace notebooks/*.ipynb
```

Tạo lại báo cáo và slide từ số liệu trong `reports/so_lieu.json`:

```powershell
python reports/tao_bao_cao.py
python reports/tao_slide.py
powershell -ExecutionPolicy Bypass -File reports/xuat_pdf.ps1
```

Bước cuối cần máy Windows có Word và PowerPoint. Hai lệnh đầu ghi đè `bao_cao.docx` và `slide.pptx`, nên phần nào sửa tay trong hai file đó sẽ mất.

Trang gợi ý lương: mở `app/index.html` bằng trình duyệt.

## Cấu trúc

| Thư mục | Nội dung |
|---|---|
| `data/raw` | File gốc, không sửa |
| `data/interim` | `jobs_flat.csv`, sinh ra khi chạy notebook 01, không commit |
| `data/processed` | `jobs_clean.csv` (3.469 tin), `salary537.csv` (bộ dùng cho mô hình) |
| `notebooks` | 7 notebook, mỗi notebook một chương |
| `src` | Hàm đọc, làm sạch, tạo biến và vẽ |
| `reports` | Báo cáo, slide, hình và số liệu |
| `app` | Trang gợi ý lương và hệ số mô hình |
