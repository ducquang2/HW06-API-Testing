# Bug Report – HW06 (20120359)

Bug được log trên GitHub Issues của repo SUT `kqanGit/eshop-sut`, nhãn `Quang` + `HW06`. Mỗi issue có ảnh tái hiện (request/response thật trên localhost:3000, header `X-Student-Id: 20120359`) do `scripts/repro-bugs.py` tạo, ảnh lưu ở `evidence/bugs/`.

Danh sách issue: https://github.com/kqanGit/eshop-sut/issues?q=label%3AHW06+label%3AQuang

## Bug mới (10 issue)

| # | Issue | API | Mức độ | Tóm tắt | Case FAIL | AI có phát hiện? |
|---|---|---|---|---|---|---|
| 1 | [#181](https://github.com/kqanGit/eshop-sut/issues/181) | API1 | High | PUT /api/users/me ghi NULL vào các field không gửi (partial update làm mất dữ liệu) | API1-AI-20, API1-AI-21, API1-AI-22 | AI có case nhưng chỉ expect "giữ nguyên"; phát hiện qua audit + chạy |
| 2 | [#182](https://github.com/kqanGit/eshop-sut/issues/182) | API1 | Medium | PUT /api/users/me nhận Họ tên rỗng hoặc toàn khoảng trắng | API1-AI-05, API1-AI-06 | AI có case (AI-05, 06) |
| 3 | [#183](https://github.com/kqanGit/eshop-sut/issues/183) | Cả 3 | Low | Token sai, hết hạn hoặc bị sửa trả 403 Forbidden thay vì 401 Unauthorized | API1-AI-32, API1-AI-33, API2-AI-31, API2-AI-32, API2-AI-33, API3-AI-29, API3-AI-31, API3-AI-32 | AI có case (expect 401) |
| 4 | [#184](https://github.com/kqanGit/eshop-sut/issues/184) | API2 | High | User hủy được đơn hàng đang giao (shipping) | API2-AI-22, API2-EXT-01 | AI có case (AI-22) |
| 5 | [#185](https://github.com/kqanGit/eshop-sut/issues/185) | API2 | High | Admin chuyển được đơn đã hủy (canceled) sang delivered | API2-AI-25 | AI có case (AI-25) |
| 6 | [#186](https://github.com/kqanGit/eshop-sut/issues/186) | API2 | Critical | PUT /api/admin/orders/:id/status không kiểm tra role admin – user thường tự đổi trạng thái đơn | API2-AI-41 | AI có case (AI-41) nhưng setup sai, audit sửa |
| 7 | [#187](https://github.com/kqanGit/eshop-sut/issues/187) | API2 | Critical | GET /api/orders/:id không yêu cầu đăng nhập – ai cũng xem được đơn của người khác | API2-EXT-05 | **AI bỏ sót** – tự thêm (EXT-05) |
| 8 | [#188](https://github.com/kqanGit/eshop-sut/issues/188) | API1, API2 | Medium | Token cũ vẫn dùng được sau khi tài khoản bị xóa hoặc đã đặt lại mật khẩu | API2-EXT-06, API2-EXT-07, API1-AI-30 | **AI bỏ sót** – tự thêm (EXT-06, 07) |
| 9 | [#189](https://github.com/kqanGit/eshop-sut/issues/189) | API2 | Medium | Admin xác nhận và user hủy cùng lúc: cả hai đều nhận 200 nhưng chỉ một thay đổi được giữ | API2-EXT-02 | **AI bỏ sót** – tự thêm (EXT-02) |
| 10 | [#190](https://github.com/kqanGit/eshop-sut/issues/190) | API1, API3 | Medium | Body sai định dạng trả 500/400 kèm trang HTML lộ stack trace và đường dẫn file server | API1-AI-51, API3-AI-20, API3-AI-21, API3-EXT-03 | AI có case JSON hỏng; form-urlencoded **tự thêm** (EXT-03) |

## Bug đã có issue từ trước (không log lại)

Các case dưới đây cũng FAIL khi chạy, nhưng bug đã có người log nên chỉ tham chiếu:

| Issue | Nội dung | Case FAIL liên quan |
|---|---|---|
| [#5](https://github.com/kqanGit/eshop-sut/issues/5), [#167](https://github.com/kqanGit/eshop-sut/issues/167) | User tự nâng role qua `PUT /api/users/me` (SEC-06). Biến thể `"ADMIN"`, `"admin "`, mảng (`[object Object]`), trùng key đều lọt vì cùng nguyên nhân | API1-AI-29, 35; API1-EXT-01..05; API3-EXT-06 |
| [#4](https://github.com/kqanGit/eshop-sut/issues/4), [#166](https://github.com/kqanGit/eshop-sut/issues/166) | Không validate số điện thoại | API1-AI-08, 10..16, 26, 42; data-driven 8/10 vòng |
| [#176](https://github.com/kqanGit/eshop-sut/issues/176) | `GET /api/users/me` trả password plaintext | API1-AI-46, 48 |
| [#48](https://github.com/kqanGit/eshop-sut/issues/48), [#172](https://github.com/kqanGit/eshop-sut/issues/172), [#173](https://github.com/kqanGit/eshop-sut/issues/173) | User thường tạo/sửa/xóa danh mục | API3-AI-27, 34..37, 48; API3-EXT-01 |
| [#46](https://github.com/kqanGit/eshop-sut/issues/46), [#171](https://github.com/kqanGit/eshop-sut/issues/171) | Tên danh mục rỗng / khoảng trắng / thiếu / sai kiểu vẫn tạo được (kéo theo GET trả `name: null`) | API3-AI-07, 08, 10..16, 26, 46, 49; API3-EXT-02 |
| [#47](https://github.com/kqanGit/eshop-sut/issues/47) | Tạo được danh mục trùng tên | API3-AI-05, 23 |
| [#49](https://github.com/kqanGit/eshop-sut/issues/49) | Xóa danh mục còn sản phẩm → sản phẩm mồ côi | API3-EXT-04 |
| [#34](https://github.com/kqanGit/eshop-sut/issues/34), [#35](https://github.com/kqanGit/eshop-sut/issues/35) | Checkout tin `total_amount` từ client / cho checkout rỗng | API2-AI-16, API2-EXT-03 |

Không log: API3-EXT-05 (không có rate limit) vì spec/FR không yêu cầu, chỉ ghi nhận trong report.

## Tổng kết

- **10 bug mới** (2 Critical, 3 High, 4 Medium, 1 Low), trong đó **4 bug AI bỏ sót** hoàn toàn (B07, B08, B09, một phần B10), chỉ lộ ra ở bước Extend.
- **8 nhóm bug đã có issue** được tham chiếu, không log trùng.
- Ảnh trang Issues: `evidence/issues/github-issues.png`.
