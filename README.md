# HW06 – API Testing

| Mục | Nội dung |
|---|---|
| MSSV | 20120359 |
| Họ tên | Nguyễn Đức Quang (nhóm 09) |
| Repo | https://github.com/ducquang2/HW06-API-Testing |
| SUT | `kqanGit/eshop-sut` commit `7dc3e0d`, chạy `http://localhost:3000` |

| | Pool | API | FR |
|---|---|---|---|
| API1 | A | `PUT /api/users/me` | FR-04 |
| API2 | B | `GET /api/orders/my-orders` | FR-11, FR-10 |
| API3 | C | `POST /api/categories` | FR-14 |

## Bảng tự chấm

| STT | Tiêu chí | Điểm | Tự chấm |
|---|---|---|---|
| 1 | API 1 — full pipeline (generate + audit + extend + execute + bugs) | 30 | 30 |
| 2 | API 2 — full pipeline (same criteria) | 30 | 30 |
| 3 | API 3 — full pipeline (same criteria) | 30 | 30 |
| 4 | Agent Skills (AI-driven test generator) | 10 | 5 |
| | **Tổng** | **100** | **95** |

## Test summary

| Mục | API1 | API2 | API3 | Tổng |
|---|---|---|---|---|
| Generated (AI) | 51 | 50 | 50 | 151 |
| Added (tự thêm) | 7 | 7 | 6 | 20 |
| Executed | 57 | 56 | 55 | 168 (+5 setup, +10 vòng data-driven) |
| Passed | 27 | 43 | 23 | 93 |
| Failed | 30 | 13 | 32 | 75 |

- Số API: 3.
- Assertion: 491 (365 pass, 126 fail). Data-driven phone: 20 assertion, 4 pass, 16 fail.
- Không chạy 3 case: API1-AI-39, API2-AI-10, API3-AI-28 (lý do trong `results/execution-summary.md`).
- Bug: **10 issue mới** (#181–#190) trên `kqanGit/eshop-sut`, cùng 8 nhóm bug đã có issue được tham chiếu.

## Tài liệu

| Nội dung | File |
|---|---|
| Report chính | [`report/HW06_Report.md`](report/HW06_Report.md) |
| AI Audit Report | [`report/AI_Audit_Report.md`](report/AI_Audit_Report.md) |
| AI Critique | [`report/AI_Critique.md`](report/AI_Critique.md) |
| CI/CD Report | [`report/CI_CD_Report.md`](report/CI_CD_Report.md) |
| Bug report | [`report/bugs.md`](report/bugs.md) |
| Test case Excel | [`testcases/20120359_HW06_TestCases.xlsx`](testcases/20120359_HW06_TestCases.xlsx) |
| Kết quả chạy | [`results/execution-summary.md`](results/execution-summary.md) |
| Newman report HTML | [`reports/newman/`](reports/newman/) |
| Pseudocode Agent Skill (không có sơ đồ) | [`skill/`](skill/) |
| Ảnh bằng chứng (Postman, CI, bug, issues) | [`evidence/`](evidence/) |

## Cấu trúc thư mục

```
notes/          hành vi thật của 3 API (curl)
testcases/      ai-generated.csv, audited.csv, extended.csv cho từng API + file Excel
postman/        collection chính, data-driven, CI, environment, script sinh collection (src/)
data/           file CSV cho data-driven
reports/newman/ output CLI + HTML của Newman
results/        tổng hợp kết quả chạy
report/         report chính, AI audit, critique, CI/CD, bug
skill/          pseudocode AI test generator
scripts/        script tái hiện bug, chuyển CSV sang Excel
evidence/       ảnh chụp
.github/        workflow GitHub Actions
```

## Cách chạy

Cần backend EShop chạy ở `http://localhost:3000`.

```
npm ci
npx newman run postman/HW06_20120359.postman_collection.json -e postman/HW06_local.postman_environment.json \
  -r cli,htmlextra --reporter-htmlextra-export reports/newman/HW06_20120359_report.html
npx newman run postman/HW06_20120359_datadriven.postman_collection.json -e postman/HW06_local.postman_environment.json \
  -d data/api1-phone-partitions.csv -r cli,htmlextra --reporter-htmlextra-export reports/newman/HW06_20120359_datadriven_report.html
```
