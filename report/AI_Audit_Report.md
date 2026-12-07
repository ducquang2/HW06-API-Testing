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
