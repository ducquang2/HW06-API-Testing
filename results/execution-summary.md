# Kết quả chạy Newman (Bước 4)

Chạy trên `http://localhost:3000`, header `X-Student-Id: 20120359` gắn ở pre-request cấp collection. Expected theo spec (đã audit), không theo code, nên case lộ bug sẽ FAIL.

Lệnh:
```
npx newman run postman/HW06_20120359.postman_collection.json -e postman/HW06_local.postman_environment.json \
  -r cli,htmlextra --reporter-htmlextra-export reports/newman/HW06_20120359_report.html
npx newman run postman/HW06_20120359_datadriven.postman_collection.json -e postman/HW06_local.postman_environment.json \
  -d data/api1-phone-partitions.csv -r cli,htmlextra --reporter-htmlextra-export reports/newman/HW06_20120359_datadriven_report.html
```

## Tổng hợp

| Nhóm | Case chạy | Assertion | Assertion pass | Case PASS | Case FAIL |
|---|---|---|---|---|---|
| SETUP | 5 | 6 | 6 | 5 | 0 |
| API1 | 57 | 165 | 119 | 27 | 30 |
| API2 | 56 | 147 | 125 | 43 | 13 |
| API3 | 55 | 173 | 115 | 23 | 32 |
| **Tổng** | **173** | **491** | **365** | **98** | **75** |

Data-driven (API1, phone): 10 vòng × 2 assertion = 20; 4 pass (2 phone hợp lệ), 16 fail (8 phone sai vẫn được lưu, trả 200).

Chạy 2 lần liên tiếp cho kết quả giống nhau (173 request, 491 assertion, 126 assertion fail, 75 case fail), không có lỗi setup/lỗi script.

## Case không đưa vào collection

| Case | Lý do |
|---|---|
| API1-AI-39 | Audit bỏ case: gọi `PUT /api/users/1`, không phải API đang test; IDOR đã có API1-AI-38 |
| API2-AI-10 | INVALID: chỉ test thứ tự sắp xếp, spec không quy định |
| API3-AI-28 | INVALID: cần token cấp lúc user còn là admin rồi hạ quyền; muốn có user admin phải dựa vào chính bug leo quyền (SEC-06), và theo FR-12 token cũ vẫn hợp lệ nên case không có ý nghĩa |

## Thay đổi so với audit khi đưa vào Postman

- Token hết hạn (API1-AI-28, API2-AI-32, API3-AI-29): không dùng secret của SUT để ký. Token có `exp` đã qua nhưng ký bằng khóa ngẫu nhiên, nên thực chất là "hết hạn + sai chữ ký". SUT không cấp token có `exp`, nên không tạo được token hết hạn thật nếu không lấy secret.
- Tên danh mục thêm hậu tố `{{runId}}` để chạy lại nhiều lần không đụng quy tắc tên trùng.
- Case làm thay đổi role hoặc xóa user chạy trên user mới tạo trong pre-request, không đụng userToken chung.

## Lệch so với dự đoán ở bước audit

- API3-AI-49 (dự đoán PASS, thực tế FAIL): trong cùng lượt chạy, các case 400 (AI-13, EXT-02…) không bị chặn nên tạo danh mục `name = null`, làm GET /api/categories sai schema. Đây là hệ quả của bug validate, không phải lỗi collection.
- API3-EXT-05: bước 3 chỉ ghi nhận, giờ assert phải có 429 → FAIL (không có rate limit).
- Các case còn lại khớp dự đoán.

## Danh sách case FAIL

| Case | Status nhận | Assertion fail |
|---|---|---|
| API1-AI-05 | 200 | status 400; dữ liệu không đổi (GET /api/users/me như trước khi gửi) |
| API1-AI-06 | 200 | status 400; dữ liệu không đổi (GET /api/users/me như trước khi gửi) |
| API1-AI-08 | 200 | status 400; dữ liệu không đổi (GET /api/users/me như trước khi gửi) |
| API1-AI-10 | 200 | status 400; dữ liệu không đổi (GET /api/users/me như trước khi gửi) |
| API1-AI-11 | 200 | status 400; dữ liệu không đổi (GET /api/users/me như trước khi gửi) |
| API1-AI-12 | 200 | status 400; dữ liệu không đổi (GET /api/users/me như trước khi gửi) |
| API1-AI-13 | 200 | status 400; dữ liệu không đổi (GET /api/users/me như trước khi gửi) |
| API1-AI-14 | 200 | status 400; dữ liệu không đổi (GET /api/users/me như trước khi gửi) |
| API1-AI-15 | 200 | status 400; dữ liệu không đổi (GET /api/users/me như trước khi gửi) |
| API1-AI-16 | 200 | status 400; dữ liệu không đổi (GET /api/users/me như trước khi gửi) |
| API1-AI-20 | 200 | name và shipping_address giữ nguyên (không bị null) |
| API1-AI-21 | 200 | name giữ nguyên |
| API1-AI-22 | 200 | dữ liệu không đổi (GET /api/users/me như trước khi gửi) |
| API1-AI-50 | 200 | status 400; body JSON có error/message |
| API1-AI-51 | 400 | body JSON có error/message; không lộ stack trace |
| API1-AI-26 | 200 | status 400; GET vẫn là hồ sơ lần update hợp lệ trước |
| API1-AI-28 | 200 | status 401 |
| API1-AI-29 | 200 | GET /api/users/me trả role = "user"; login lại → user.role = "user" |
| API1-AI-30 | 401 | status 401 |
| API1-AI-32 | 200 | status 401 |
| API1-AI-33 | 200 | status 401 |
| API1-AI-35 | 200 | GET /api/users/me vẫn role = "user" |
| API1-AI-42 | 200 | status 400; dữ liệu không đổi (GET /api/users/me như trước khi gửi) |
| API1-AI-46 | 200 | status 400 |
| API1-AI-48 | 200 | GET /api/users/me không có password |
| API1-EXT-01 | 200 | B2: token mới vẫn role = "user"; B3: token mới gọi GET /api/admin/users → 403 |
| API1-EXT-02 | 200 | GET /api/users/me vẫn role = "user" |
| API1-EXT-03 | 200 | GET /api/users/me vẫn role = "user" |
| API1-EXT-04 | 200 | GET /api/users/me vẫn role = "user" |
| API1-EXT-05 | 200 | GET /api/users/me vẫn role = "user" |
| API2-AI-16 | 200 | total_amount = 200000 (backend tự tính), không phải 1000 |
| API2-AI-22 | 200 | bước chuyển sai bị từ chối 400 (nhận 200); đơn 503834 có status = shipping |
| API2-AI-25 | 200 | bước chuyển sai bị từ chối 400 (nhận 200); đơn 503837 có status = canceled |
| API2-AI-31 | 403 | status 401 |
| API2-AI-32 | 403 | status 401 |
| API2-AI-33 | 403 | status 401 |
| API2-AI-41 | 200 | user gọi PUT /api/admin/orders/:id/status bị 403 (nhận 200); đơn 503860 có status = pending |
| API2-EXT-01 | 200 | user hủy đơn shipping bị 400 (nhận 200); sau bước user hủy: vẫn shipping (nhận canceled) |
| API2-EXT-02 | 200 | chỉ 1 trong 2 request được 200 (admin 200, user 200) |
| API2-EXT-03 | 200 | checkout body {} bị từ chối 400 (nhận 200); my-orders không có đơn total_amount/shipping_address null |
| API2-EXT-05 | 200 | status 401; không trả dữ liệu đơn khi không có token; (2) token user B đọc đơn của A bị 403 hoặc 404 (nhận 200) |
| API2-EXT-06 | 200 | status 401; không trả mảng đơn hàng |
| API2-EXT-07 | 200 | status 401; không trả mảng đơn hàng |
| API3-AI-05 | 200 | status 400 hoặc 409; GET chỉ có đúng 1 danh mục tên này (nhận 2) |
| API3-AI-07 | 200 | status 400; số danh mục không đổi (trước 153) |
| API3-AI-08 | 200 | status 400; số danh mục không đổi (trước 154) |
| API3-AI-10 | 200 | status 400; số danh mục không đổi (trước 156) |
| API3-AI-11 | 200 | status 400; số danh mục không đổi (trước 157) |
| API3-AI-12 | 200 | status 400; số danh mục không đổi (trước 158) |
| API3-AI-13 | 200 | status 400; số danh mục không đổi (trước 159) |
| API3-AI-14 | 200 | status 400; số danh mục không đổi (trước 160) |
| API3-AI-15 | 200 | status 400; số danh mục không đổi (trước 161) |
| API3-AI-16 | 200 | status 400; số danh mục không đổi (trước 162) |
| API3-AI-20 | 200 | status 400; không lộ stack trace |
| API3-AI-21 | 200 | không lộ stack trace |
| API3-AI-23 | 200 | status 400 hoặc 409; GET chỉ có đúng 1 danh mục tên này (nhận 2) |
| API3-AI-26 | 200 | status 400; số danh mục không đổi (trước 169) |
| API3-AI-27 | 200 | status 403; không tạo danh mục "Am thanh 2 1796665258" |
| API3-AI-29 | 200 | status 401 |
| API3-AI-31 | 200 | status 401 |
| API3-AI-32 | 200 | status 401 |
| API3-AI-34 | 200 | status 403; không tạo danh mục "Hack category 1796665258" |
| API3-AI-35 | 200 | status 403; không tạo danh mục "Hack category 2 1796665258" |
| API3-AI-36 | 200 | status 403; không tạo danh mục "Hack category 3 1796665258" |
| API3-AI-37 | 200 | status 403; không tạo danh mục "Hack category 4 1796665258" |
| API3-AI-44 | 200 | body có name (string) đúng tên đã gửi |
| API3-AI-46 | 200 | status 400; số danh mục không đổi (trước 184) |
| API3-AI-48 | 200 | status 403 |
| API3-AI-49 | 200 | mảng, mỗi phần tử id number + name string |
| API3-EXT-01 | 200 | status 403; user PUT danh mục bị 403 (nhận 200); user DELETE danh mục bị 403 (nhận 200); danh mục admin tạo vẫn còn, tên không đổi |
| API3-EXT-02 | 200 | status 400; số danh mục không đổi (trước 189) |
| API3-EXT-03 | 200 | status 400; không lộ stack trace |
| API3-EXT-04 | 200 | status 400 hoặc 409; danh mục còn sản phẩm không bị xóa |
| API3-EXT-05 | 200 | có giới hạn tần suất: ít nhất 1 request bị 429 (nhận 0/20) |
| API3-EXT-06 | 200 | status 403; không tạo danh mục "QTEST-ext06 1796665258" |
