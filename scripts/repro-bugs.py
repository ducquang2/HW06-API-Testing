# Tái hiện các bug HW06 trên localhost:3000, ghi request/response ra evidence/bugs/<bug>.txt và .html
# Chạy: python3 scripts/repro-bugs.py   (backend phải đang chạy)
import json, os, time, threading, urllib.request, urllib.error, html

BASE = "http://localhost:3000"
SID = "20120359"
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "evidence", "bugs")
os.makedirs(OUT, exist_ok=True)
log = []


def call(method, path, token=None, body=None, ctype="application/json", show=True):
    data = None
    headers = {"X-Student-Id": SID}
    if token:
        headers["Authorization"] = "Bearer " + token
    if body is not None:
        data = (body if isinstance(body, str) else json.dumps(body, ensure_ascii=False)).encode()
        headers["Content-Type"] = ctype
    req = urllib.request.Request(BASE + path, data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req) as r:
            code, text = r.status, r.read().decode()
    except urllib.error.HTTPError as e:
        code, text = e.code, e.read().decode()
    if show:
        auth = " (Bearer " + token[:12] + "…)" if token else " (không token)"
        log.append(f"$ {method} {path}{auth}" + (f"\n  body: {data.decode()}" if data else ""))
        log.append(f"→ {code} {text[:300]}" + ("…" if len(text) > 300 else ""))
    return code, text


def user(tag):
    email = f"quang_bug_{tag}_{int(time.time() * 1000)}@eshop.com"
    call("POST", "/api/register", body={"name": "Quang Bug", "email": email, "password": "Quang1234!"}, show=False)
    _, t = call("POST", "/api/login", body={"email": email, "password": "Quang1234!"}, show=False)
    j = json.loads(t)
    return j["token"], j["user"]["id"], email


def order(tok):
    _, t = call("POST", "/api/checkout", tok, {"total_amount": 200000, "shipping_address": "227 Nguyen Van Cu"}, show=False)
    return json.loads(t)["orderId"]


ADMIN = json.loads(call("POST", "/api/login", body={"email": "admin@eshop.com", "password": "Admin123!"}, show=False)[1])["token"]


def note(s):
    log.append("# " + s)


def save(name, title, cases):
    text = "\n".join(log).replace(os.path.expanduser("~"), "~")  # không lộ đường dẫn máy cá nhân
    open(os.path.join(OUT, name + ".txt"), "w").write(text + "\n")
    page = f"""<!doctype html><meta charset=utf-8><body style="margin:0;background:#1e1e1e;color:#ddd;font:14px/1.5 Menlo,monospace;padding:20px;width:1100px">
<div style="color:#fff;font:bold 17px -apple-system,sans-serif;margin-bottom:4px">{html.escape(title)}</div>
<div style="color:#9aa;font:13px -apple-system,sans-serif;margin-bottom:12px">Tái hiện trên {BASE} · header X-Student-Id: {SID} · {time.strftime('%Y-%m-%d %H:%M')} · Case Newman FAIL: {html.escape(cases)}</div>
<pre style="white-space:pre-wrap;margin:0">{html.escape(text)}</pre></body>"""
    open(os.path.join(OUT, name + ".html"), "w").write(page)
    log.clear()


# B1 partial update ghi NULL
tok, _, _ = user("b1")
call("PUT", "/api/users/me", tok, {"name": "Nguyen Van A", "shipping_address": "123 Le Loi", "phone": "0912345678"})
note("Chỉ gửi phone:")
call("PUT", "/api/users/me", tok, {"phone": "0987654321"})
call("GET", "/api/users/me", tok)
note("→ name và shipping_address bị ghi thành null")
save("B01-partial-update-null", "PUT /api/users/me: field không gửi bị ghi NULL", "API1-AI-20, API1-AI-21, API1-AI-22")

# B2 name rỗng / khoảng trắng
tok, _, _ = user("b2")
call("PUT", "/api/users/me", tok, {"name": "", "shipping_address": "123 Le Loi", "phone": "0912345678"})
call("PUT", "/api/users/me", tok, {"name": "   ", "shipping_address": "123 Le Loi", "phone": "0912345678"})
call("GET", "/api/users/me", tok)
note("→ mong 400, nhưng 200 và name lưu '   '")
save("B02-empty-name", "PUT /api/users/me nhận name rỗng / toàn khoảng trắng", "API1-AI-05, API1-AI-06")

# B3 token sai → 403 thay vì 401
bad = "abc.def.ghi"
call("GET", "/api/users/me", bad)
call("GET", "/api/orders/my-orders", bad)
call("POST", "/api/categories", bad, {"name": "x"})
note("→ cả 3 trả 403 Forbidden; token không hợp lệ phải là 401 Unauthorized")
save("B03-invalid-token-403", "Token sai/hết hạn/bị sửa trả 403 thay vì 401", "API1-AI-32, API1-AI-33, API2-AI-31..33, API3-AI-29, API3-AI-31, API3-AI-32")

# B4 user hủy đơn đang shipping
tok, _, _ = user("b4")
oid = order(tok)
call("PUT", f"/api/admin/orders/{oid}/status", ADMIN, {"status": "confirmed"})
call("PUT", f"/api/admin/orders/{oid}/status", ADMIN, {"status": "shipping"})
note("User hủy đơn đang giao:")
call("PUT", f"/api/orders/{oid}/cancel", tok)
call("GET", "/api/orders/my-orders", tok)
note("→ mong 400, nhưng 200 và đơn thành canceled")
save("B04-cancel-shipping", "User hủy được đơn đang shipping (FR-10)", "API2-AI-22, API2-EXT-01")

# B5 canceled → delivered
tok, _, _ = user("b5")
oid = order(tok)
call("PUT", f"/api/orders/{oid}/cancel", tok)
note("Admin chuyển đơn đã hủy sang delivered:")
call("PUT", f"/api/admin/orders/{oid}/status", ADMIN, {"status": "delivered"})
call("GET", "/api/orders/my-orders", tok)
note("→ mong 400, nhưng 200 và đơn thành delivered")
save("B05-canceled-to-delivered", "Admin chuyển được đơn canceled → delivered (FR-10)", "API2-AI-25")

# B6 user thường đổi trạng thái đơn qua API admin
tok, _, _ = user("b6")
oid = order(tok)
note("Dùng token user thường gọi API admin:")
call("PUT", f"/api/admin/orders/{oid}/status", tok, {"status": "confirmed"})
call("GET", "/api/orders/my-orders", tok)
note("→ mong 403, nhưng 200 và đơn thành confirmed")
save("B06-admin-status-no-role", "PUT /api/admin/orders/:id/status không kiểm tra role admin", "API2-AI-41")

# B7 GET /api/orders/:id không xác thực
tokA, _, _ = user("b7a")
tokB, _, _ = user("b7b")
oid = order(tokA)
call("GET", f"/api/orders/{oid}")
call("GET", f"/api/orders/{oid}", tokB)
note("→ không token và token user B đều đọc được đơn của A (mong 401 / 403-404)")
save("B07-order-detail-no-auth", "GET /api/orders/:id không yêu cầu đăng nhập, ai cũng đọc được đơn", "API2-EXT-05")

# B8 token cũ vẫn dùng được sau khi xóa user / reset mật khẩu
tok, uid, _ = user("b8a")
order(tok)
call("DELETE", f"/api/admin/users/{uid}", ADMIN)
call("GET", "/api/orders/my-orders", tok)
note("→ user đã bị xóa vẫn dùng token cũ được (mong 401)")
tok, _, email = user("b8b")
order(tok)
_, t = call("POST", "/api/forgot-password", body={"email": email})
call("POST", "/api/reset-password", body={"email": email, "resetToken": json.loads(t)["resetToken"], "newPassword": "QuangNew123!"})
call("GET", "/api/orders/my-orders", tok)
note("→ sau khi đổi mật khẩu, token cũ vẫn dùng được (mong 401)")
save("B08-token-not-revoked", "Token cũ vẫn hợp lệ sau khi xóa user hoặc reset mật khẩu", "API2-EXT-06, API2-EXT-07, API1-AI-30")

# B9 race: admin confirm và user cancel cùng lúc
tok, _, _ = user("b9")
oid = order(tok)
res = {}
th = [threading.Thread(target=lambda: res.__setitem__("admin", call("PUT", f"/api/admin/orders/{oid}/status", ADMIN, {"status": "confirmed"}, show=False))),
      threading.Thread(target=lambda: res.__setitem__("user", call("PUT", f"/api/orders/{oid}/cancel", tok, show=False)))]
[x.start() for x in th]
[x.join() for x in th]
note(f"Gửi song song: admin confirmed và user cancel đơn {oid}")
log.append(f"→ admin: {res['admin'][0]} {res['admin'][1]}")
log.append(f"→ user:  {res['user'][0]} {res['user'][1]}")
call("GET", "/api/orders/my-orders", tok)
note("→ cả 2 đều 200 nhưng chỉ 1 thay đổi được giữ (mong 1 request bị từ chối)")
save("B09-race-status", "Admin xác nhận và user hủy cùng lúc: cả 2 đều nhận 200", "API2-EXT-02")

# B10 body sai định dạng → 500/400 lộ stack trace
call("POST", "/api/categories", ADMIN, "name=QTEST-form", ctype="application/x-www-form-urlencoded")
call("PUT", "/api/users/me", tok, '{"name": "abc"', ctype="application/json")
note("→ trả trang HTML có stack trace và đường dẫn file trên server (mong 400 JSON gọn)")
save("B10-stack-trace", "Body sai định dạng trả 500/400 kèm stack trace", "API1-AI-51, API3-AI-20, API3-AI-21, API3-EXT-03")
print("done", sorted(os.listdir(OUT)))
