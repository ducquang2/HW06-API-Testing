# AI Audit Report – Quang (20120359), nhóm 09

I use AI tools for the following tasks

### Lần 1 – Bước 0: đọc SUT, xác minh 3 endpoint
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-07 23:38
- Mục đích: Hiểu hành vi thật của 3 API được giao trước khi thiết kế test case, biết cách lấy token, cách đổi trạng thái đơn để test FR-10, và tránh log trùng bug đã có.
- Prompt của tôi: "Đọc code backend EShop và api_specification, xác minh bằng curl 3 API PUT /api/users/me, GET /api/orders/my-orders, POST /api/categories, ghi lại hành vi thật, cách đổi trạng thái đơn để test FR-10, và các issue đã có để tránh log trùng."
- Output của AI (tóm tắt): File `notes/sut-endpoints.md` gồm: cách lấy token và các user test riêng (quang_hw06_a/b/c); hành vi middleware auth (không token → 401, token sai → 403); bảng 3 API với request mẫu và status/body thật; cách tạo đơn và đổi trạng thái qua `PUT /api/admin/orders/:id/status` + `PUT /api/orders/:id/cancel`; 15 điểm code lệch spec có dẫn dòng code (nâng role qua PUT /users/me, partial update ghi NULL, không validate phone/name, POST /categories không check admin và nhận tên rỗng/trùng, user hủy được đơn shipping, canceled → delivered...); danh sách issue đã có trên kqanGit/eshop-sut liên quan FR-04, FR-11, FR-14.
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 2 – Bước 1 (API 1, vòng 1): domain partitions cho PUT /api/users/me
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-07 23:41
- Mục đích: Sinh test case phân hoạch miền dữ liệu cho các tham số của PUT /api/users/me (FR-04) từ tài liệu spec.
- Prompt của tôi: "Đây là spec PUT /api/users/me (FR-04) trong api_specification.md, README và đề HW06 mục C. Sinh test case domain partition cho name, phone, shipping_address và các trường hợp thiếu field / partial update / body rỗng, dùng EP + BVA. Expected theo đúng spec chứ không theo code, xuất theo cột ID, Precondition, Method, Endpoint, Headers, Body, Expected status, Expected response."
- Output của AI (tóm tắt): 22 case API1-AI-01 → API1-AI-22 trong `testcases/api1-users-me/ai-generated.csv`: name (1 ký tự, 255/256 ký tự, rỗng, toàn khoảng trắng, tiếng Việt có dấu, null), phone (10/11 số hợp lệ, 9/12 số, không bắt đầu bằng 0, có chữ, rỗng, +84, kiểu number), shipping_address (255, 1000 ký tự, rỗng), partial update chỉ phone / thiếu name (field còn lại giữ nguyên), body `{}` → 400.
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 3 – Bước 1 (API 1, vòng 2): state transitions cho PUT /api/users/me
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-07 23:41
- Mục đích: Sinh test case chuyển trạng thái (phiên/token và hồ sơ) cho endpoint không có trạng thái đơn hàng.
- Prompt của tôi: "Tiếp theo xét state transition cho API này. Nó không có trạng thái đơn hàng nên bạn xét trạng thái token/phiên và trạng thái hồ sơ trước/sau khi update: GET /users/me có phản ánh thay đổi không, update nhiều lần liên tiếp, token cũ sau khi thử đổi role. Phần nào không áp dụng thì ghi rõ."
- Output của AI (tóm tắt): 8 case API1-AI-23 → API1-AI-30: GET trước/sau update, update 2 lần liên tiếp (last write wins), gửi lại body cũ (idempotent), update lỗi không làm đổi dữ liệu, login lại thấy thông tin mới, token hết hạn → 401, token cũ sau khi gửi role=admin vẫn bị 403 ở API admin, token của user đã bị xóa → 401. Ghi chú: state machine đơn hàng (FR-10) N/A cho endpoint này.
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 4 – Bước 1 (API 1, vòng 3): security cho PUT /api/users/me
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-07 23:41
- Mục đích: Sinh test case bảo mật theo SEC-02, SEC-04, SEC-05, SEC-06 và IDOR.
- Prompt của tôi: "Giờ sinh case security theo SEC-02, SEC-04, SEC-05, SEC-06 trong README: thiếu/sai JWT, XSS, SQLi, mass assignment role/email, IDOR sửa hồ sơ người khác."
- Output của AI (tóm tắt): 14 case API1-AI-31 → API1-AI-44: không token / token sai / token bị sửa payload / thiếu "Bearer" → 401; mass assignment role, email, password (phải bị bỏ qua); IDOR gửi `id` của admin trong body và gọi `PUT /api/users/1`; SQLi ở name, shipping_address, phone; XSS ở name và shipping_address.
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 5 – Bước 1 (API 1, vòng 4): schema validation cho PUT /api/users/me
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-07 23:41
- Mục đích: Sinh test case kiểm tra cấu trúc response và request, gộp toàn bộ case vào CSV.
- Prompt của tôi: "Cuối cùng là schema validation: kiểm tra cấu trúc response 200 và các response lỗi, Content-Type, kiểu dữ liệu, và GET /api/users/me sau khi update. Gộp hết vào một file CSV, ID dạng API1-AI-xx."
- Output của AI (tóm tắt): 7 case API1-AI-45 → API1-AI-51: cấu trúc body 200/400/401 (JSON, có message/error, không lộ password/stack trace), schema GET /users/me sau update (id, name, email, phone, shipping_address, role, không có password), phone giữ kiểu string, Content-Type text/plain, JSON sai cú pháp → 400. Tổng file: 51 case.
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 6 – Bước 1 (API 2, vòng 1): domain partitions cho GET /api/orders/my-orders
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-07 23:44
- Mục đích: Sinh test case phân hoạch miền cho API xem lịch sử đơn hàng (FR-11) từ spec, dù API không có body/param.
- Prompt của tôi: "Chuyển qua API 2 là GET /api/orders/my-orders (FR-11). API này không có body nên mình chia miền theo dữ liệu của user: chưa có đơn, có 1 đơn, nhiều đơn, đơn đang ở từng trạng thái, thứ tự trả về. Thêm mấy case gọi sai method POST/PUT/DELETE và gắn query param linh tinh nữa. Cột giữ y như file CSV API 1."
- Output của AI (tóm tắt): 14 case API2-AI-01 → API2-AI-14 trong `testcases/api2-my-orders/ai-generated.csv`: user 0 đơn → `[]`, 1 đơn, 3 đơn; đơn ở từng status pending/confirmed/shipping/delivered/canceled và user có đủ 5 status; sắp xếp created_at giảm dần; POST/PUT/DELETE → 404 hoặc 405; query param thừa bị bỏ qua.
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 7 – Bước 1 (API 2, vòng 2): state transitions FR-10 qua my-orders
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-07 23:44
- Mục đích: Dùng my-orders làm điểm kiểm tra cho state machine đơn hàng FR-10 (setup bằng checkout, API admin đổi status và API hủy đơn).
- Prompt của tôi: "Vòng này làm state machine FR-10 nha. Setup bằng POST /api/checkout, PUT /api/admin/orders/:id/status và PUT /api/orders/:id/cancel trong spec, xong gọi my-orders xem status có đúng không. Có cả đường đi hợp lệ pending → confirmed → shipping → delivered, hủy lúc pending/confirmed, và mấy trường hợp phải bị chặn như hủy khi đang shipping, canceled → delivered, nhảy cóc."
- Output của AI (tóm tắt): 15 case API2-AI-15 → API2-AI-29: checkout → đơn pending xuất hiện; total_amount do backend tính (FR-08); admin đổi từng bước pending → confirmed → shipping → delivered; user hủy đơn pending/confirmed; hủy đơn shipping, delivered, hủy lại đơn canceled bị từ chối; admin chuyển canceled → delivered, delivered → pending, nhảy cóc pending → delivered/shipping, status lạ "refunded" bị từ chối và my-orders giữ nguyên status cũ.
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 8 – Bước 1 (API 2, vòng 3): security cho GET /api/orders/my-orders
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-07 23:44
- Mục đích: Sinh test case bảo mật theo SEC-02, SEC-03, SEC-05 và tách dữ liệu giữa các user (IDOR).
- Prompt của tôi: "Tới phần bảo mật. Mình cần case về JWT (không có, sai, hết hạn, bị sửa), user A với user B có bị lẫn đơn không, thử nhét ?user_id= hay header để xem đơn người khác, SQLi qua query, rồi admin token gọi my-orders thì sao, user thường gọi API admin đổi status đơn của mình thì sao."
- Output của AI (tóm tắt): 13 case API2-AI-30 → API2-AI-42: không token / token sai / hết hạn / bị sửa payload / thiếu "Bearer" → 401; user A và user B chỉ thấy đơn của mình; `?user_id=` và header `X-User-Id` của user B bị bỏ qua; SQLi `?user_id=1 OR 1=1`; admin token gọi my-orders chỉ thấy đơn của admin; user thường gọi API admin đổi status bị 403; user A hủy đơn của user B bị chặn.
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 9 – Bước 1 (API 2, vòng 4): schema validation cho GET /api/orders/my-orders
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-07 23:44
- Mục đích: Sinh test case kiểm tra cấu trúc response 200 và response lỗi, gộp toàn bộ case API 2 vào CSV.
- Prompt của tôi: "Cuối là kiểm schema response: phải là mảng, mỗi đơn có id, total_amount, status, shipping_address, created_at, đúng kiểu, status nằm trong 5 giá trị của spec, không lộ dữ liệu người khác, và response lỗi trông thế nào. Gom chung vào file CSV của API 2, ID đánh API2-AI-xx."
- Output của AI (tóm tắt): 8 case API2-AI-43 → API2-AI-50: Content-Type JSON và body là array; đủ 5 field bắt buộc; kiểu dữ liệu từng field; status thuộc tập 5 giá trị; không có password/token/dữ liệu user khác; user chưa có đơn trả `[]` chứ không phải null; body 401 không lộ stack trace; dữ liệu khớp với GET /api/orders/:id. Tổng file: 50 case.
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 10 – Bước 1 (API 3, vòng 1): domain partitions cho POST /api/categories
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-07 23:47
- Mục đích: Sinh test case phân hoạch miền cho field `name` và body của API tạo danh mục (FR-14, Web Admin) từ tài liệu spec.
- Prompt của tôi: "Giờ làm API 3 là POST /api/categories (FR-14, chỉ admin). Bạn liệt kê giúp mình các lớp giá trị cho field name: tên bình thường, tên đã tồn tại, chuỗi rỗng, toàn dấu cách, không gửi key name, name là số/null/true/mảng/object, dài 255 với 256 trở lên, tiếng Việt có dấu, ký tự đặc biệt, có dấu cách ở đầu cuối. Thêm body {} và body không phải JSON. Expected lấy theo FR-14 với spec, file CSV cùng cột với 2 API trước."
- Output của AI (tóm tắt): 21 case API3-AI-01 → API3-AI-21 trong `testcases/api3-categories/ai-generated.csv`: tên hợp lệ, 1 ký tự, tiếng Việt có dấu, ký tự đặc biệt → 201; trùng tên và trùng khác hoa/thường → 409; rỗng, toàn khoảng trắng, thiếu key, `{}`, số 123, null, boolean, mảng, object → 400; 255 ký tự → 201, 256 và 1000 ký tự → 400; khoảng trắng đầu/cuối được trim; body text/plain và JSON sai cú pháp → 400.
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 11 – Bước 1 (API 3, vòng 2): state transitions cho POST /api/categories
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-07 23:47
- Mục đích: Sinh test case theo vòng đời danh mục và trạng thái phiên/token của admin.
- Prompt của tôi: "Qua state transition của danh mục: tạo xong thì GET /api/categories phải thấy, tạo lại tên đó thì bị chặn, sửa tên hoặc xóa rồi tạo lại tên cũ được không. Thêm phần đổi phiên: đang dùng token admin rồi đổi sang token user, với token cấp lúc còn là admin nhưng sau đó bị hạ quyền. FR-10 không dính tới API này thì ghi N/A thôi."
- Output của AI (tóm tắt): 8 case API3-AI-22 → API3-AI-29: tạo xong GET thấy danh mục; tạo lại cùng tên → 409 và chỉ còn 1 bản ghi; xóa rồi tạo lại → 201 id mới; đổi tên rồi tạo lại tên cũ → 201; tạo lỗi không làm đổi danh sách; chuyển từ token admin sang token user → 403; token cũ của tài khoản đã bị hạ quyền → 403; token admin hết hạn → 401. Ghi chú: state machine đơn hàng (FR-10) N/A cho endpoint này.
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 12 – Bước 1 (API 3, vòng 3): security cho POST /api/categories
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-07 23:47
- Mục đích: Sinh test case bảo mật theo SEC-02, SEC-03, SEC-04, SEC-05 và mass assignment.
- Prompt của tôi: "Phần security cho API 3 nè: không gửi JWT, JWT sai hoặc bị sửa, user thường test@eshop.com gọi tạo danh mục (SEC-03), name chứa script XSS, name chứa SQLi, và gửi kèm id, created_at, role trong body xem có bị nhận không."
- Output của AI (tóm tắt): 14 case API3-AI-30 → API3-AI-43: không token / token sai / token bị sửa payload / thiếu "Bearer" → 401; user thường, user mới đăng ký, user gửi kèm `role: admin` trong body hoặc header `X-Role: admin` → 403; XSS `<script>` và `<img onerror>` lưu dạng text, UI phải escape; SQLi `' OR 1=1--` và `DROP TABLE` lưu nguyên chuỗi, bảng không bị ảnh hưởng; field thừa `id`, `created_at` bị bỏ qua.
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 13 – Bước 1 (API 3, vòng 4): schema validation cho POST /api/categories
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-07 23:47
- Mục đích: Sinh test case kiểm tra cấu trúc response thành công/lỗi và danh sách sau khi tạo, gộp toàn bộ case API 3 vào CSV.
- Prompt của tôi: "Vòng cuối check schema: tạo thành công phải trả id kiểu số và name đúng cái mình gửi, lỗi 400/401/403 phải có message lỗi, Content-Type là JSON, GET /api/categories trả mảng có danh mục vừa tạo đúng cấu trúc. Gom tất cả vào testcases/api3-categories/ai-generated.csv, ID API3-AI-xx."
- Output của AI (tóm tắt): 7 case API3-AI-44 → API3-AI-50: response 201 có id (number) và name (string) khớp body; Content-Type application/json; body 400/401/403 có error/message, không lộ stack trace; GET /api/categories trả mảng có danh mục mới đúng id/name; field thừa không được lưu. Tổng file: 50 case.
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 14 – Bước 2: audit test case API 1 (PUT /api/users/me)
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-07 23:52 (+07)
- Mục đích: AI đối chiếu từng case với spec/FR và gợi ý nhãn, sinh viên quyết định nhãn cuối
- Prompt của tôi: "Mình có 51 case AI sinh cho PUT /api/users/me trong ai-generated.csv. Bạn so từng case với api_specification.md, README (FR-04, SEC-01..07) và mục Pool A trong đề nhóm rồi gắn nhãn VALID / INVALID / INCOMPLETE kèm lý do. Mình chốt mấy điểm: không token hay token sai/sửa/hết hạn thì expected 401, code trả 403 thì ghi là bug chứ đừng sửa expected; dữ liệu sai theo FR-04 thì 400, hợp lệ thì 200 Profile updated và GET /users/me phải ra giá trị mới; phone hợp lệ là bắt đầu bằng 0, 10–11 số; email không được đổi; gửi role thì có thể 200 nhưng GET vẫn phải role=user; partial update thì field không gửi phải giữ nguyên; spec không có giới hạn độ dài nên case nào assert 400 vì dài quá thì đổi thành không 500 + GET trả đủ. Case chỉ check status mà không check GET thì là INCOMPLETE, expected kiểu '200 hoặc 400' thì chốt lại một mã. Case expiredToken thì ghi cách tạo trong Postman, không được thì dùng tamperedToken. Case nào sai/thiếu thì viết lại expected và precondition, thêm cột đoán PASS/FAIL theo code backend thật (notes/sut-endpoints.md). Xuất ra audited.csv, giữ nguyên các cột gốc."
- Output của AI (tóm tắt): 23 VALID, 6 INVALID, 22 INCOMPLETE. INVALID: case 4, 18 assert 400 vì name > 255 / địa chỉ 1000 ký tự (giới hạn tự bịa, đổi thành 200 + GET trả đủ); case 19 địa chỉ rỗng → 400 và case 22 body `{}` → 400 (FR không có, đổi thành 200 + dữ liệu không đổi); case 29 kiểm role qua GET /api/admin/users (thuộc API khác); case 39 gọi PUT /api/users/1 (không phải endpoint này, bỏ case). INCOMPLETE: phần lớn case 400/401 (6, 8, 10–16, 32–34, 42) chỉ check status, thiếu GET kiểm dữ liệu không đổi; case 9 thiếu GET phone mới; case 20, 21 thiếu bước GET trước để biết giá trị cũ; case 28 không nói cách tạo expiredToken (token SUT không có exp); case 30 "401 hoặc 404"; case 43, 44 "200 (hoặc 400)" và assert phần UI escape không test được bằng API; case 50 "400/415"; case 38 thiếu adminToken. Dự đoán 25 case FAIL khi chạy, chủ yếu do code không validate name/phone (luôn 200), partial update ghi NULL, nhận role=admin, token sai/hết hạn trả 403, GET /users/me lộ password, JSON hỏng trả HTML.
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 15 – Bước 2: audit test case API 2 (GET /api/orders/my-orders)
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-07 23:52 (+07)
- Mục đích: AI đối chiếu từng case với spec/FR và gợi ý nhãn, sinh viên quyết định nhãn cuối
- Prompt của tôi: "Mình có 50 case AI sinh cho GET /api/orders/my-orders trong ai-generated.csv. Bạn so từng case với api_specification.md, README (FR-08, FR-10, FR-11, FR-18, SEC-02/03/05) và mục Pool B trong đề nhóm rồi gắn nhãn VALID / INVALID / INCOMPLETE kèm lý do. Mình chốt mấy điểm: không token hay token sai/sửa/hết hạn thì expected 401, code trả 403 thì ghi là bug chứ đừng sửa expected; user thường gọi API admin là 403; theo FR-10 user chỉ hủy được pending/confirmed, shipping là không được, chuyển sai thì 400 và my-orders phải ra status mới; ?user_id= phải bị bỏ qua; spec không nói sort nên case nào chỉ test thứ tự thì loại; method sai thì chốt 404 vì Express không có route. Case có gọi checkout/cancel/admin status thì giữ nếu bước cuối vẫn kiểm my-orders. Case nào sai/thiếu thì viết lại expected và precondition cho dứt khoát, thêm cột đoán PASS/FAIL dựa trên code backend thật (notes/sut-endpoints.md). Xuất ra audited.csv, giữ nguyên các cột gốc."
- Output của AI (tóm tắt): 43 VALID, 1 INVALID, 6 INCOMPLETE. INVALID: case 10 assert sort theo created_at giảm dần (spec không có). INCOMPLETE: case 11–13 expected "404 hoặc 405" (chốt lại 404); case 32 không nói cách tạo expiredToken trong khi token SUT không có exp; case 41 setup đổi pending → delivered vốn đã bị 400 theo FR-10 nên không bắt được lỗi thiếu check role (đổi sang confirmed); case 42 bước setup ghi "403/404". Ngoài ra có nhiều case trùng ý (1/48, 4/15, 5–8/17–20). Dự đoán 7 case FAIL khi chạy: 16 (checkout nhận total_amount client), 22 (user hủy được đơn shipping), 25 (canceled → delivered), 31, 32, 33 (token sai trả 403), 41 (endpoint admin không check role).
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 16 – Bước 2: audit test case API 3 (POST /api/categories)
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-07 23:52
- Mục đích: AI đối chiếu từng case với spec/FR và gợi ý nhãn, sinh viên quyết định nhãn cuối
- Prompt của tôi: "Giờ audit 50 case trong testcases/api3-categories/ai-generated.csv giúp mình, so với api_specification, FR-12, FR-14, SEC-02..05 và mục C trong file phân công nhóm. Mỗi case gợi ý nhãn VALID/INVALID/INCOMPLETE kèm lý do, case nào sai thì sửa luôn expected với precondition. Mấy cái mình chốt rồi: thiếu token, token sai, bị sửa hay hết hạn đều 401; test@eshop.com gọi thì 403; name rỗng, toàn dấu cách, không có key, null thì 400, name là số/bool/mảng/object cũng 400 vì tên phải là chuỗi; tạo thành công thì chấp nhận 200 hoặc 201, có id là số và GET /api/categories phải thấy tên vừa tạo; tên trùng thì mình chọn từ chối 400 hoặc 409; FR-14 không có giới hạn độ dài nên đừng assert 400 cho tên dài; XSS/SQLi thì chỉ cần không 500, lưu nguyên văn, GET vẫn đủ danh mục. Case nào dùng PUT để setup thì vẫn được vì spec có PUT, ghi chú lại. Expected theo spec chứ không theo code, nhưng thêm cột đoán PASS/FAIL nếu chạy với code hiện tại. Giữ nguyên cột của AI, xuất ra audited.csv."
- Output của AI (tóm tắt): 22 VALID, 8 INVALID, 20 INCOMPLETE. Lỗi điển hình: các case tạo thành công chỉ ghi 201 và không kiểm GET /api/categories; dùng giới hạn 255 ký tự lấy từ FR-15 (AI-17, 18, 19); tự đặt quy tắc trim (AI-09), trùng không phân biệt hoa thường (AI-06), header X-Role (AI-37), field created_at không có trong bảng (AI-43); case trùng tên ghi status 409 nhưng assertion lại "400 hoặc 409" (AI-05); dùng tên "Laptop" đã có sẵn trong seed (AI-22..25); token hết hạn không nêu cách tạo vì server ký JWT không có exp (AI-29); XSS ghi "lưu text hoặc bị từ chối" và kiểm UI thay vì API (AI-38, 39). Dự đoán theo code thật: 25 PASS, 25 FAIL (không kiểm role admin, không validate name, không chặn trùng, token sai trả 403, JSON hỏng lộ stack trace).
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 17 – Bước 3: thêm test case AI bỏ sót cho API 1 (PUT /api/users/me)
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-07
- Mục đích: Bổ sung các case security và state transition mà bộ 51 case AI (audited.csv) chưa có, chạy thử bằng curl trên user riêng và giải thích vì sao AI bỏ sót.
- Prompt của tôi: "Bộ test PUT /api/users/me của AI mới chỉ thử role = \"admin\" đúng chữ, mình nghĩ còn mấy kiểu lách: ADMIN viết hoa, \"admin \" có khoảng trắng, role là mảng, JSON trùng 2 key role, __proto__. Thêm cái chuỗi tấn công gửi role=admin xong login lại lấy token mới gọi /api/admin/users, với thử gửi reset_token qua PUT rồi đem đi reset mật khẩu. Không trùng case cũ, chạy curl trên user quang_hw06_ext1_* rồi ghi kết quả và lý do AI bỏ sót vào extended.csv."
- Output của AI (tóm tắt): 7 case API1-EXT-01..07 trong testcases/api1-users-me/extended.csv. Curl: 5 FAIL (EXT-01 leo quyền thành công, token mới có role admin và gọi được GET /api/admin/users; EXT-02 lưu role "ADMIN"; EXT-03 lưu "admin "; EXT-04 lưu "[object Object]"; EXT-05 trùng key lấy key cuối → admin), 2 PASS (EXT-06 __proto__ không làm đổi role; EXT-07 reset_token bị bỏ qua, reset-password trả 400). Lý do bỏ sót chủ yếu: prompt chỉ cho xét từng request của 1 endpoint, AI chỉ lấy giá trị đúng như spec ghi, body sinh ở dạng object nên không có key trùng, và prompt không có schema DB nên AI không biết các cột nội bộ như reset_token.
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 18 – Bước 3: thêm test case AI bỏ sót cho API 2 (GET /api/orders/my-orders)
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-08 00:10 (+07)
- Mục đích: tìm thêm case cho my-orders mà bộ 50 case AI đã audit chưa có, nhất là security và chuyển trạng thái nhiều bước, chạy thử bằng curl trên user riêng và ghi lý do AI bỏ sót
- Prompt của tôi: "Bộ 50 case my-orders mình audit xong rồi nhưng thấy AI toàn test từng bước một. Bạn đọc lại audited.csv rồi nghĩ giúp mình 6-7 case nó chưa nghĩ ra, ưu tiên kiểu chuỗi đổi trạng thái dài, admin với user bấm cùng lúc, dữ liệu bẩn từ checkout chui vào my-orders, với mấy vụ token còn xài được khi đáng lẽ phải chết. Đừng lặp lại case đã có (hủy shipping, canceled→delivered, user gọi API admin, hủy 2 lần, A hủy đơn B là có rồi). Expected thì theo FR/SEC chứ đừng theo code. Cho chạy curl trên mấy user quang_hw06_ext2_* mới tạo thôi, admin chỉ dùng để đổi trạng thái đơn của mấy user đó. Ghi ra extended.csv có cột kết quả curl và cột vì sao AI bỏ sót."
- Output của AI (tóm tắt): 7 case API2-EXT-01..07. FAIL 6 case: (01) chuỗi pending→confirmed→shipping→user hủy→admin delivered, 2 bug FR-10 che nhau nên trạng thái cuối nhìn đúng; (02) admin xác nhận và user hủy song song, cả 2 request đều 200 nhưng đơn ra confirmed; (03) checkout body {} tạo đơn total_amount/shipping_address null trong my-orders; (05) GET /api/orders/:id không cần token, user B hay người lạ đọc được đơn của A; (06) user bị admin xóa vẫn dùng token cũ xem my-orders; (07) reset mật khẩu xong token cũ vẫn dùng được. PASS ở mức API 1 case: (04) shipping_address chứa XSS được trả nguyên dạng JSON, còn việc escape phải kiểm ở UI. Lý do AI bỏ sót chủ yếu là AI test từng endpoint/từng bước riêng lẻ, không ghép nhiều actor, nhiều endpoint hay thay đổi trạng thái tài khoản.
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 19 – Bước 3: thêm test case AI bỏ sót cho API 3 (POST /api/categories)
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-08 00:40 (+07)
- Mục đích: tìm thêm case cho POST /api/categories mà bộ 50 case đã audit chưa có, nhất là security và chuyển trạng thái tài nguyên, chạy thử bằng curl trên user riêng và ghi rõ lý do AI bỏ sót
- Prompt của tôi: "Bộ 50 case categories mình audit xong rồi, nhưng để ý AI toàn bắn từng request một thôi. Bạn đọc lại audited.csv giúp mình rồi nghĩ ra 6-7 case nó chưa làm, ưu tiên mấy cái: user thường tự tạo rồi tự sửa tự xóa danh mục (cả vòng CRUD không cần admin), gửi thiếu name rồi GET lên thấy name null phá schema, đổi Content-Type thành form-urlencoded coi nó tạo bản ghi rỗng hay sập, tạo danh mục rồi gán sản phẩm xong xóa danh mục coi sản phẩm có mồ côi không, bắn liên tục 20 cái coi có chặn không, với vụ user tự nâng role qua PUT /users/me rồi quay lại tạo danh mục. Đừng lặp lại case đã có nha (JSON hỏng stack trace, name rỗng, user gọi POST, nhét role vào body, sửa payload token... là có rồi). Expected thì theo FR/SEC chứ đừng theo code. Cho chạy curl trên user quang_hw06_ext3_* mới tạo với admin đăng nhập đúng mật khẩu thôi, tên danh mục để tiền tố QTEST- cho dễ dọn, dọn sạch sau khi test. Xuất ra extended.csv có cột kết quả curl với cột vì sao AI bỏ sót."
- Output của AI (tóm tắt): 6 case API3-EXT-01..06, chạy curl thật trên http://localhost:3000, user riêng quang_hw06_ext3_* (id 518) và admin. FAIL 5 case: (01) user thường chạy trọn POST→PUT→DELETE danh mục đều 200, cả PUT/DELETE cũng không check admin; (02) POST thiếu name trả 200 name=null, GET /api/categories trả phần tử name=null phá contract string mà AI-49 khẳng định; (03) Content-Type form-urlencoded không ra "bản ghi rỗng" mà 500 kèm trang HTML lộ stack trace + đường dẫn tuyệt đối file server; (04) tạo danh mục→gán sản phẩm→xóa danh mục: DELETE 200, sản phẩm giữ category_id trỏ danh mục đã mất (mồ côi, liên đới FR-14/FR-15); (06) user tự nâng role=admin qua PUT /users/me rồi login lại lấy token admin hợp lệ, token đó tạo danh mục 200 (nối SEC-06 với FR-12). GHI NHẬN 1 case: (05) bắn 20 POST liên tiếp đều 200, không có 429 → không có rate limit (spec không bắt buộc nên chỉ ghi nhận). Mọi danh mục/sản phẩm QTEST đã dọn sạch, không đụng seed id 1-3 và sản phẩm có sẵn, không restart backend. Lý do AI bỏ sót chủ yếu: AI test từng endpoint/từng request riêng lẻ theo đúng FR + kỹ thuật EP/BVA/state/security, không ghép chuỗi nhiều method, không bắc cầu sang API khác (products, PUT /users/me), và không sinh case phi chức năng (flood).
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 20 – Bước 4: dựng Postman collection và chạy Newman cho 3 API
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-08 00:41
- Mục đích: Chuyển 168 test case đã audit/extend thành Postman collection chạy tự động bằng Newman trên localhost, có header X-Student-Id, setup tự tạo dữ liệu, assertion status + schema theo spec; thêm 1 collection data-driven cho phone.
- Prompt của tôi: "Từ các file audited.csv và extended.csv, dựng giúp mình Postman collection: pre-request cấp collection gắn X-Student-Id đúng như đề nhóm, folder 00 Setup tự login admin và đăng ký user mới để chạy lại được trên DB mới, mỗi case 1 request đặt tên theo ID, test script assert theo expected đã audit chứ không theo code. Case nào đổi role hay xóa user thì chạy trên user riêng. Token hết hạn thì đừng dùng secret của SUT, ký bằng khóa ngẫu nhiên thôi. Thêm 1 collection nhỏ chạy với file CSV các phân vùng phone. Chạy newman ra report HTML, chạy 2 lần cho chắc, rồi so với cột dự đoán PASS/FAIL."
- Output của AI (tóm tắt): Script sinh collection (postman/src/build.js, cases.js, dd.js) tạo 173 request (5 setup + 168 case), 491 assertion; collection data-driven 10 vòng. Kết quả: 98 case PASS, 75 case FAIL (126 assertion fail), không có lỗi setup/script; 2 lần chạy giống nhau. Khớp dự đoán audit trừ API3-AI-49 (danh mục name null do bug validate làm GET sai schema) và API3-EXT-05 (giờ assert 429). Không đưa vào: API1-AI-39, API2-AI-10, API3-AI-28. Lần đầu giao cho subagent thì bị dừng giữa chừng khi đang viết phần case bảo mật (payload SQLi/XSS, JWT); sau đó làm tiếp trong phiên chính và bỏ việc ký JWT bằng secret của SUT.
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 21 – Bước 5: tích hợp CI/CD (GitHub Actions + Newman)
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-08 00:48
- Mục đích: Viết workflow GitHub Actions khởi động backend eshop-sut và chạy Newman; tạo 2 commit mẫu (tất cả pass / 1 case fail) và viết CI/CD report.
- Prompt của tôi: "Làm workflow GitHub Actions: checkout eshop-sut đúng commit mình đã test, chạy backend, đợi server lên rồi chạy newman. Collection chính có nhiều case fail vì bug thật nên CI chỉ chạy các case đang pass, lọc theo 1 file danh sách ID, không được sửa expected. Tạo 1 commit pipeline xanh, 1 commit thêm đúng 1 case lộ bug cho pipeline đỏ, xong trả lại xanh. Viết CI/CD report ngắn có link commit và link run."
- Output của AI (tóm tắt): Workflow `.github/workflows/api-tests.yml`, `postman/ci-cases.txt` (93 case), `postman/src/build-ci.js`. Lượt đầu đỏ do `actions/checkout` không nhận SHA rút gọn → sửa dùng SHA đầy đủ. Mẫu pass: `37d802d` (268/268 assertion). Mẫu fail: `369aae3` thêm API1-AI-35, đúng 1 assertion fail. Commit `116ca1a` trả lại xanh. Report ở `report/CI_CD_Report.md`.
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 22 – Bước 5 (bug): tái hiện bug và log GitHub Issues
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-08 01:12
- Mục đích: Gom các case FAIL thành bug, bỏ các bug đã có issue, tái hiện từng bug trên localhost để có ảnh đính kèm, log issue lên kqanGit/eshop-sut.
- Prompt của tôi: "Từ danh sách case FAIL, gom thành bug theo nguyên nhân, đối chiếu issue đã có trên kqanGit/eshop-sut để không log trùng. Mỗi bug viết script tái hiện thật trên localhost (có header X-Student-Id), xuất ra ảnh để gắn vào issue, nhớ che đường dẫn máy mình. Issue viết theo format HW05: nhãn, môi trường, bước tái hiện, mong đợi, thực tế, dẫn chứng code, case Newman fail. Sau đó viết report/bugs.md."
- Output của AI (tóm tắt): Từ 14 nhóm bỏ 4 nhóm trùng/không thuộc spec (trùng tên danh mục #47, danh mục mồ côi #49, biến thể role cùng nguyên nhân #5/#167, rate limit). `scripts/repro-bugs.py` tái hiện 10 bug, ảnh ở `evidence/bugs/`. Tạo issue #181–#190 (nhãn Quang, HW06). Viết `report/bugs.md` (10 bug mới + 8 nhóm bug cũ tham chiếu).
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 23 – Agent Skill: viết pseudocode cho AI test generator
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-08 01:20
- Mục đích: Viết pseudocode cho bộ sinh test case API bằng AI, khớp với các thành phần mình sẽ tự vẽ trong sơ đồ (Spec Parser, Prompt Builder, LLM Generator, Validator, Human Review, Collection Builder, Runner).
- Prompt của tôi: "Viết pseudocode cho AI test generator dựa đúng quy trình mình đã làm: cắt spec theo endpoint, sinh 4 vòng domain/state/security/schema, validator tự kiểm rồi bắt AI sửa, người review gắn nhãn và thêm case, lỗi AI hay mắc thì đưa ngược vào prompt lần sau, rồi build collection Postman và chạy newman. Không vẽ sơ đồ, sơ đồ mình tự vẽ."
- Output của AI (tóm tắt): `skill/pseudocode.md` gồm 7 khối hàm (parse_spec, build_prompt, generate + validate có vòng lặp tối đa 3 lần, human_review, build_collection, run) và bảng quyết định thiết kế. Luật validate lấy từ các lỗi AI thật ở bước audit (expected mơ hồ, giới hạn 255 tự bịa, case test sai API, thiếu kiểm tra dữ liệu không đổi).
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_

### Lần 24 – Viết report chính, AI Critique và README
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-08 01:35
- Mục đích: Gom kết quả các bước thành report chính, viết AI Critique 200–300 từ và viết lại README có bảng tự chấm + test summary theo mục 14, 15 của đề.
- Prompt của tôi: "Viết report chính HW06 bằng tiếng Việt, ngắn, ưu tiên bảng: thông tin chung, quy trình, mỗi API một mục (hành vi thật, generate, audit, extend, execute, bug, state transition, API1 với API3 ghi N/A FR-10 và nói phần test thay thế), danh sách tính năng Postman có bằng chứng, anti-cheat, CI/CD, bug, agent skill, test summary, hạn chế. Số nào cũng phải lấy từ file trong repo, đừng bịa. Viết thêm AI Critique 200–300 từ trả lời 3 câu của đề, có ví dụ cụ thể trong bài. README thì có bảng tự chấm để trống cột tự chấm cho mình điền."
- Output của AI (tóm tắt): `report/HW06_Report.md` (11 mục, số liệu lấy từ CSV audit/extend, `results/execution-summary.md`, `reports/newman/*.txt`, `report/bugs.md`, `report/CI_CD_Report.md`); `report/AI_Critique.md` (3 phần: AI sai/thiếu ở đâu – giới hạn 255 từ FR-15, sort created_at, expected "200 hoặc 400", test sai API, không phân biệt 401/403, bỏ sót GET /api/orders/:id không auth, race condition, token không bị thu hồi; vì sao bỏ sót; nguyên tắc rút ra); `README.md` viết lại với bảng tự chấm, test summary, link tài liệu, cách chạy.
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_
