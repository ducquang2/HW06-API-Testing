# AI-driven API Test Generator – Pseudocode

Mỗi khối dưới đây ứng với 1 thành phần trong sơ đồ `skill/diagram.png`. Quy trình lấy từ cách em đã làm ở Bước 1–4 của bài: sinh từng vòng (không 1 prompt chung), tự kiểm, người review, rồi mới chuyển sang Postman.

## 0. Đầu vào / đầu ra

```
INPUT:
    spec_md      = đọc "api_specification.md"
    readme_md    = đọc "README.md"            # FR-xx, SEC-01..07
    endpoint     = "PUT /api/users/me"        # API cần sinh test
    known_errors = đọc "skill/known-ai-errors.md" (có thể rỗng)   # lỗi AI hay mắc, tích lũy từ các lần review trước

OUTPUT:
    testcases/<api>/ai-generated.csv
    testcases/<api>/audited.csv  (+ extended.csv)
    postman/<collection>.json
    reports/newman/<report>.html
    bug_candidates.md
```

## 1. Spec Parser – cắt đúng phần spec của endpoint

```
function parse_spec(spec_md, readme_md, endpoint):
    method, path = split(endpoint)
    section  = tìm mục trong spec_md có dòng "Endpoint: {method} {path}"
    body     = khối JSON trong section (nếu có)
    auth     = "Bearer token" nếu section nằm dưới mục yêu cầu token, ngược lại "none"
    admin    = path bắt đầu "/api/admin" hoặc thuộc mục Web Admin
    fr_ids   = các FR trong readme_md nhắc tới path/tính năng này      # vd FR-04
    fr_text  = nội dung các FR đó
    sec_text = bảng SEC-01..07 trong readme_md
    related  = các endpoint khác cần để setup (login, checkout, đổi trạng thái...)
    return Context(method, path, body, auth, admin, fr_ids, fr_text, sec_text, related)
```

## 2. Prompt Builder – 4 vòng riêng

```
ROUNDS = [
    ("Domain",   "Phân vùng tương đương + giá trị biên cho TỪNG field trong body/query; thiếu field, body rỗng, sai kiểu"),
    ("State",    "Trạng thái tài nguyên trước/sau request, gọi nhiều lần, token/role thay đổi; FR-10 nếu API dính tới đơn hàng, không thì ghi N/A"),
    ("Security", "SEC-01..07: thiếu/sai/hết hạn token, role user gọi API admin, IDOR, SQLi, XSS, mass assignment"),
    ("Schema",   "Cấu trúc response 2xx và lỗi: field bắt buộc, kiểu dữ liệu, Content-Type, không lộ field nhạy cảm"),
]

RULES = """
- Expected theo spec/FR, KHÔNG theo code.
- Mỗi case đúng 1 expected status (trừ khi spec cho phép 2 giá trị như 200/201).
- Không tự đặt giới hạn mà spec không ghi (độ dài, mã 409, thứ tự sắp xếp...). Nếu cần giả định thì ghi rõ "GIẢ ĐỊNH".
- Thiếu token / token sai → 401; đủ token nhưng không đủ quyền → 403; dữ liệu sai → 400.
- Case âm phải có bước GET kiểm tra dữ liệu không đổi.
- Precondition phải nói cách tạo dữ liệu (user riêng, đơn ở trạng thái X...).
- Xuất CSV đúng cột: ID,Vòng,Nhóm,Tiêu đề,Precondition,Method,Endpoint,Headers,Body,Expected status,Expected response / assertion,Kỹ thuật
"""

function build_prompt(ctx, round, previous_cases, known_errors):
    return join(
        "Endpoint:", ctx.method, ctx.path, "Body mẫu:", ctx.body, "Auth:", ctx.auth,
        "Yêu cầu chức năng:", ctx.fr_text, "Yêu cầu bảo mật:", ctx.sec_text,
        "Endpoint hỗ trợ setup:", ctx.related,
        "Vòng này:", round.name, "-", round.focus,
        "Quy tắc:", RULES,
        "Tránh các lỗi đã gặp:", known_errors,
        "Đã có các case sau, không sinh trùng ý:", titles(previous_cases))
```

## 3. LLM Generator + 4. Validator (vòng lặp tự kiểm)

```
function generate(ctx, known_errors):
    cases = []
    for round in ROUNDS:
        prompt = build_prompt(ctx, round, cases, known_errors)
        for attempt in 1..3:
            raw   = call_llm(prompt)
            batch = parse_csv(raw)
            problems = validate(batch, ctx)
            if problems is empty: break
            prompt = prompt + "\nSửa các lỗi sau rồi xuất lại:\n" + problems
        log_audit(tool="LLM", time=now(), prompt=prompt, output=summary(batch))   # cho AI Audit Report
        cases += batch
    renumber(cases, prefix = api_short_name(ctx) + "-AI-")
    save_csv("ai-generated.csv", cases)
    return cases

function validate(batch, ctx):
    problems = []
    for c in batch:
        if thiếu cột bắt buộc(c):                    problems += c.ID + ": thiếu cột"
        if c.ID trùng:                                problems += c.ID + ": trùng ID"
        if c.Expected_status chứa "hoặc" hay "/" và không phải "200/201":
                                                      problems += c.ID + ": expected mơ hồ"
        if c chứa số giới hạn không có trong ctx (255, 409, "sắp xếp"...) và không ghi "GIẢ ĐỊNH":
                                                      problems += c.ID + ": giả định không có căn cứ"
        if c.Endpoint khác ctx.path và không phải bước setup:
                                                      problems += c.ID + ": test sai API"
        if c là case âm và assertion không có bước kiểm tra lại dữ liệu:
                                                      problems += c.ID + ": thiếu assertion dữ liệu không đổi"
    if số case < 35:                                  problems += "chưa đủ 35 case"
    return problems
```

## 5. Human Review (người làm, không tự động)

```
function human_review(cases, ctx):
    for c in cases:
        c.label, c.reason = NGƯỜI chọn VALID / INVALID / INCOMPLETE và ghi lý do
        if c.label != VALID:
            c.fixed = NGƯỜI sửa expected / precondition / assertion
    extended = NGƯỜI thêm ≥ 5 case AI bỏ sót (chuỗi nhiều API, biến thể payload, nhiều actor cùng lúc...)
               + ghi "Vì sao AI bỏ sót" cho từng case
    save_csv("audited.csv", cases); save_csv("extended.csv", extended)

    # vòng phản hồi: lỗi AI hay lặp lại được đưa vào prompt lần sau
    for pattern in nhóm_lỗi_thường_gặp(cases where label != VALID):
        append("skill/known-ai-errors.md", pattern)
    return cases, extended
```

## 6. Collection Builder

```
function build_collection(cases, extended):
    col = new PostmanCollection()
    col.prerequest = 'pm.request.headers.add({key:"X-Student-Id", value: pm.environment.get("studentId")});
                      console.log("X-Student-Id:", pm.environment.get("studentId"));'
    col.add_folder("00 Setup", [login admin, đăng ký + login user A, user B])   # tự tạo dữ liệu → chạy lại được trên DB mới
    for c in (cases where label != "bỏ") + extended:
        req = request(c.Method, c.Endpoint, c.Headers, c.Body)
        if c cần dữ liệu riêng (đổi role, xóa user, đơn ở trạng thái X):
            req.prerequest = các pm.sendRequest tạo user/đơn riêng
        req.tests = [ status == c.expected_status,
                      schema / field theo c.assertion,
                      GET lại kiểm tra dữ liệu nếu case âm ]
        col.folder(api, c.Nhóm).add(name = c.ID + " " + c.Tiêu_đề, req)
    save_json("postman/<collection>.json", col)
    return col
```

## 7. Runner + kết quả

```
function run(col):
    report = newman.run(col, env = "localhost", reporters = ["cli", "htmlextra"])
    for item in report.failed_items:
        if lỗi nằm ở setup hoặc script:   sửa collection, chạy lại       # FAIL phải là do SUT, không phải do test
        else:                              bug_candidates += (item.ID, expected, actual)
    ci_cases = report.passed_items                                      # đưa vào GitHub Actions làm regression
    return bug_candidates

# chương trình chính
ctx = parse_spec(spec_md, readme_md, endpoint)
cases = generate(ctx, known_errors)
cases, extended = human_review(cases, ctx)
col = build_collection(cases, extended)
bugs = run(col)
write("bug_candidates.md", bugs)        # người xác minh lại rồi mới log GitHub Issues
```

## Quyết định thiết kế

| Quyết định | Lý do (rút từ lúc làm bài) |
|---|---|
| Sinh theo 4 vòng thay vì 1 prompt | 1 prompt dễ thiếu nhóm security/state; đề cũng yêu cầu dẫn từng bước |
| Validator tự động trước khi tới người | Các lỗi lặp nhiều nhất (expected "A hoặc B", giới hạn 255 tự bịa, case test sai API) bắt được bằng luật đơn giản |
| Human Review là bước bắt buộc, không tự động hóa | Nhãn VALID/INVALID cần đối chiếu spec với hiểu biết nghiệp vụ; AI tự chấm dễ đồng ý với chính nó |
| `known-ai-errors.md` làm vòng phản hồi | Lỗi đã gặp ở API trước được nhắc trong prompt API sau |
| Collection tự tạo dữ liệu trong Setup | Chạy được nhiều lần và chạy được trong CI với DB mới seed |
| Expected theo spec, không theo code | Nếu viết theo code thì test luôn pass và không tìm ra bug |
