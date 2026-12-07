# HW06 – API Testing (AI-first)

## 1. Thông tin chung

| Mục | Nội dung |
| --- | --- |
| MSSV | 20120359 |
| Họ tên | Nguyễn Đức Quang (nhóm 09) |
| Repo | https://github.com/ducquang2/HW06-API-Testing |
| SUT | EShop backend (fork `kqanGit/eshop-sut`, commit `7dc3e0d`), chạy local `http://localhost:3000` |
| Công cụ | Postman (workspace `HW06-20120359`), Newman 6.2.3 + `newman-reporter-htmlextra` 1.23.1, GitHub Actions |
| AI | Claude Code (Claude Opus 5.5), nhật ký ở [`AI_Audit_Report.md`](AI_Audit_Report.md) |

3 API chọn theo file phân công nhóm (mỗi Pool 1 API, không trùng với Quân và Phúc):

| | Pool | API | FR |
|---|---|---|---|
| API1 | A – Auth / Products / Profile | `PUT /api/users/me` | FR-04 Quản lý hồ sơ |
| API2 | B – Cart / Checkout / Orders | `GET /api/orders/my-orders` | FR-11 Lịch sử đơn (kèm FR-10) |
| API3 | C – Web Admin | `POST /api/categories` | FR-14 Quản lý danh mục |

## 2. Quy trình chung

```
Bước 0: đọc code + curl để biết hành vi thật (notes/sut-endpoints.md)
Bước 1: Generate – AI sinh 4 vòng riêng: Domain → State → Security → Schema
Bước 2: Audit   – gắn nhãn VALID / INVALID / INCOMPLETE, sửa expected
Bước 3: Extend  – tự thêm case AI bỏ sót, chạy thử bằng curl, ghi lý do
Bước 4: Execute – Postman collection + Newman trên localhost, CI GitHub Actions
Bước 5: Bug     – gom case FAIL theo nguyên nhân, log GitHub Issues
```

Mỗi bước có 1 commit riêng (xem `git log`). File test case: `testcases/<api>/ai-generated.csv` → `audited.csv` → `extended.csv`, gộp lại trong `testcases/20120359_HW06_TestCases.xlsx`.

**Quy ước expected** (chốt ở bước audit, dùng cho cả 3 API):

| Tình huống | Expected |
|---|---|
| Không có token, token sai / bị sửa / hết hạn | 401 |
| Token hợp lệ nhưng không đủ quyền (user gọi API admin) | 403 |
| Dữ liệu sai theo FR | 400, và GET lại thấy dữ liệu không đổi |
| Tạo danh mục thành công | 200 hoặc 201 (spec không ghi mã), có `id` số, GET thấy tên mới |
| Tên danh mục trùng | 400 hoặc 409 |
| Thứ tự sắp xếp, giới hạn độ dài | Spec không ghi thì không assert |

Expected lấy theo spec/FR, **không theo code**. Code trả 403 cho token sai thì case vẫn để 401 và ghi là bug. Nếu viết theo code thì case nào cũng pass và không tìm ra bug.

## 3. Kết quả từng API

### 3.1 API1 – `PUT /api/users/me` (FR-04)

**Hành vi thật** (curl, `notes/sut-endpoints.md` mục 3.1): token hợp lệ thì luôn 200 `Profile updated`, không có nhánh 400. Không validate name/phone; chỉ gửi 1 field thì các field còn lại bị ghi NULL; nhận `role` trong body nên user tự nâng thành admin; bỏ qua `email`. `GET /api/users/me` trả cả `password` plaintext.

**Generate** – 51 case, nhật ký Lần 2–5 trong [`AI_Audit_Report.md`](AI_Audit_Report.md):

| Vòng | Prompt tóm tắt | Số case |
|---|---|---|
| 1 Domain | EP + BVA cho name, phone, shipping_address, partial update, body `{}` | 22 (AI-01..22) |
| 2 State | Trạng thái token/phiên và hồ sơ trước/sau update, FR-10 không áp dụng thì ghi rõ | 8 (AI-23..30) |
| 3 Security | SEC-02/04/05/06: JWT, XSS, SQLi, mass assignment role/email, IDOR | 14 (AI-31..44) |
| 4 Schema | Cấu trúc response 200/lỗi, Content-Type, GET sau update | 7 (AI-45..51) |

**Audit** (Lần 14):

| VALID | INVALID | INCOMPLETE | Tổng |
|---|---|---|---|
| 23 | 6 | 22 | 51 |

Lỗi AI điển hình:

| ID | Lỗi |
|---|---|
| API1-AI-04, 18 | Tự đặt giới hạn 255 ký tự cho name, 1000 ký tự cho địa chỉ rồi expect 400. FR-04 không có giới hạn → sửa thành 200 + GET trả đủ |
| API1-AI-19, 22 | Địa chỉ rỗng, body `{}` → 400. FR-04 không nói vậy → sửa thành 200, dữ liệu không đổi |
| API1-AI-39 | Gọi `PUT /api/users/1`, không phải API đang test → bỏ case |
| API1-AI-29 | Kiểm role qua `GET /api/admin/users` (API khác, FR-19) |
| API1-AI-30, 43, 44, 50 | Expected mơ hồ: "401 hoặc 404", "200 (hoặc 400)", "400/415" |
| API1-AI-06, 10..16, 32..34, 42 | Case âm chỉ check status, thiếu GET kiểm dữ liệu không đổi |
| API1-AI-28 | Token hết hạn nhưng không nói cách tạo (token SUT không có `exp`) |

**Extend** – 7 case (`extended.csv`, Lần 17):

| ID | Case | Curl | Vì sao AI bỏ sót |
|---|---|---|---|
| API1-EXT-01 | Gửi `role=admin` → login lại → token mới gọi `GET /api/admin/users` | FAIL | Prompt chỉ xét từng request của 1 endpoint, AI không nối chuỗi nhiều API |
| API1-EXT-02 | `role: "ADMIN"` | FAIL | AI chỉ thử đúng giá trị `"admin"` trong spec, không fuzz |
| API1-EXT-03 | `role: "admin "` | FAIL | Không nghĩ tới vượt filter bằng khoảng trắng |
| API1-EXT-04 | `role: ["admin"]` | FAIL | Có thử sai kiểu cho phone nhưng không áp dụng cho role |
| API1-EXT-05 | Body raw có 2 key `role` | FAIL | AI viết body dạng object nên không biểu diễn được key trùng |
| API1-EXT-06 | `__proto__` chứa `role=admin` | PASS | Prompt chỉ nhắc SEC-01..07, AI không nghĩ tới lỗi riêng của Node.js |
| API1-EXT-07 | Gửi `reset_token` rồi dùng để reset mật khẩu | PASS | Spec không có cột nội bộ như `reset_token`, AI không biết |

**Execute**: 57 case (50 AI + 7 tự thêm), 165 assertion, 119 assertion pass. **27 case PASS, 30 case FAIL**. Case fail chính:
- Không validate: AI-05, 06 (name rỗng), AI-08, 10..16, 26, 42 (phone sai), AI-50 (text/plain vẫn 200).
- Partial update ghi NULL: AI-20, 21, 22.
- Leo quyền qua `role`: AI-29, 35, EXT-01..05.
- Token sai trả 403: AI-28, 32, 33; token của user đã xóa vẫn dùng được: AI-30.
- Lộ password: AI-46, 48; JSON hỏng lộ stack trace: AI-51.

Data-driven (phone, `data/api1-phone-partitions.csv`): 10 vòng, 20 assertion, 4 pass (2 phone hợp lệ), 16 fail (8 phone sai vẫn lưu, trả 200).

**Bug**: mới #181 (partial update ghi NULL), #182 (name rỗng), #183 (403 thay 401), #188 (token không bị thu hồi), #190 (lộ stack trace). Tham chiếu issue cũ #4/#166 (phone), #5/#167 (leo quyền), #176 (password).

**State transitions (FR-10): N/A cho endpoint này** (hồ sơ không có state machine). Phần test thay thế: trạng thái hồ sơ trước/sau update (AI-23..27), trạng thái token/phiên – token hết hạn, token sau khi gửi role, token của user đã bị xóa (AI-28..30), chuỗi user → admin qua PUT + login lại (EXT-01), chuỗi PUT → reset-password (EXT-07).

### 3.2 API2 – `GET /api/orders/my-orders` (FR-11, FR-10)

**Hành vi thật** (`notes/sut-endpoints.md` mục 3.2, 4): trả mảng đơn của chính user (`id, user_id, total_amount, status, shipping_address, created_at`), user chưa có đơn → `[]`. `?user_id=` bị bỏ qua, không lộ đơn người khác qua endpoint này. Đổi trạng thái đơn qua `PUT /api/admin/orders/:id/status` và `PUT /api/orders/:id/cancel`: user hủy được đơn `shipping`, admin chuyển được `canceled → delivered`, API admin đổi status không check role.

**Generate** – 50 case, Lần 6–9:

| Vòng | Prompt tóm tắt | Số case |
|---|---|---|
| 1 Domain | Chia miền theo dữ liệu user (0/1/nhiều đơn, từng status), sai method, query thừa | 14 (AI-01..14) |
| 2 State | FR-10: setup bằng checkout/admin status/cancel, kiểm my-orders sau mỗi bước | 15 (AI-15..29) |
| 3 Security | JWT, user A/B, `?user_id=`, header, SQLi, user gọi API admin | 13 (AI-30..42) |
| 4 Schema | Mảng, 5 field bắt buộc, kiểu, status thuộc 5 giá trị, response lỗi | 8 (AI-43..50) |

**Audit** (Lần 15):

| VALID | INVALID | INCOMPLETE | Tổng |
|---|---|---|---|
| 43 | 1 | 6 | 50 |

| ID | Lỗi |
|---|---|
| API2-AI-10 | Assert sort theo `created_at` giảm dần, spec không quy định → INVALID, không chạy |
| API2-AI-11..13 | Sai method: "404 hoặc 405" → chốt 404 (Express không có route) |
| API2-AI-41 | Ý đúng (user gọi API admin → 403) nhưng setup `pending → delivered` vốn đã bị 400, không bắt được lỗi thiếu check role → đổi sang `confirmed` |
| API2-AI-42 | Bước setup ghi "403/404" |
| API2-AI-32 | Token hết hạn không có cách tạo |
| API2-AI-1/48, 4/15 | Nhiều case trùng ý nhau |

**Extend** – 7 case (Lần 18):

| ID | Case | Curl | Vì sao AI bỏ sót |
|---|---|---|---|
| API2-EXT-01 | Chuỗi pending → confirmed → shipping → user hủy → admin delivered, kiểm từng bước | FAIL | AI mỗi case chỉ 1 bước chuyển; 2 bug che nhau nên trạng thái cuối nhìn đúng |
| API2-EXT-02 | Admin xác nhận và user hủy cùng lúc | FAIL | AI test tuần tự, không nghĩ tới 2 actor song song (race condition) |
| API2-EXT-03 | Checkout body `{}` tạo đơn null trong my-orders | FAIL | AI coi checkout chỉ là bước setup với body đẹp |
| API2-EXT-04 | `shipping_address` chứa XSS trả qua my-orders | PASS (mức API) | my-orders chỉ đọc nên AI không nghĩ nó là đường trả payload |
| API2-EXT-05 | Đơn của A đọc được qua `GET /api/orders/:id` không cần token | FAIL | AI chỉ kiểm IDOR trên my-orders, không nhìn endpoint "anh em" |
| API2-EXT-06 | User bị xóa vẫn dùng token cũ | FAIL | AI coi token hợp lệ = chữ ký đúng, không xét trạng thái tài khoản |
| API2-EXT-07 | Reset mật khẩu xong token cũ vẫn dùng được | FAIL | Luồng reset password thuộc FR khác, AI test my-orders độc lập |

**Execute**: 56 case (49 AI + 7 tự thêm), 147 assertion, 125 pass. **43 case PASS, 13 case FAIL**: AI-16 (checkout nhận `total_amount` của client), AI-22 (hủy đơn shipping), AI-25 (canceled → delivered), AI-31..33 (403 thay 401), AI-41 (user đổi status đơn), EXT-01, 02, 03, 05, 06, 07.

**Bug**: mới #183, #184, #185, #186, #187, #188, #189. Tham chiếu #34/#35 (checkout).

**State transitions (FR-10)** – test thật qua my-orders:

| Chuyển | Case | Kết quả |
|---|---|---|
| ∅ → pending (checkout) | AI-15 | PASS |
| pending → confirmed → shipping → delivered | AI-17..19 | PASS |
| User hủy pending / confirmed | AI-20, 21 | PASS |
| User hủy shipping (FR-10 cấm) | AI-22, EXT-01 | **FAIL** – SUT cho hủy (#184) |
| Hủy đơn delivered, hủy lại đơn canceled | AI-23, 24 | PASS (bị chặn) |
| Admin canceled → delivered | AI-25 | **FAIL** – SUT cho chuyển (#185) |
| delivered → pending, nhảy cóc pending → delivered/shipping, status lạ | AI-26..29 | PASS (400) |
| User gọi API admin đổi status | AI-41 | **FAIL** (#186) |
| Admin và user đổi cùng lúc | EXT-02 | **FAIL** (#189) |

### 3.3 API3 – `POST /api/categories` (FR-14)

**Hành vi thật** (`notes/sut-endpoints.md` mục 3.3): body `{name}`, trả 200 `{"message":"Category created","id":...}`. Không check admin (user thường tạo được), tên rỗng / khoảng trắng / thiếu / trùng đều tạo được (bảng không có `NOT NULL`, `UNIQUE`). JSON hỏng → 400 kèm trang HTML lộ stack trace.

**Generate** – 50 case, Lần 10–13:

| Vòng | Prompt tóm tắt | Số case |
|---|---|---|
| 1 Domain | Lớp giá trị của `name`: hợp lệ, trùng, rỗng, khoảng trắng, thiếu, sai kiểu, dài, tiếng Việt, body không phải JSON | 21 (AI-01..21) |
| 2 State | Vòng đời danh mục (tạo/sửa/xóa rồi tạo lại) và đổi phiên admin/user | 8 (AI-22..29) |
| 3 Security | JWT, user thường gọi (SEC-03), XSS, SQLi, field thừa | 14 (AI-30..43) |
| 4 Schema | Response tạo thành công/lỗi, Content-Type, GET `/api/categories` | 7 (AI-44..50) |

**Audit** (Lần 16):

| VALID | INVALID | INCOMPLETE | Tổng |
|---|---|---|---|
| 22 | 8 | 20 | 50 |

| ID | Lỗi |
|---|---|
| API3-AI-17, 18, 19 | Giới hạn 255 ký tự lấy từ FR-15 (sản phẩm) áp cho danh mục, FR-14 không có |
| API3-AI-05 | Cột status ghi 409 nhưng assertion ghi "400 hoặc 409" |
| API3-AI-06, 09 | Tự đặt luật trùng không phân biệt hoa/thường, tự trim tên |
| API3-AI-37, 43 | Header `X-Role` và field `created_at` không có trong spec |
| API3-AI-22..25 | Dùng tên "Laptop" đã có trong seed, đụng luật tên trùng |
| API3-AI-28 | Token admin rồi bị hạ quyền → 403; theo FR-12 token cũ vẫn ghi role admin → INVALID, không chạy |
| API3-AI-01..04 | Chỉ ghi 201, thiếu GET kiểm danh mục đã được tạo |

**Extend** – 6 case (Lần 19):

| ID | Case | Curl | Vì sao AI bỏ sót |
|---|---|---|---|
| API3-EXT-01 | User thường chạy trọn POST → PUT → DELETE danh mục | FAIL | AI chỉ test POST đơn lẻ, không ghép vòng CRUD |
| API3-EXT-02 | POST thiếu name → GET trả `name: null` phá schema | FAIL | AI tách phía ghi (AI-10..13) và phía đọc (AI-49) thành 2 nhóm rời |
| API3-EXT-03 | Content-Type form-urlencoded → 500 lộ stack trace | FAIL | AI chỉ thử text/plain và JSON hỏng |
| API3-EXT-04 | Xóa danh mục còn sản phẩm → sản phẩm mồ côi | FAIL | Không bắc cầu sang API sản phẩm (FR-15) |
| API3-EXT-05 | Gửi 20 POST liên tiếp | Ghi nhận (không có 429) | Rate limit là yêu cầu phi chức năng, không có trong FR/SEC |
| API3-EXT-06 | Tự nâng role qua `PUT /api/users/me` rồi tạo danh mục | FAIL | AI chỉ giả quyền trong 1 request, không nối SEC-06 với FR-12 |

**Execute**: 55 case (49 AI + 6 tự thêm), 173 assertion, 115 pass. **23 case PASS, 32 case FAIL**:
- Không check admin: AI-27, 34..37, 48, EXT-01, EXT-06.
- Không validate tên: AI-07, 08, 10..16, 26, 46, EXT-02; trùng tên: AI-05, 23.
- 403 thay 401: AI-29, 31, 32. Lộ stack trace: AI-20, 21, EXT-03.
- Khác: AI-44 (response không có `name`), AI-49 (GET có phần tử `name: null` do các case trên tạo ra), EXT-04, EXT-05.

**Bug**: mới #183, #190. Còn lại đã có issue: #46/#171, #47, #48/#172/#173, #49, #5/#167.

**State transitions (FR-10): N/A cho endpoint này** (danh mục không có state machine đơn hàng). Phần test thay thế: vòng đời danh mục – tạo xong GET thấy, tạo lại cùng tên, xóa/đổi tên rồi tạo lại, tạo lỗi không đổi danh sách (AI-22..26); đổi phiên admin → user, token hết hạn (AI-27, 29); vòng CRUD của user thường (EXT-01), xóa danh mục còn sản phẩm (EXT-04), user → admin qua API khác (EXT-06).

## 4. Tính năng Postman đã dùng

| Tính năng | Dùng ở đâu | Bằng chứng |
|---|---|---|
| Workspace | Workspace `HW06-20120359` | `evidence/postman/runner-main.png` |
| Collection + folder lồng | 3 collection: chính (`HW06_20120359`), data-driven, CI. Folder `API → Domain/State/Security/Schema/Extended` | `postman/*.postman_collection.json` |
| Environment | `HW06 local (20120359)`: `baseUrl`, `studentId`, `adminToken`, `userToken`, `userBToken`… | `postman/HW06_local.postman_environment.json` |
| Biến | Environment (token, `runId` set trong Setup bằng `pm.environment.set`), biến local `pm.variables` (`caseToken`, `catCount`…), biến động `{{$timestamp}}` để tạo email user mới | `postman/src/cases.js` |
| Pre-request script cấp collection | Gắn header `X-Student-Id` + `console.log` | `evidence/postman/collection-prerequest.png` |
| Pre-request script từng request | `pm.sendRequest` tạo user riêng, tạo đơn, đổi trạng thái đơn trước khi gọi API test | `postman/src/build.js`, `cases.js` |
| Test script | `pm.test` + chai `pm.expect`, `pm.response.to.have.jsonSchema` (ajv), 1 chỗ dùng `tv4.validate` | `postman/src/cases.js` |
| Collection Runner | Chạy collection chính: 491 assertion, 365 pass, 126 fail (giống Newman) | `evidence/postman/runner-main.png` |
| Runner với data file | `data/api1-phone-partitions.csv` làm Iteration data (Datasets), 10 vòng | `evidence/postman/runner-datadriven-data.png`, `runner-datadriven.png` |
| Console | Xem log `X-Student-Id` và request/response | `evidence/postman/console-x-student-id.png` |
| Newman CLI + htmlextra | Chạy lại trên terminal, xuất report HTML | `reports/newman/` |
| Tích hợp CI | Newman trong GitHub Actions | `.github/workflows/api-tests.yml` |

Không dùng:
- **Monitor**: Monitor chạy trên Postman Cloud, không gọi được `localhost:3000` của máy em.
- **Mock server**: bài test SUT thật, không cần giả lập response.

## 5. Thực thi và bằng chứng anti-cheat

Lệnh chạy (chi tiết ở [`results/execution-summary.md`](../results/execution-summary.md)):

```
npx newman run postman/HW06_20120359.postman_collection.json -e postman/HW06_local.postman_environment.json \
  -r cli,htmlextra --reporter-htmlextra-export reports/newman/HW06_20120359_report.html
```

| Nhóm | Case | Assertion | Assertion pass | Case PASS | Case FAIL |
|---|---|---|---|---|---|
| Setup | 5 | 6 | 6 | 5 | 0 |
| API1 | 57 | 165 | 119 | 27 | 30 |
| API2 | 56 | 147 | 125 | 43 | 13 |
| API3 | 55 | 173 | 115 | 23 | 32 |
| **Tổng** | **173** | **491** | **365** | **98** | **75** |

Bảng Newman ghi 555 request vì đếm cả các `pm.sendRequest` trong script; số request chính là 173 (168 case + 5 setup). Chạy 2 lần liên tiếp cho kết quả giống nhau, Postman Runner cũng ra 491 / 365 / 126.

Không đưa vào collection: API1-AI-39 (gọi sai API), API2-AI-10 (sort, INVALID), API3-AI-28 (INVALID).

**Header `X-Student-Id`** – console Postman:

![Console X-Student-Id](../evidence/postman/console-x-student-id.png)

**Host Newman**: mọi request trong `reports/newman/HW06_20120359_cli.txt` đều tới `http://localhost:3000`.

Report HTML: [`HW06_20120359_report.html`](../reports/newman/HW06_20120359_report.html), [`HW06_20120359_datadriven_report.html`](../reports/newman/HW06_20120359_datadriven_report.html).

![Collection Runner](../evidence/postman/runner-main.png)

## 6. CI/CD

Workflow `.github/workflows/api-tests.yml`: checkout SUT đúng commit `7dc3e0d`, chạy backend, chờ server lên rồi chạy Newman. Collection chính có 75 case FAIL vì bug thật nên CI chạy collection lọc theo `postman/ci-cases.txt` (Setup + 93 case đang PASS), expected giữ nguyên theo spec.

| Mẫu | Commit | Run | Kết quả |
|---|---|---|---|
| Tất cả pass | [`37d802d`](https://github.com/ducquang2/HW06-API-Testing/commit/37d802d) | [47882671036](https://github.com/ducquang2/HW06-API-Testing/actions/runs/47882671036) | 268/268 assertion pass |
| 1 case fail | [`369aae3`](https://github.com/ducquang2/HW06-API-Testing/commit/369aae3) | [47882805662](https://github.com/ducquang2/HW06-API-Testing/actions/runs/47882805662) | 1 fail: API1-AI-35 (leo quyền) |
| Trả xanh | [`116ca1a`](https://github.com/ducquang2/HW06-API-Testing/commit/116ca1a) | [47882980577](https://github.com/ducquang2/HW06-API-Testing/actions/runs/47882980577) | Bỏ lại API1-AI-35 |

Chi tiết và ảnh: [`CI_CD_Report.md`](CI_CD_Report.md).

## 7. Bug report

10 issue mới trên `kqanGit/eshop-sut` (nhãn `Quang`, `HW06`), mỗi issue có ảnh tái hiện ở `evidence/bugs/`:

| Issue | API | Mức độ | Tóm tắt | AI có phát hiện? |
|---|---|---|---|---|
| [#181](https://github.com/kqanGit/eshop-sut/issues/181) | API1 | High | Partial update ghi NULL các field không gửi | Có case, audit sửa expected |
| [#182](https://github.com/kqanGit/eshop-sut/issues/182) | API1 | Medium | Nhận họ tên rỗng / toàn khoảng trắng | Có |
| [#183](https://github.com/kqanGit/eshop-sut/issues/183) | Cả 3 | Low | Token sai/hết hạn/bị sửa trả 403 thay vì 401 | Có |
| [#184](https://github.com/kqanGit/eshop-sut/issues/184) | API2 | High | User hủy được đơn đang shipping | Có |
| [#185](https://github.com/kqanGit/eshop-sut/issues/185) | API2 | High | Admin chuyển canceled → delivered | Có |
| [#186](https://github.com/kqanGit/eshop-sut/issues/186) | API2 | Critical | API admin đổi status đơn không check role | Có case, setup sai, audit sửa |
| [#187](https://github.com/kqanGit/eshop-sut/issues/187) | API2 | Critical | `GET /api/orders/:id` không cần đăng nhập | **Bỏ sót** (EXT-05) |
| [#188](https://github.com/kqanGit/eshop-sut/issues/188) | API1, API2 | Medium | Token cũ vẫn dùng được sau khi xóa tài khoản / reset mật khẩu | **Bỏ sót** (EXT-06, 07) |
| [#189](https://github.com/kqanGit/eshop-sut/issues/189) | API2 | Medium | Admin xác nhận và user hủy cùng lúc, cả hai 200 | **Bỏ sót** (EXT-02) |
| [#190](https://github.com/kqanGit/eshop-sut/issues/190) | API1, API3 | Medium | Body sai định dạng trả HTML lộ stack trace | Một phần (form-urlencoded là EXT-03) |

8 nhóm bug đã có issue từ trước chỉ tham chiếu, không log trùng. Chi tiết: [`bugs.md`](bugs.md), ảnh trang Issues: `evidence/issues/github-issues.png`.

## 8. Agent Skill – AI test generator

Thiết kế dựa đúng quy trình em đã làm, gồm 7 thành phần:

| Thành phần | Việc |
|---|---|
| Spec Parser | Cắt phần spec, FR, SEC của 1 endpoint |
| Prompt Builder | Tạo prompt cho 4 vòng Domain / State / Security / Schema, kèm luật (expected theo spec, 1 mã status, 401/403/400) và danh sách lỗi AI đã gặp |
| LLM Generator + Validator | Sinh từng vòng, validator bắt lỗi (expected "A hoặc B", giới hạn tự bịa, test sai API, case âm thiếu GET), cho AI sửa tối đa 3 lần |
| Human Review | Người gắn nhãn, sửa, thêm case; lỗi lặp lại ghi vào `known-ai-errors.md` cho lần sau |
| Collection Builder | Sinh Postman collection có Setup, pre-request `X-Student-Id`, assertion |
| Runner | Newman trên localhost, case PASS đưa vào CI, case FAIL thành ứng viên bug |

Pseudocode: [`skill/pseudocode.md`](../skill/pseudocode.md).

Sơ đồ: `skill/diagram.png` (sinh viên tự vẽ).

![Sơ đồ AI test generator](../skill/diagram.png)

## 9. Test summary

| Mục | Số |
|---|---|
| Số API | 3 |
| Test case AI sinh | 151 (API1 51, API2 50, API3 50) |
| Nhãn audit (VALID / INVALID / INCOMPLETE) | 88 / 15 / 48 |
| Test case tự thêm | 20 (API1 7, API2 7, API3 6) |
| Test case chạy | 168 (+5 setup, +10 vòng data-driven) |
| PASS | 93 (API1 27, API2 43, API3 23) |
| FAIL | 75 (API1 30, API2 13, API3 32) |
| Assertion | 491 (365 pass, 126 fail) |
| Bug mới (GitHub Issues) | 10 (#181–#190) |

## 10. Hạn chế

- CI chỉ chạy 93 case đang PASS (regression). 75 case FAIL do bug thật nên không đưa vào, nếu không pipeline luôn đỏ.
- SUT cấp JWT không có `exp` nên không tạo được token hết hạn thật. Em dùng token có `exp` đã qua nhưng ký bằng khóa ngẫu nhiên, thực chất là "hết hạn + sai chữ ký" (API1-AI-28, API2-AI-32, API3-AI-29).
- Ở bước dựng collection, subagent bị dừng giữa chừng khi đang viết phần case bảo mật (SQLi/XSS/JWT); phần còn lại làm tiếp trong phiên chính.
- Dữ liệu test tích lũy trên DB local (user, đơn, danh mục). Collection tự tạo user mới và gắn `runId` vào tên nên chạy lại được, nhưng số danh mục cứ tăng; restart backend thì DB bị seed lại.
- Một số bug (race condition EXT-02, rate limit EXT-05) phụ thuộc thời điểm gửi request, chỉ tái hiện được trên máy local.

## 11. Phụ lục: AI Audit Report

Xem [`report/AI_Audit_Report.md`](AI_Audit_Report.md) (bản PDF đính kèm cuối report).
