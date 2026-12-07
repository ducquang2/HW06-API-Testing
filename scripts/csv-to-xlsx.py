# Gộp testcases/*/audited.csv (+ extended.csv nếu có) thành 1 file Excel có sheet Summary.
# Chạy: python scripts/csv-to-xlsx.py  (cần openpyxl)
import csv, glob, os, sys
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(root, "testcases", "20120359_HW06_TestCases.xlsx")
wb = Workbook()
summary = wb.active
summary.title = "Summary"
summary.append(["API", "AI sinh", "VALID", "INVALID", "INCOMPLETE", "Tự thêm (extend)", "Tổng sau audit"])

for d in sorted(glob.glob(os.path.join(root, "testcases", "api*"))):
    name = os.path.basename(d)
    rows = list(csv.DictReader(open(os.path.join(d, "audited.csv"), encoding="utf-8")))
    ext_path = os.path.join(d, "extended.csv")
    ext = list(csv.DictReader(open(ext_path, encoding="utf-8"))) if os.path.exists(ext_path) else []
    count = lambda lab: sum(r["Nhãn"].strip().upper() == lab for r in rows)
    summary.append([name, len(rows), count("VALID"), count("INVALID"), count("INCOMPLETE"), len(ext), len(rows) + len(ext)])
    for title, data in [(name[:31], rows), ((name + "-extend")[:31], ext)]:
        if not data:
            continue
        ws = wb.create_sheet(title)
        ws.append(list(data[0].keys()))
        for r in data:
            ws.append(list(r.values()))
        for c in ws[1]:
            c.font = Font(bold=True)
        for col in ws.columns:
            ws.column_dimensions[col[0].column_letter].width = 22
            for c in col:
                c.alignment = Alignment(wrap_text=True, vertical="top")
        ws.freeze_panes = "B2"

for c in summary[1]:
    c.font = Font(bold=True)
n = summary.max_row
summary.append(["Tổng"] + [f"=SUM({chr(66 + i)}2:{chr(66 + i)}{n})" for i in range(6)])
wb.save(out)
print(out)
