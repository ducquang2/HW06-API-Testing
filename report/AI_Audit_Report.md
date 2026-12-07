# AI Audit Report – Quang (20120359), nhóm 09

I use AI tools for the following tasks

### Lần 1 – Bước 0: đọc SUT, xác minh 3 endpoint
- Tên AI tool: Claude Code (Claude Opus 5.5)
- Ngày giờ: 2026-12-07 23:38
- Mục đích: Hiểu hành vi thật của 3 API được giao trước khi thiết kế test case, biết cách lấy token, cách đổi trạng thái đơn để test FR-10, và tránh log trùng bug đã có.
- Prompt của tôi: "Đọc code backend EShop và api_specification, xác minh bằng curl 3 API PUT /api/users/me, GET /api/orders/my-orders, POST /api/categories, ghi lại hành vi thật, cách đổi trạng thái đơn để test FR-10, và các issue đã có để tránh log trùng."
- Output của AI (tóm tắt): File `notes/sut-endpoints.md` gồm: cách lấy token và các user test riêng (quang_hw06_a/b/c); hành vi middleware auth (không token → 401, token sai → 403); bảng 3 API với request mẫu và status/body thật; cách tạo đơn và đổi trạng thái qua `PUT /api/admin/orders/:id/status` + `PUT /api/orders/:id/cancel`; 15 điểm code lệch spec có dẫn dòng code (nâng role qua PUT /users/me, partial update ghi NULL, không validate phone/name, POST /categories không check admin và nhận tên rỗng/trùng, user hủy được đơn shipping, canceled → delivered...); danh sách issue đã có trên kqanGit/eshop-sut liên quan FR-04, FR-11, FR-14.
- Tôi đã review / sửa gì: _(sinh viên điền sau khi review)_
