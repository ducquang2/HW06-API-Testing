# Ghi chú SUT – 3 API của Quang (20120359)

Nguồn: `HW02/eshop-sut/backend/server.js`, `database.js`, `api_specification.md`, `README.md`.
Xác minh bằng curl trên `http://localhost:3000` ngày 2026-12-07, mọi request đều gửi header `X-Student-Id: 20120359`.

## 1. Lấy token

```bash
curl -s -X POST http://localhost:3000/api/login \
  -H 'Content-Type: application/json' -H 'X-Student-Id: 20120359' \
  -d '{"email":"admin@eshop.com","password":"Admin123!"}'
# 200 {"message":"Login successful","token":"<jwt>","user":{...}}
```

- Token là JWT ký bằng `SECRET_KEY` hard-code (server.js:9), payload `{id, role, iat}`, **không có `exp`** (server.js:51).
- `role` nằm trong token tại thời điểm login → đổi role trong DB thì phải login lại mới có token mới.
- Tài khoản seed (database.js:96-97): `admin@eshop.com / Admin123!` (admin), `test@eshop.com / Test1234!` (user). Seed **không có đơn hàng nào**, muốn có đơn thì gọi `POST /api/checkout`.
- Cẩn thận khi test login sai: mỗi lần sai cộng `login_attempts + 2` và khóa 3 phút khi >= 3 (server.js:55-58) → **sai 2 lần là bị khóa**. Không login sai bằng tài khoản dùng chung.
- Restart backend sẽ chạy `initDatabase()` (DROP TABLE + seed lại, database.js:14-115) → mất hết dữ liệu test.

User test riêng của Quang (tạo qua `POST /api/register`):

| Email | Mật khẩu | id | Ghi chú |
|---|---|---|---|
| quang_hw06_a@eshop.com | QuangA123! | 503 | user A, có đơn 503669 (canceled), 503670 (delivered), 503671 (pending) |
| quang_hw06_b@eshop.com | QuangB123! | 504 | user B (dùng cho test IDOR), không có đơn |
| quang_hw06_c@eshop.com | QuangC123! | 505 | **đã bị nâng thành admin** khi test gửi `role` |

## 2. Middleware `authenticateToken` (server.js:100-110)

| Trường hợp | Kết quả thật |
|---|---|
| Không có header `Authorization` | 401 `{"error":"Unauthorized"}` |
| `Authorization: Bearer` (không có token) | 401 `{"error":"Unauthorized"}` |
| Token sai / chữ ký sai (`Bearer abc`) | **403** `{"error":"Forbidden"}` (không phải 401) |
| Token hợp lệ | gán `req.user = {id, role}`, đi tiếp |

Middleware **không kiểm tra role**. Không route nào trong 3 API (và cả các route `/api/admin/*`) kiểm tra `req.user.role === 'admin'`.

## 3. Bảng 3 API

| | PUT /api/users/me | GET /api/orders/my-orders | POST /api/categories |
|---|---|---|---|
| Code | server.js:118-136 | server.js:311-319 | server.js:249-255 |
| Auth | `authenticateToken` | `authenticateToken` | `authenticateToken` (không check admin) |
| Body | `{name, shipping_address, phone}` (code còn nhận `role`) | không | `{name}` |
| Thành công | 200 `{"message":"Profile updated"}` | 200 mảng đơn của user, `ORDER BY id DESC` | 200 `{"message":"Category created","id":<id>}` |
| Không token | 401 | 401 | 401 |
| Token sai | 403 | 403 | 403 |

### 3.1 PUT /api/users/me

```bash
curl -s -X PUT http://localhost:3000/api/users/me \
  -H 'Content-Type: application/json' -H 'X-Student-Id: 20120359' \
  -H 'Authorization: Bearer <token user A>' \
  -d '{"name":"Quang A","shipping_address":"123 Le Loi, Q1","phone":"0912345678"}'
# 200 {"message":"Profile updated"}
```

Kiểm tra lại bằng `GET /api/users/me` (server.js:112-116): trả về **cả object user gồm `password` plaintext**.

Kết quả đã chạy (trên user A, C của mình):

| Request | Status | Kết quả trong DB |
|---|---|---|
| body đủ 3 field hợp lệ | 200 | cập nhật đúng |
| chỉ gửi `{"name":"Quang A2"}` | 200 | `shipping_address` và `phone` bị ghi **NULL** |
| `{"name":"","phone":"abc123","shipping_address":"<script>alert(1)</script>"}` | 200 | lưu nguyên: name rỗng, phone `abc123`, address có script |
| có thêm `"role":"admin"` | 200 | role đổi thành `admin`; login lại nhận token `role: admin` |
| có thêm `"email":"..."` | 200 | email **không** đổi (code bỏ qua field email) |
| body `{}` | 200 | ghi NULL cả 3 field |

Response luôn là 200 `Profile updated` khi token hợp lệ, không có nhánh 400 nào. User chỉ sửa được hồ sơ của chính mình vì `WHERE id = req.user.id` (server.js:128), không có tham số id trên URL.

### 3.2 GET /api/orders/my-orders

```bash
curl -s http://localhost:3000/api/orders/my-orders \
  -H 'X-Student-Id: 20120359' -H 'Authorization: Bearer <token user A>'
# 200 [{"id":503670,"user_id":503,"total_amount":300000,"status":"pending",
#       "shipping_address":"123 Le Loi","created_at":"2026-12-07 16:37:58"}, ...]
```

- User chưa có đơn → 200 `[]`.
- Field trả về: `id, user_id, total_amount, status, shipping_address, created_at`. `status` là chuỗi tiếng Anh (pending/confirmed/...), việc dịch tiếng Việt là ở FE.
- IDOR: user B gọi my-orders → 200 `[]`; thêm `?user_id=503` → vẫn `[]` (query chỉ dùng `req.user.id`, server.js:313-314). Không thấy lộ đơn người khác qua endpoint này.

### 3.3 POST /api/categories

```bash
curl -s -X POST http://localhost:3000/api/categories \
  -H 'Content-Type: application/json' -H 'X-Student-Id: 20120359' \
  -H 'Authorization: Bearer <token admin>' \
  -d '{"name":"Quang HW06 cat1"}'
# 200 {"message":"Category created","id":4}
```

| Request | Status | Ghi chú |
|---|---|---|
| admin, tên hợp lệ | 200 | id 4 |
| **user thường** (user A) | 200 | id 5 – không check admin |
| `{"name":""}` | 200 | id 6 |
| `{}` (thiếu name) | 200 | id 7, name = NULL |
| `{"name":"   "}` | 200 | id 8 |
| tên trùng `Quang HW06 cat1` | 200 | id 9 |
| tên trùng seed `Laptop` | 200 | id 10 |
| JSON hỏng `{"name":` | 400 | body là trang HTML lỗi của Express, lộ stack trace + đường dẫn file |

Bảng `categories` chỉ có `name TEXT`, không `NOT NULL`, không `UNIQUE` (database.js:23-26). Các danh mục id 4-10 ở trên là do mình tạo khi test, chưa xóa.

## 4. Đổi trạng thái đơn để test FR-10 qua my-orders

Tạo đơn: `POST /api/checkout` (server.js:297-309) với token user, body `{"total_amount":200000,"shipping_address":"..."}` → 200 `{"message":"Checkout successful","orderId":<id>}`, trạng thái `pending`.

Admin đổi trạng thái: `PUT /api/admin/orders/:id/status`, body `{"status":"confirmed"}` (server.js:525-568). Luật chuyển trong code:

| Từ | Sang được (code) | Đúng FR-10? |
|---|---|---|
| pending | confirmed, canceled | đúng |
| confirmed | shipping, canceled | đúng |
| shipping | delivered | đúng |
| canceled | **delivered** (server.js:551-552) | sai – canceled là trạng thái kết thúc |
| delivered | không gì | đúng |

- Chuyển không hợp lệ → 400 `{"error":"Invalid state transition from pending to delivered"}`; status lạ (`foo`) cũng 400; id không tồn tại → 404 `Order not found`.
- Endpoint này **không check admin**: token user A đổi được đơn 503670 từ pending → confirmed (200).

User hủy đơn: `PUT /api/orders/:id/cancel` (server.js:321-342). Code chỉ chặn `delivered` và `canceled` (server.js:328), comment trong code cũng ghi "lẽ ra phải là pending/confirmed".
- Đơn đang `shipping` → user hủy được, 200 `Order canceled successfully` (đã chạy với đơn 503669). FR-10 cấm.
- User B hủy đơn của A → 404 `Order not found` (có `AND user_id = ?`).

Chuỗi đã chạy và thấy qua my-orders của A:
- 503669: pending → confirmed → shipping → (A tự hủy) canceled
- 503670: pending → confirmed (bằng token user) → canceled → delivered (admin), sau đó delivered → canceled bị 400
- 503671: pending (pending → delivered bị 400)

## 5. Điểm code lệch spec/FR (đã xác minh)

| # | FR/SEC | Lệch | Bằng chứng |
|---|---|---|---|
| 1 | FR-04, SEC-06 | PUT /users/me nhận `role`, user tự nâng thành admin | server.js:119, 123-126; curl trên user C → role `admin` |
| 2 | FR-04 | Không validate phone (`abc123` vẫn 200) | server.js:118-136 không có check; curl |
| 3 | FR-04 | Không validate name (rỗng vẫn 200) | như trên |
| 4 | FR-04 | Partial update ghi NULL các field không gửi | server.js:121-122 luôn SET cả 3 field; curl |
| 5 | FR-04 | Luôn 200, không có response 400 cho input sai | server.js:133-135 |
| 6 | SEC-04 (một phần) | Lưu nguyên chuỗi `<script>` ở shipping_address (backend không escape, chỉ là lưu; có render ra XSS hay không phụ thuộc FE – chưa kiểm) | curl |
| 7 | SEC-01 | GET /users/me và login trả `password` plaintext | server.js:52, 114-115; curl |
| 8 | FR-14, SEC-03 | POST /categories không check admin, user thường tạo được | server.js:249; curl |
| 9 | FR-14 | Tên rỗng / khoảng trắng / thiếu name vẫn tạo | server.js:250-251; curl |
| 10 | FR-14 | Tên trùng vẫn tạo | database.js:23-26 không UNIQUE; curl |
| 11 | SEC-02 | Token sai trả 403 thay vì 401 (tùy cách hiểu, spec không ghi mã lỗi) | server.js:106 |
| 12 | FR-10 | User hủy được đơn đang `shipping` | server.js:328; curl đơn 503669 |
| 13 | FR-10 | Admin chuyển được `canceled → delivered` | server.js:551-552; curl đơn 503670 |
| 14 | SEC-03 | `PUT /api/admin/orders/:id/status` không check admin | server.js:525; curl bằng token user A |
| 15 | – | JSON hỏng trả trang HTML lỗi kèm stack trace | curl POST /categories |

## 6. Issue đã có trên kqanGit/eshop-sut (tránh log trùng)

Lọc từ `gh issue list -R kqanGit/eshop-sut --state all --limit 200` (179 issue, tất cả đang OPEN):

FR-04 / hồ sơ:
- #2 [FR-04] FE từ chối SĐT hợp lệ bắt đầu bằng 0 (10–11 số)
- #3 [FR-04] FE chấp nhận SĐT không bắt đầu bằng 0
- #4 [FR-04] Backend không validate SĐT (nhận length sai / chứa chữ)
- #5 [FR-04] User tự nâng role lên admin qua PUT /api/users/me
- #165 [FR-04] Từ chối số điện thoại hợp lệ (bắt đầu bằng 0, 10–11 chữ số)
- #166 [FR-04] Chấp nhận số điện thoại không bắt đầu bằng 0
- #167 [FR-04] User tự nâng role lên admin qua PUT /api/users/me
- #176 [HW05] Login và /api/users/me trả về cả mật khẩu plaintext trong response
- (mobile) #43, #44, #45 [FR-20] về SĐT trên màn Profile

FR-14 / danh mục:
- #46 [FR-14] Cho phép tạo danh mục tên rỗng hoặc chỉ khoảng trắng
- #47 [FR-14] Cho phép tạo hai danh mục trùng tên
- #48 [FR-14] User role=user vẫn POST /api/categories thành công
- #49 [FR-14] Xóa danh mục còn sản phẩm không chặn — SP giữ category_id cũ
- #171 [FR-14] Tạo được danh mục tên rỗng hoặc chỉ có khoảng trắng
- #172 [FR-14] User thường tạo được danh mục qua POST /api/categories
- #173 [FR-14] User thường xóa được danh mục qua DELETE /api/categories/:id
- (UI, HW03) #139, #140, #154, #157, #158

FR-11 / my-orders: chỉ có #120 [HW03] (UI lịch sử đơn thiếu loading/lỗi). Không có issue API.

FR-10 / SEC-03 khác: không thấy issue nào về user hủy đơn `shipping`, `canceled → delivered`, hay admin order status không check role. #27 [FR-15] là về product API không check admin.

Chưa có issue cho: partial update ghi NULL (dòng 4 bảng mục 5), name rỗng ở PUT /users/me, token sai trả 403, JSON hỏng lộ stack trace.
