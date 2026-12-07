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
