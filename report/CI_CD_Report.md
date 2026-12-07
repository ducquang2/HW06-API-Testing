# CI/CD Report – HW06 (20120359)

## 1. Cấu hình pipeline

File: [`.github/workflows/api-tests.yml`](../.github/workflows/api-tests.yml) (GitHub Actions, runner `ubuntu-latest`).

| Bước | Làm gì |
|---|---|
| Trigger | `push` lên `main` khi đổi `postman/**` hoặc workflow; chạy tay bằng `workflow_dispatch` |
| Checkout | Repo bài làm + SUT `kqanGit/eshop-sut` ghim commit `7dc3e0d` (đúng bản đã test local) |
| Khởi động SUT | `npm ci` trong `sut/backend`, chạy `node server.js` nền, chờ `GET /api/categories` trả 200 (tối đa 30 s). DB được seed mới mỗi lần |
| Chạy test | `npx newman run postman/HW06_20120359_ci.postman_collection.json -e postman/HW06_local.postman_environment.json -r cli,htmlextra` trên `http://localhost:3000` |
| Kết quả | Newman thoát mã ≠ 0 khi có assertion fail → job đỏ. Report HTML + log backend upload thành artifact `newman-ci-report` |

**Collection CI:** collection chính có 75 case FAIL vì lộ bug thật của SUT, nên nếu chạy cả collection thì pipeline luôn đỏ. Vì vậy CI chạy collection lọc theo [`postman/ci-cases.txt`](../postman/ci-cases.txt) (script `postman/src/build-ci.js`): folder Setup + 93 case đang PASS (đóng vai regression test). Expected của các case này giữ nguyên theo spec, không nới cho khớp code. Khi SUT sửa bug, chỉ cần thêm ID vào `ci-cases.txt`.

## 2. Hai lượt chạy mẫu

| Mẫu | Commit | Lượt chạy | Kết quả |
|---|---|---|---|
| Tất cả case pass | [`37d802d`](https://github.com/ducquang2/HW06-API-Testing/commit/37d802d) | [run 47882671036](https://github.com/ducquang2/HW06-API-Testing/actions/runs/47882671036) | ✅ success – 294 request, 268 assertion, 0 fail |
| 1 case fail | [`369aae3`](https://github.com/ducquang2/HW06-API-Testing/commit/369aae3) | [run 47882805662](https://github.com/ducquang2/HW06-API-Testing/actions/runs/47882805662) | ❌ failure – 270 assertion, **1 fail**: `API1-AI-35 GET /api/users/me vẫn role = "user"` |

- Commit `369aae3` chỉ thêm 1 ID `API1-AI-35` vào `ci-cases.txt`: user gửi `role: "admin"` trong `PUT /api/users/me`. Theo SEC-06/FR-04 role phải giữ `user`, nhưng SUT lưu `admin` → đúng 1 case fail.
- Sau đó commit [`116ca1a`](https://github.com/ducquang2/HW06-API-Testing/commit/116ca1a) bỏ lại case này (bug đã log) để `main` xanh: [run 47882980577](https://github.com/ducquang2/HW06-API-Testing/actions/runs/47882980577).
- Lượt đầu tiên [`f37cb23`](https://github.com/ducquang2/HW06-API-Testing/actions/runs/47882449801) đỏ vì lỗi cấu hình (`actions/checkout` không nhận SHA rút gọn), không phải do test; sửa ở `37d802d`.

## 3. Ảnh chụp

- Danh sách lượt chạy: `evidence/ci/ci-runs.png`
- Lượt pass: `evidence/ci/ci-pass.png`
- Lượt fail 1 case: `evidence/ci/ci-fail.png`
- Log Newman của lượt fail (270 assertion, đúng 1 fail ở API1-AI-35): `evidence/ci/ci-fail-detail.png`
