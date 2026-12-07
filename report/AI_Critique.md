# AI Critique – HW06

## 1. AI sai, thiên lệch hoặc thiếu ở đâu?

AI hay tự thêm quy tắc mà spec không có. Nó lấy giới hạn 255 ký tự của sản phẩm (FR-15) áp cho tên danh mục (API3-AI-17..19), assert my-orders phải sắp xếp theo `created_at` (API2-AI-10), và viết expected kiểu "200 hoặc 400" (API1-AI-43, 44). Có case còn test sai API (API1-AI-39 gọi `PUT /api/users/1`). AI cũng không phân biệt 401 với 403 vì spec không ghi mã lỗi. Phần thiếu nặng nhất là bảo mật và trạng thái: AI không nghĩ tới `GET /api/orders/:id` không cần đăng nhập, không nghĩ tới admin và user đổi trạng thái đơn cùng lúc (race condition), và không thử token cũ sau khi xóa tài khoản hoặc reset mật khẩu. Cả 3 lỗi này đều là bug thật (#187, #189, #188).

## 2. Vì sao AI không phát hiện ra?

AI chỉ đọc spec, không chạy request thật, nên khi spec im lặng thì nó tự đoán. Nó sinh case theo kiểu 1 request cho 1 API, nên những lỗi chỉ lộ ra khi ghép nhiều endpoint, nhiều người dùng hoặc thay đổi trạng thái tài khoản thì nó không thấy.

## 3. Nguyên tắc em rút ra

- Expected phải lấy theo spec, kết quả phải chạy thật trên SUT mới tin, không tin AI tự đoán hành vi.
- Review từng case, không duyệt cả file một lần. Nhìn lướt rất dễ bỏ sót chữ "hoặc 400".
- Tự viết các case ghép nhiều API và nhiều người dùng, vì đây là chỗ AI yếu nhất.
- Lỗi AI đã mắc ở API trước thì ghi thành luật đưa vào prompt cho API sau, để nó không lặp lại.
