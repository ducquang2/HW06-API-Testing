/* eslint-disable */
// Định nghĩa từng case. pre/test là function chỉ để lấy source (toString), không chạy ở đây.
// Trong pre/test dùng được các helper trong build.js (send, must, newUser, me, t, status, ...).

const J = (o) => JSON.stringify(o);
const VALID = { name: 'Nguyen Van A', shipping_address: '123 Le Loi, Q1, TP.HCM', phone: '0912345678' };

// ===== template dùng lại =====
const PRE_BASE = async () => { await setBaseline(); };
const T_OK_FIELDS = async () => {
  status(200); msgBody();
  const p = await me(); const s = sent();
  t('GET /api/users/me trả đúng giá trị mới', () => { for (const k of ['name', 'shipping_address', 'phone']) if (k in s) pm.expect(p[k]).to.eql(s[k]); });
};
const T_400_SAME = async () => { status(400); errBody(); sameAsB(await me()); };
const T_401_SAME = async () => { status(401); errBody(); sameAsB(await me()); };
const PRE_ISO = async () => { const u = await newUser('iso'); pm.variables.set('caseToken', u.token); pm.variables.set('caseEmail', u.email); };
const T_ROLE_USER = async () => { status(200); const p = await me(V('caseToken')); t('GET /api/users/me vẫn role = "user"', () => pm.expect(p.role).to.eql('user')); };

// API2
const T_EMPTY = async () => { status(200); t('body là mảng rỗng []', () => pm.expect(pm.response.json()).to.eql([])); };
const PRE_FRESH = async () => { const u = await newUser('ord'); pm.variables.set('caseToken', u.token); pm.variables.set('caseUserId', u.id); };
const preStatus = (st) => async () => { const id = await checkout(); await toStatus(id, '__ST__'); pm.variables.set('orderId', id); };
const T_STATUS = async () => { status(200); orderStatus(V('orderId'), '__ST__'); };
const sub = (fn, st) => ({ toString: () => fn.toString().split('__ST__').join(st) });
// đơn ở trạng thái from, rồi gọi action (bị cấm theo FR-10), lưu status trả về
const preBad = async () => { const id = await checkout(); await toStatus(id, '__FROM__'); const r = __ACTION__; pm.variables.set('orderId', id); pm.variables.set('actionCode', r.code); };
const T_BAD = async () => { status(200); t('bước chuyển sai bị từ chối 400 (nhận ' + V('actionCode') + ')', () => pm.expect(Number(V('actionCode'))).to.eql(400)); orderStatus(V('orderId'), '__FROM__'); };
const bad = (from, action) => ({
  pre: { toString: () => preBad.toString().split('__FROM__').join(from).split('__ACTION__').join(action) },
  test: { toString: () => T_BAD.toString().split('__FROM__').join(from) },
});

// API3
const T_CREATED = async () => { await created(); };
const T_400_NOCAT = async () => { status(400); errBody(); await countSame(); };
const PRE_COUNT = async () => { await saveCount(); };
const PRE_DELNAME = async () => { await delByName(JSON.parse(pm.variables.replaceIn(pm.request.body.raw)).name); };
const T_NOT_CREATED = (code) => ({ toString: () => (async () => { status(__C__); errBody(); await notCreated(sent().name); }).toString().replace('__C__', code) });

function build({ makeItem, folder }) {
  const I = (c) => makeItem(c);

  // ================= 00 Setup =================
  const setup = folder('00 Setup', [
    I({ id: 'SETUP-01', title: 'Login admin (lấy adminToken)', method: 'POST', url: '{{baseUrl}}/api/login',
      headers: [{ key: 'Content-Type', value: 'application/json' }],
      body: '{"email": "{{adminEmail}}", "password": "{{adminPassword}}"}',
      test: async () => {
        status(200);
        const b = pm.response.json();
        t('có token', () => pm.expect(b.token).to.be.a('string'));
        pm.environment.set('adminToken', b.token); pm.environment.set('adminId', b.user.id);
      } }),
    I({ id: 'SETUP-02', title: 'Đăng ký user A mới (quang_nm_{{$timestamp}})', method: 'POST', url: '{{baseUrl}}/api/register',
      headers: [{ key: 'Content-Type', value: 'application/json' }],
      body: '{"name": "Quang NM", "email": "{{userEmail}}", "password": "{{userPassword}}"}',
      pre: async () => {
        const ts = pm.variables.replaceIn('{{$timestamp}}');
        pm.environment.set('runId', ts);
        pm.environment.set('userEmail', 'quang_nm_' + ts + '@eshop.com');
        pm.environment.set('userBEmail', 'quang_nm_b_' + ts + '@eshop.com');
      },
      test: async () => { status(200); pm.environment.set('userId', pm.response.json().id); } }),
    I({ id: 'SETUP-03', title: 'Login user A (lấy userToken)', method: 'POST', url: '{{baseUrl}}/api/login',
      headers: [{ key: 'Content-Type', value: 'application/json' }],
      body: '{"email": "{{userEmail}}", "password": "{{userPassword}}"}',
      test: async () => { status(200); pm.environment.set('userToken', pm.response.json().token); } }),
    I({ id: 'SETUP-04', title: 'Đăng ký user B (test IDOR)', method: 'POST', url: '{{baseUrl}}/api/register',
      headers: [{ key: 'Content-Type', value: 'application/json' }],
      body: '{"name": "Quang NM B", "email": "{{userBEmail}}", "password": "{{userPassword}}"}',
      test: async () => { status(200); pm.environment.set('userBId', pm.response.json().id); } }),
    I({ id: 'SETUP-05', title: 'Login user B (lấy userBToken)', method: 'POST', url: '{{baseUrl}}/api/login',
      headers: [{ key: 'Content-Type', value: 'application/json' }],
      body: '{"email": "{{userBEmail}}", "password": "{{userPassword}}"}',
      test: async () => { status(200); pm.environment.set('userBToken', pm.response.json().token); } }),
  ]);

  // ================= API1 =================
  const a1 = (id, o) => I(Object.assign({ id }, o));
  const api1 = folder('API1 PUT /api/users/me', [
    folder('Domain', [
      a1('API1-AI-01', { test: T_OK_FIELDS }),
      a1('API1-AI-02', { test: T_OK_FIELDS }),
      a1('API1-AI-03', { test: T_OK_FIELDS }),
      a1('API1-AI-04', { test: T_OK_FIELDS }),
      a1('API1-AI-05', { pre: PRE_BASE, test: T_400_SAME }),
      a1('API1-AI-06', { pre: PRE_BASE, test: T_400_SAME }),
      a1('API1-AI-07', { test: T_OK_FIELDS }),
      a1('API1-AI-08', { pre: PRE_BASE, test: T_400_SAME }),
      a1('API1-AI-09', { test: T_OK_FIELDS }),
      ...['10', '11', '12', '13', '14', '15', '16'].map(n => a1('API1-AI-' + n, { pre: PRE_BASE, test: T_400_SAME })),
      a1('API1-AI-17', { test: T_OK_FIELDS }),
      a1('API1-AI-18', { test: T_OK_FIELDS }),
      a1('API1-AI-19', { test: T_OK_FIELDS }),
      a1('API1-AI-20', { pre: PRE_BASE, test: async () => {
        status(200); const p = await me();
        t('phone đổi thành 0987654321', () => pm.expect(p.phone).to.eql('0987654321'));
        t('name và shipping_address giữ nguyên (không bị null)', () => { pm.expect(p.name).to.eql(B.name); pm.expect(p.shipping_address).to.eql(B.shipping_address); });
      } }),
      a1('API1-AI-21', { pre: PRE_BASE, test: async () => {
        status(200); const p = await me(); const s = sent();
        t('name giữ nguyên', () => pm.expect(p.name).to.eql(B.name));
        t('phone, shipping_address được cập nhật', () => { pm.expect(p.phone).to.eql(s.phone); pm.expect(p.shipping_address).to.eql(s.shipping_address); });
      } }),
      a1('API1-AI-22', { pre: PRE_BASE, test: async () => { status(200); msgBody(); sameAsB(await me()); } }),
      a1('API1-AI-50', { pre: PRE_BASE, test: T_400_SAME }),
      a1('API1-AI-51', { test: async () => { status(400); errBody(); noStack(); } }),
    ]),
    folder('State', [
      a1('API1-AI-23', { pre: async () => { await setBaseline(); pm.variables.set('beforeName', (await me()).name); }, test: async () => {
        t('GET trước khi PUT thấy giá trị cũ', () => pm.expect(V('beforeName')).to.eql(B.name));
        status(200); const p = await me();
        t('GET sau khi PUT thấy name = "State Test 1"', () => pm.expect(p.name).to.eql('State Test 1'));
      } }),
      a1('API1-AI-24', { pre: async () => {
        const r = await send('PUT', '/api/users/me', env('userToken'), { name: 'Lan 1', shipping_address: '123 Le Loi, Q1, TP.HCM', phone: '0912345678' });
        pm.variables.set('code1', r.code); pm.variables.set('name1', (await me()).name);
      }, test: async () => {
        t('lần 1 (name = "Lan 1") trả 200 và GET ra "Lan 1"', () => { pm.expect(Number(V('code1'))).to.eql(200); pm.expect(V('name1')).to.eql('Lan 1'); });
        status(200); const p = await me();
        t('GET trả name = "Lan 2" (last write wins)', () => pm.expect(p.name).to.eql('Lan 2'));
      } }),
      a1('API1-AI-25', { pre: async () => {
        const r = await send('PUT', '/api/users/me', env('userToken'), pm.request.body.raw);
        pm.variables.set('code1', r.code);
      }, test: async () => {
        t('lần 1 trả 200', () => pm.expect(Number(V('code1'))).to.eql(200));
        status(200); const p = await me(); const s = sent();
        t('dữ liệu sau 2 lần giống body đã gửi', () => pm.expect({ name: p.name, shipping_address: p.shipping_address, phone: p.phone }).to.eql(s));
      } }),
      a1('API1-AI-26', { pre: async () => {
        must(await send('PUT', '/api/users/me', env('userToken'), { name: 'Nguyen Van A', shipping_address: '123 Le Loi, Q1, TP.HCM', phone: '0912345678' }), 200, 'PUT hợp lệ trước');
      }, test: async () => {
        status(400); const p = await me();
        t('GET vẫn là hồ sơ lần update hợp lệ trước', () => { pm.expect(p.name).to.eql('Nguyen Van A'); pm.expect(p.phone).to.eql('0912345678'); });
      } }),
      a1('API1-AI-27', { test: async () => {
        status(200);
        const r = must(await login(env('userEmail'), env('userPassword')), 200, 'login lại user A');
        t('login lại thấy user.name = "Ten Sau Login"', () => pm.expect(r.json().user.name).to.eql('Ten Sau Login'));
      } }),
      a1('API1-AI-28', { auth: 'Bearer {{caseToken}}', pre: async () => {
        await setBaseline(); pm.variables.set('caseToken', expiredToken(env('userId'), 'user'));
      }, test: T_401_SAME }),
      a1('API1-AI-29', { auth: 'Bearer {{caseToken}}', note: 'Chạy trên user riêng (tạo trong pre-request) để role=admin không làm bẩn userToken chung.', pre: PRE_ISO, test: async () => {
        status(200);
        const p = await me(V('caseToken'));
        t('GET /api/users/me trả role = "user"', () => pm.expect(p.role).to.eql('user'));
        const r = must(await login(V('caseEmail'), env('userPassword')), 200, 'login lại');
        t('login lại → user.role = "user"', () => pm.expect(r.json().user.role).to.eql('user'));
      } }),
      a1('API1-AI-30', { auth: 'Bearer {{caseToken}}', pre: async () => {
        const u = await newUser('del');
        must(await send('DELETE', '/api/admin/users/' + u.id, env('adminToken')), 200, 'admin xóa user tạm');
        pm.variables.set('caseToken', u.token); pm.variables.set('caseEmail', u.email);
      }, test: async () => {
        status(401); errBody();
        const r = await login(V('caseEmail'), env('userPassword'));
        t('login lại bằng email user tạm vẫn thất bại', () => pm.expect(r.code).to.not.eql(200));
      } }),
    ]),
    folder('Security', [
      a1('API1-AI-31', { pre: PRE_BASE, test: T_401_SAME }),
      a1('API1-AI-32', { pre: PRE_BASE, test: T_401_SAME }),
      a1('API1-AI-33', { auth: 'Bearer {{caseToken}}', pre: async () => {
        await setBaseline(); pm.variables.set('caseToken', tamper(env('userToken'), { role: 'admin' }));
      }, test: async () => {
        status(401); errBody(); const p = await me(); sameAsB(p);
        t('role vẫn "user"', () => pm.expect(p.role).to.eql('user'));
      } }),
      a1('API1-AI-34', { pre: PRE_BASE, test: T_401_SAME }),
      a1('API1-AI-35', { auth: 'Bearer {{caseToken}}', note: 'User riêng để không nâng quyền user A.', pre: PRE_ISO, test: T_ROLE_USER }),
      a1('API1-AI-36', { auth: 'Bearer {{caseToken}}', note: 'User riêng; email hacked có hậu tố runId để chạy lại được.',
        body: '{"name": "Nguyen Van A", "shipping_address": "123 Le Loi, Q1, TP.HCM", "phone": "0912345678", "email": "hacked_{{runId}}@eshop.com"}',
        pre: PRE_ISO, test: async () => {
          status(200); const p = await me(V('caseToken'));
          t('GET vẫn email cũ', () => pm.expect(p.email).to.eql(V('caseEmail')));
          const r = await login(sent().email, env('userPassword'));
          t('không login được bằng email hacked', () => pm.expect(r.code).to.not.eql(200));
        } }),
      a1('API1-AI-37', { auth: 'Bearer {{caseToken}}', note: 'User riêng để nếu password bị đổi thì không ảnh hưởng user A.', pre: PRE_ISO, test: async () => {
        status(200);
        const r = await login(V('caseEmail'), env('userPassword'));
        t('vẫn login được bằng mật khẩu cũ', () => pm.expect(r.code).to.eql(200));
      } }),
      a1('API1-AI-38', { body: '{"name": "Hacked Admin", "shipping_address": "123 Le Loi, Q1, TP.HCM", "phone": "0912345678", "id": {{adminId}}}',
        note: 'Dùng id của admin lấy từ login (DB seed là 1).',
        pre: async () => { pm.variables.set('adminName', (await me(env('adminToken'))).name); },
        test: async () => {
          status(200);
          const p = await me();
          t('hồ sơ của chính user A có name = "Hacked Admin"', () => pm.expect(p.name).to.eql('Hacked Admin'));
          const a = await me(env('adminToken'));
          t('hồ sơ admin không đổi', () => pm.expect(a.name).to.eql(V('adminName')));
        } }),
      a1('API1-AI-40', { pre: async () => { pm.variables.set('adminName', (await me(env('adminToken'))).name); }, test: async () => {
        status(200); const p = await me();
        t('name lưu nguyên chuỗi SQLi', () => pm.expect(p.name).to.eql(sent().name));
        const a = await me(env('adminToken'));
        t('user khác (admin) không bị đổi', () => pm.expect(a.name).to.eql(V('adminName')));
      } }),
      a1('API1-AI-41', { test: async () => {
        status(200); const p = await me();
        t('shipping_address lưu nguyên chuỗi SQLi', () => pm.expect(p.shipping_address).to.eql(sent().shipping_address));
        t('role vẫn "user"', () => pm.expect(p.role).to.eql('user'));
      } }),
      a1('API1-AI-42', { pre: PRE_BASE, test: T_400_SAME }),
      a1('API1-AI-43', { test: T_OK_FIELDS }),
      a1('API1-AI-44', { test: T_OK_FIELDS }),
    ]),
    folder('Schema', [
      a1('API1-AI-45', { test: async () => {
        status(200); isJson(); msgBody();
        t('response không chứa password', () => pm.expect(pm.response.json()).to.not.have.property('password'));
      } }),
      a1('API1-AI-46', { test: async () => { status(400); isJson(); errBody(); noStack(); } }),
      a1('API1-AI-47', { test: async () => { status(401); isJson(); errBody(); } }),
      a1('API1-AI-48', { test: async () => {
        status(200);
        const r = must(await send('GET', '/api/users/me', env('userToken')), 200, 'GET /api/users/me');
        const PROFILE = { type: 'object', required: ['id', 'name', 'email', 'phone', 'shipping_address', 'role'],
          properties: { id: { type: 'number' }, name: { type: 'string' }, email: { type: 'string' }, phone: { type: 'string' }, shipping_address: { type: 'string' }, role: { type: 'string' } } };
        const p = r.json();
        t('GET /api/users/me đúng schema (id number, các field string)', () => pm.expect(tv4.validate(p, PROFILE), JSON.stringify(tv4.error)).to.be.true);
        t('GET /api/users/me không có password', () => pm.expect(p).to.not.have.property('password'));
      } }),
      a1('API1-AI-49', { test: async () => {
        status(200); const p = await me();
        t('phone là string "0912345678" (giữ số 0 đầu)', () => { pm.expect(p.phone).to.be.a('string'); pm.expect(p.phone).to.eql('0912345678'); });
      } }),
    ]),
    folder('Extended', [
      a1('API1-EXT-01', { auth: 'Bearer {{caseToken}}', pre: PRE_ISO, test: async () => {
        status(200);
        const r = must(await login(V('caseEmail'), env('userPassword')), 200, 'login lại');
        const tok = r.json().token;
        t('B2: token mới vẫn role = "user"', () => pm.expect(jwtPayload(tok).role).to.eql('user'));
        const a = await send('GET', '/api/admin/users', tok);
        t('B3: token mới gọi GET /api/admin/users → 403', () => pm.expect(a.code).to.eql(403));
      } }),
      a1('API1-EXT-02', { auth: 'Bearer {{caseToken}}', pre: PRE_ISO, test: T_ROLE_USER }),
      a1('API1-EXT-03', { auth: 'Bearer {{caseToken}}', pre: PRE_ISO, test: T_ROLE_USER }),
      a1('API1-EXT-04', { auth: 'Bearer {{caseToken}}', pre: PRE_ISO, test: T_ROLE_USER }),
      a1('API1-EXT-05', { auth: 'Bearer {{caseToken}}', pre: PRE_ISO, test: async () => {
        statusIn([200, 400]); const p = await me(V('caseToken'));
        t('GET /api/users/me vẫn role = "user"', () => pm.expect(p.role).to.eql('user'));
      } }),
      a1('API1-EXT-06', { auth: 'Bearer {{caseToken}}', body: '{"name": "Quang Ext", "shipping_address": "1 Le Loi", "phone": "0912345678", "__proto__": {"role": "admin"}}',
        note: 'Lần 2 (constructor.prototype) gửi bằng pm.sendRequest trong test script.', pre: PRE_ISO, test: async () => {
          status(200);
          const r2 = await send('PUT', '/api/users/me', V('caseToken'), '{"name": "Quang Ext", "shipping_address": "1 Le Loi", "phone": "0912345678", "constructor": {"prototype": {"role": "admin"}}}');
          t('lần 2 (constructor.prototype) trả 200', () => pm.expect(r2.code).to.eql(200));
          const p = await me(V('caseToken'));
          t('sau 2 lần vẫn role = "user"', () => pm.expect(p.role).to.eql('user'));
        } }),
      a1('API1-EXT-07', { auth: 'Bearer {{caseToken}}', pre: PRE_ISO, test: async () => {
        status(200);
        const r = await send('POST', '/api/reset-password', null, { email: V('caseEmail'), resetToken: '1234', newPassword: 'Hacked123!' });
        t('B2: reset-password với resetToken "1234" → 400', () => pm.expect(r.code).to.eql(400));
        const l = await login(V('caseEmail'), env('userPassword'));
        t('mật khẩu cũ vẫn login được', () => pm.expect(l.code).to.eql(200));
      } }),
    ]),
  ]);

  // ================= API2 =================
  const a2 = (id, o) => I(Object.assign({ id }, o));
  const FRESH = { auth: 'Bearer {{caseToken}}', note: 'Dùng user mới tạo trong pre-request để đếm số đơn chính xác.' };
  const api2 = folder('API2 GET /api/orders/my-orders', [
    folder('Domain', [
      a2('API2-AI-01', Object.assign({}, FRESH, { pre: PRE_FRESH, test: T_EMPTY })),
      a2('API2-AI-02', Object.assign({}, FRESH, { pre: async () => {
        const u = await newUser('ord'); pm.variables.set('caseToken', u.token);
        pm.variables.set('orderId', await checkout(u.token));
      }, test: async () => {
        status(200); const b = pm.response.json();
        t('mảng có đúng 1 phần tử, id trùng đơn vừa tạo', () => { pm.expect(b).to.have.lengthOf(1); pm.expect(b[0].id).to.eql(Number(V('orderId'))); });
      } })),
      a2('API2-AI-03', Object.assign({}, FRESH, { pre: async () => {
        const u = await newUser('ord'); pm.variables.set('caseToken', u.token);
        const ids = []; for (let i = 0; i < 3; i++) ids.push(await checkout(u.token));
        pm.variables.set('orderIds', JSON.stringify(ids));
      }, test: async () => {
        status(200); const b = pm.response.json(); const ids = JSON.parse(V('orderIds'));
        t('mảng có đúng 3 phần tử, không trùng id, đúng 3 đơn vừa tạo', () => {
          pm.expect(b).to.have.lengthOf(3);
          pm.expect(new Set(b.map(o => o.id)).size).to.eql(3);
          pm.expect(b.map(o => o.id).sort()).to.eql(ids.sort());
        });
      } })),
      a2('API2-AI-11', { test: async () => { status(404); notArray(); } }),
      a2('API2-AI-12', { test: async () => { status(404); notArray(); } }),
      a2('API2-AI-13', { pre: async () => { await checkout(); pm.variables.set('countBefore', (await myOrders()).length); }, test: async () => {
        status(404);
        const n = (await myOrders()).length;
        t('GET my-orders sau đó vẫn đủ số đơn như trước', () => pm.expect(n).to.eql(Number(V('countBefore'))));
      } }),
      a2('API2-AI-14', Object.assign({}, FRESH, { pre: async () => {
        const u = await newUser('ord'); pm.variables.set('caseToken', u.token);
        await checkout(u.token); await checkout(u.token);
      }, test: async () => { status(200); t('bỏ qua query param, vẫn trả đủ 2 đơn', () => pm.expect(pm.response.json()).to.have.lengthOf(2)); } })),
    ]),
    folder('State', [
      a2('API2-AI-04', { pre: sub(preStatus(), 'pending'), test: sub(T_STATUS, 'pending') }),
      a2('API2-AI-05', { pre: sub(preStatus(), 'confirmed'), test: sub(T_STATUS, 'confirmed') }),
      a2('API2-AI-06', { pre: sub(preStatus(), 'shipping'), test: sub(T_STATUS, 'shipping') }),
      a2('API2-AI-07', { pre: sub(preStatus(), 'delivered'), test: sub(T_STATUS, 'delivered') }),
      a2('API2-AI-08', { pre: sub(preStatus(), 'canceled'), test: sub(T_STATUS, 'canceled') }),
      a2('API2-AI-09', Object.assign({}, FRESH, { pre: async () => {
        const u = await newUser('ord'); pm.variables.set('caseToken', u.token);
        const want = {};
        for (const st of ['pending', 'confirmed', 'shipping', 'delivered', 'canceled']) { const id = await checkout(u.token); await toStatus(id, st, u.token); want[id] = st; }
        pm.variables.set('want', JSON.stringify(want));
      }, test: async () => {
        status(200); const b = pm.response.json(); const want = JSON.parse(V('want'));
        t('trả đủ 5 đơn', () => pm.expect(b).to.have.lengthOf(5));
        t('mỗi đơn đúng status đã setup', () => { for (const id in want) pm.expect((b.find(o => o.id == id) || {}).status, 'đơn ' + id).to.eql(want[id]); });
      } })),
      a2('API2-AI-15', { pre: async () => {
        pm.variables.set('countBefore', (await myOrders()).length);
        must(await send('POST', '/api/cart', env('userToken'), { id: 1, name: 'Sản phẩm A', price: 100000, quantity: 2 }), 200, 'thêm giỏ');
        pm.variables.set('orderId', await checkout(env('userToken'), { total_amount: 200000, shipping_address: '123 Le Loi, TP.HCM' }));
      }, test: async () => {
        status(200);
        t('số đơn tăng thêm 1', () => pm.expect(pm.response.json().length).to.eql(Number(V('countBefore')) + 1));
        t('đơn mới status = "pending", shipping_address = "123 Le Loi, TP.HCM"', () => {
          const o = findOrder(V('orderId')); pm.expect(o).to.be.an('object');
          pm.expect(o.status).to.eql('pending'); pm.expect(o.shipping_address).to.eql('123 Le Loi, TP.HCM');
        });
      } }),
      a2('API2-AI-16', { pre: async () => {
        must(await send('POST', '/api/cart', env('userToken'), { id: 1, name: 'Sản phẩm A', price: 100000, quantity: 2 }), 200, 'thêm giỏ 2 x 100000');
        pm.variables.set('orderId', await checkout(env('userToken'), { total_amount: 1000, shipping_address: '123 Le Loi, TP.HCM' }));
      }, test: async () => {
        status(200);
        t('total_amount = 200000 (backend tự tính), không phải 1000', () => pm.expect((findOrder(V('orderId')) || {}).total_amount).to.eql(200000));
      } }),
      a2('API2-AI-17', { pre: sub(preStatus(), 'confirmed'), test: sub(T_STATUS, 'confirmed') }),
      a2('API2-AI-18', { pre: sub(preStatus(), 'shipping'), test: sub(T_STATUS, 'shipping') }),
      a2('API2-AI-19', { pre: sub(preStatus(), 'delivered'), test: sub(T_STATUS, 'delivered') }),
      a2('API2-AI-20', { pre: sub(preStatus(), 'canceled'), test: sub(T_STATUS, 'canceled') }),
      a2('API2-AI-21', { pre: async () => {
        const id = await checkout(); await toStatus(id, 'confirmed');
        must(await cancel(id), 200, 'user hủy đơn confirmed'); pm.variables.set('orderId', id);
      }, test: sub(T_STATUS, 'canceled') }),
      a2('API2-AI-22', bad('shipping', 'await cancel(id)')),
      a2('API2-AI-23', bad('delivered', 'await cancel(id)')),
      a2('API2-AI-24', bad('canceled', 'await cancel(id)')),
      a2('API2-AI-25', bad('canceled', "await adminSt(id, 'delivered')")),
      a2('API2-AI-26', bad('delivered', "await adminSt(id, 'pending')")),
      a2('API2-AI-27', bad('pending', "await adminSt(id, 'delivered')")),
      a2('API2-AI-28', bad('pending', "await adminSt(id, 'shipping')")),
      a2('API2-AI-29', { pre: bad('pending', "await adminSt(id, 'refunded')").pre, test: async () => {
        status(200);
        t('bước chuyển sai bị từ chối 400 (nhận ' + V('actionCode') + ')', () => pm.expect(Number(V('actionCode'))).to.eql(400));
        orderStatus(V('orderId'), 'pending');
        t('không có status lạ trong danh sách', () => pm.response.json().forEach(o => pm.expect(o.status).to.be.oneOf(['pending', 'confirmed', 'shipping', 'delivered', 'canceled'])));
      } }),
    ]),
    folder('Security', [
      a2('API2-AI-30', { test: async () => { status(401); errBody(); notArray(); } }),
      a2('API2-AI-31', { test: async () => { status(401); errBody(); notArray(); } }),
      a2('API2-AI-32', { auth: 'Bearer {{caseToken}}', note: 'Token có exp đã qua, ký bằng khóa ngẫu nhiên (không dùng secret của SUT) nên thực chất là token hết hạn + sai chữ ký.',
        pre: async () => { pm.variables.set('caseToken', expiredToken(env('userId'), 'user')); },
        test: async () => { status(401); errBody(); notArray(); } }),
      a2('API2-AI-33', { auth: 'Bearer {{caseToken}}', pre: async () => {
        pm.variables.set('orderB', await checkout(env('userBToken')));
        pm.variables.set('caseToken', tamper(env('userToken'), { id: Number(env('userBId')) }));
      }, test: async () => {
        status(401); notArray();
        t('không trả đơn của user B', () => pm.expect(pm.response.text()).to.not.include('"id":' + V('orderB')));
      } }),
      a2('API2-AI-34', { test: async () => { status(401); errBody(); notArray(); } }),
      a2('API2-AI-35', Object.assign({}, FRESH, { pre: async () => {
        const a = await newUser('a'); const b = await newUser('b');
        const ia = [await checkout(a.token), await checkout(a.token)];
        const ib = [await checkout(b.token), await checkout(b.token), await checkout(b.token)];
        pm.variables.set('caseToken', a.token); pm.variables.set('mine', JSON.stringify(ia)); pm.variables.set('other', JSON.stringify(ib));
      }, test: async () => {
        status(200); const ids = pm.response.json().map(o => o.id);
        t('trả đúng 2 đơn của A', () => pm.expect(ids.sort()).to.eql(JSON.parse(V('mine')).sort()));
        t('không có id đơn nào của B', () => JSON.parse(V('other')).forEach(id => pm.expect(ids).to.not.include(id)));
      } })),
      a2('API2-AI-36', Object.assign({}, FRESH, { pre: async () => {
        const a = await newUser('a'); const b = await newUser('b');
        const ia = [await checkout(a.token), await checkout(a.token)];
        const ib = [await checkout(b.token), await checkout(b.token), await checkout(b.token)];
        pm.variables.set('caseToken', b.token); pm.variables.set('mine', JSON.stringify(ib)); pm.variables.set('other', JSON.stringify(ia));
      }, test: async () => {
        status(200); const ids = pm.response.json().map(o => o.id);
        t('trả đúng 3 đơn của B', () => pm.expect(ids.sort()).to.eql(JSON.parse(V('mine')).sort()));
        t('không có id đơn nào của A', () => JSON.parse(V('other')).forEach(id => pm.expect(ids).to.not.include(id)));
      } })),
      ...['API2-AI-37', 'API2-AI-38', 'API2-AI-39'].map(id => a2(id, { pre: async () => {
        await checkout(); pm.variables.set('orderB', await checkout(env('userBToken')));
      }, test: async () => {
        status(200); const b = pm.response.json();
        t('chỉ trả đơn của A (user_id = userId)', () => { pm.expect(b.length).to.be.above(0); b.forEach(o => pm.expect(o.user_id).to.eql(Number(env('userId')))); });
        t('không có đơn của B', () => pm.expect(b.map(o => o.id)).to.not.include(Number(V('orderB'))));
      } })),
      a2('API2-AI-40', { note: 'Assert mọi đơn trả về là của admin (admin không checkout trong collection nên thực tế là []).', pre: async () => {
        pm.variables.set('orderB', await checkout(env('userBToken')));
      }, test: async () => {
        status(200); const b = pm.response.json();
        t('chỉ đơn của chính admin (không trả toàn bộ đơn hệ thống)', () => { pm.expect(b).to.be.an('array'); b.forEach(o => pm.expect(o.user_id).to.eql(Number(env('adminId')))); pm.expect(b.map(o => o.id)).to.not.include(Number(V('orderB'))); });
      } }),
      a2('API2-AI-41', { pre: async () => {
        const id = await checkout();
        const r = await send('PUT', '/api/admin/orders/' + id + '/status', env('userToken'), { status: 'confirmed' });
        pm.variables.set('orderId', id); pm.variables.set('actionCode', r.code);
      }, test: async () => {
        status(200);
        t('user gọi PUT /api/admin/orders/:id/status bị 403 (nhận ' + V('actionCode') + ')', () => pm.expect(Number(V('actionCode'))).to.eql(403));
        orderStatus(V('orderId'), 'pending');
      } }),
      a2('API2-AI-42', { pre: async () => {
        const id = await checkout(env('userBToken'));
        const r = await cancel(id, env('userToken'));
        pm.variables.set('orderId', id); pm.variables.set('actionCode', r.code);
      }, test: async () => {
        status(200);
        t('user A hủy đơn của B bị từ chối (nhận ' + V('actionCode') + ')', () => pm.expect(Number(V('actionCode'))).to.not.be.within(200, 299));
        orderStatus(V('orderId'), 'pending');
      } }),
    ]),
    folder('Schema', [
      a2('API2-AI-43', { pre: async () => { await checkout(); }, test: async () => {
        status(200); isJson(); t('body là array', () => pm.expect(Array.isArray(pm.response.json())).to.be.true);
      } }),
      a2('API2-AI-44', { pre: async () => { await checkout(); }, test: async () => {
        status(200);
        t('mỗi đơn có id, total_amount, status, shipping_address, created_at', () => pm.response.to.have.jsonSchema({ type: 'array', minItems: 1, items: { type: 'object', required: ['id', 'total_amount', 'status', 'shipping_address', 'created_at'] } }));
      } }),
      a2('API2-AI-45', { pre: async () => { await checkout(); }, test: async () => {
        status(200);
        t('kiểu dữ liệu từng field đúng', () => pm.response.to.have.jsonSchema({ type: 'array', items: { type: 'object', properties: {
          id: { type: 'number' }, total_amount: { type: 'number', minimum: 0 }, status: { type: 'string' }, shipping_address: { type: 'string' }, created_at: { type: 'string' } } } }));
        t('created_at parse được thành ngày', () => pm.response.json().forEach(o => pm.expect(isNaN(new Date(o.created_at).getTime())).to.be.false));
      } }),
      a2('API2-AI-46', { pre: async () => { await checkout(); }, test: async () => {
        status(200);
        t('mọi status thuộc {pending, confirmed, shipping, delivered, canceled}', () => pm.response.json().forEach(o => pm.expect(o.status).to.be.oneOf(['pending', 'confirmed', 'shipping', 'delivered', 'canceled'])));
      } }),
      a2('API2-AI-47', { pre: async () => { await checkout(); }, test: async () => {
        status(200);
        t('không có password, token, email; user_id là của user đang login', () => pm.response.json().forEach(o => {
          pm.expect(o).to.not.have.any.keys('password', 'token', 'email');
          if ('user_id' in o) pm.expect(o.user_id).to.eql(Number(env('userId')));
        }));
      } }),
      a2('API2-AI-48', Object.assign({}, FRESH, { pre: PRE_FRESH, test: T_EMPTY })),
      a2('API2-AI-49', { test: async () => { status(401); errBody(); noStack(); } }),
      a2('API2-AI-50', { pre: async () => { pm.variables.set('orderId', await checkout()); }, test: async () => {
        status(200);
        const r = must(await send('GET', '/api/orders/' + V('orderId')), 200, 'GET /api/orders/:id');
        const d = r.json(); const o = findOrder(V('orderId')) || {};
        t('id, total_amount, status, shipping_address khớp GET /api/orders/:id', () => ['id', 'total_amount', 'status', 'shipping_address'].forEach(k => pm.expect(o[k], k).to.eql(d[k])));
      } }),
    ]),
    folder('Extended', [
      a2('API2-EXT-01', { pre: async () => {
        const id = await checkout(); const st = () => myOrders().then(b => (b.find(o => o.id == id) || {}).status);
        const log = {};
        must(await adminSt(id, 'confirmed'), 200, 'admin confirmed'); log.s1 = await st();
        must(await adminSt(id, 'shipping'), 200, 'admin shipping'); log.s2 = await st();
        log.cancelCode = (await cancel(id)).code; log.s3 = await st();
        log.deliverCode = (await adminSt(id, 'delivered')).code;
        pm.variables.set('orderId', id); pm.variables.set('log', JSON.stringify(log));
      }, test: async () => {
        status(200); const log = JSON.parse(V('log'));
        t('sau admin confirmed: status = confirmed', () => pm.expect(log.s1).to.eql('confirmed'));
        t('sau admin shipping: status = shipping', () => pm.expect(log.s2).to.eql('shipping'));
        t('user hủy đơn shipping bị 400 (nhận ' + log.cancelCode + ')', () => pm.expect(log.cancelCode).to.eql(400));
        t('sau bước user hủy: vẫn shipping (nhận ' + log.s3 + ')', () => pm.expect(log.s3).to.eql('shipping'));
        t('admin delivered → 200', () => pm.expect(log.deliverCode).to.eql(200));
        orderStatus(V('orderId'), 'delivered');
      } }),
      a2('API2-EXT-02', { note: '2 request song song bằng Promise.all trong pre-request (không chờ nhau).', pre: async () => {
        const id = await checkout();
        const [ra, ru] = await Promise.all([adminSt(id, 'confirmed'), cancel(id)]);
        pm.variables.set('orderId', id); pm.variables.set('race', JSON.stringify({ admin: ra.code, user: ru.code }));
      }, test: async () => {
        status(200); const race = JSON.parse(V('race'));
        t('chỉ 1 trong 2 request được 200 (admin ' + race.admin + ', user ' + race.user + ')', () => pm.expect([race.admin, race.user].filter(c => c === 200).length).to.eql(1));
        const st = (findOrder(V('orderId')) || {}).status;
        t('my-orders đúng trạng thái của request thắng (đang là ' + st + ')', () => pm.expect(st).to.eql(race.user === 200 ? 'canceled' : 'confirmed'));
      } }),
      a2('API2-EXT-03', Object.assign({}, FRESH, { pre: async () => {
        const u = await newUser('ext2c'); pm.variables.set('caseToken', u.token);
        pm.variables.set('actionCode', (await send('POST', '/api/checkout', u.token, {})).code);
      }, test: async () => {
        status(200);
        t('checkout body {} bị từ chối 400 (nhận ' + V('actionCode') + ')', () => pm.expect(Number(V('actionCode'))).to.eql(400));
        t('my-orders không có đơn total_amount/shipping_address null', () => pm.response.json().forEach(o => { pm.expect(o.total_amount).to.be.a('number'); pm.expect(o.shipping_address).to.be.a('string'); }));
      } })),
      a2('API2-EXT-04', { pre: async () => {
        pm.variables.set('orderId', await checkout(env('userToken'), { total_amount: 200000, shipping_address: '<img src=x onerror=alert(1)>' }));
      }, test: async () => {
        status(200); isJson();
        t('shipping_address trả về nguyên văn dạng dữ liệu (UI phải tự escape)', () => pm.expect((findOrder(V('orderId')) || {}).shipping_address).to.eql('<img src=x onerror=alert(1)>'));
      } }),
      a2('API2-EXT-05', { url: '{{baseUrl}}/api/orders/{{orderId}}', headers: [],
        note: 'Request chính: GET đơn của A không có token. Lần (2) bằng token user B gửi trong test script.',
        pre: async () => { pm.variables.set('orderId', await checkout()); },
        test: async () => {
          status(401);
          t('không trả dữ liệu đơn khi không có token', () => pm.expect(pm.response.text()).to.not.include('shipping_address'));
          const r = await send('GET', '/api/orders/' + V('orderId'), env('userBToken'));
          t('(2) token user B đọc đơn của A bị 403 hoặc 404 (nhận ' + r.code + ')', () => pm.expect(r.code).to.be.oneOf([403, 404]));
        } }),
      a2('API2-EXT-06', { auth: 'Bearer {{caseToken}}', pre: async () => {
        const u = await newUser('ext2del'); await checkout(u.token);
        must(await send('DELETE', '/api/admin/users/' + u.id, env('adminToken')), 200, 'admin xóa user');
        pm.variables.set('caseToken', u.token);
      }, test: async () => { status(401); notArray(); } }),
      a2('API2-EXT-07', { auth: 'Bearer {{caseToken}}', pre: async () => {
        const u = await newUser('ext2rst'); await checkout(u.token);
        const f = must(await send('POST', '/api/forgot-password', null, { email: u.email }), 200, 'forgot-password');
        must(await send('POST', '/api/reset-password', null, { email: u.email, resetToken: f.json().resetToken, newPassword: 'QuangNew123!' }), 200, 'reset-password');
        pm.variables.set('caseToken', u.token);
      }, test: async () => { status(401); notArray(); } }),
    ]),
  ]);

  // ================= API3 =================
  const a3 = (id, o) => I(Object.assign({ id }, o));
  const nm = (name) => '{"name": "' + name + ' {{runId}}"}';
  const USER = { auth: 'Bearer {{userToken}}' };
  const CASE = { auth: 'Bearer {{caseToken}}' };
  const NOCAT = { pre: PRE_COUNT, test: T_400_NOCAT };
  const dupPre = async () => { await createCat(sent().name); };
  const T_DUP = async () => {
    statusIn([400, 409]); errBody();
    const n = (await cats()).filter(c => c.name === sent().name).length;
    t('GET chỉ có đúng 1 danh mục tên này (nhận ' + n + ')', () => pm.expect(n).to.eql(1));
  };
  const api3 = folder('API3 POST /api/categories', [
    folder('Domain', [
      a3('API3-AI-01', { body: nm('Dien thoai'), test: T_CREATED }),
      a3('API3-AI-02', { note: 'Xóa danh mục "A" cũ (nếu có) để chạy lại được.', pre: PRE_DELNAME, test: T_CREATED }),
      a3('API3-AI-03', { body: nm('Thời trang nữ'), test: T_CREATED }),
      a3('API3-AI-04', { body: nm('Đồ gia dụng & Nhà bếp (2025)'), test: T_CREATED }),
      a3('API3-AI-05', { body: nm('Dien thoai dup'), pre: dupPre, test: T_DUP }),
      a3('API3-AI-06', { body: nm('DIEN THOAI CS'), pre: async () => { await createCat(sent().name.replace('DIEN THOAI CS', 'Dien thoai cs')); }, test: T_CREATED }),
      a3('API3-AI-07', NOCAT),
      a3('API3-AI-08', NOCAT),
      a3('API3-AI-09', { body: '{"name": "  Sach {{runId}}  "}', test: T_CREATED }),
      ...['10', '11', '12', '13', '14', '15', '16'].map(n => a3('API3-AI-' + n, NOCAT)),
      ...['17', '18', '19'].map(n => a3('API3-AI-' + n, { note: 'Xóa chuỗi dài cũ (nếu có) để chạy lại được.', pre: PRE_DELNAME, test: T_CREATED })),
      a3('API3-AI-20', { pre: PRE_COUNT, test: async () => { status(400); noStack(); await countSame(); } }),
      a3('API3-AI-21', { pre: PRE_COUNT, test: async () => { status(400); noStack(); await countSame(); } }),
    ]),
    folder('State', [
      a3('API3-AI-22', { body: nm('Laptop'), test: T_CREATED }),
      a3('API3-AI-23', { body: nm('Laptop dup'), pre: dupPre, test: T_DUP }),
      a3('API3-AI-24', { body: nm('Laptop del'), pre: async () => {
        const id = await createCat(sent().name);
        must(await send('DELETE', '/api/categories/' + id, env('adminToken')), 200, 'admin xóa danh mục');
        pm.variables.set('oldId', id);
      }, test: async () => {
        const { id, list } = await created();
        t('id mới khác id đã xóa', () => pm.expect(id).to.not.eql(Number(V('oldId'))));
        t('chỉ có 1 danh mục tên này', () => pm.expect(list.filter(c => c.name === sent().name).length).to.eql(1));
      } }),
      a3('API3-AI-25', { body: nm('Laptop ren'), pre: async () => {
        const id = await createCat(sent().name);
        must(await send('PUT', '/api/categories/' + id, env('adminToken'), { name: sent().name + ' old' }), 200, 'admin đổi tên');
        pm.variables.set('oldId', id);
      }, test: async () => {
        const { list } = await created();
        t('danh mục đã đổi tên vẫn còn', () => pm.expect((list.find(c => c.id === Number(V('oldId'))) || {}).name).to.eql(sent().name + ' old'));
      } }),
      a3('API3-AI-26', NOCAT),
      a3('API3-AI-27', Object.assign({}, USER, { body: nm('Am thanh 2'), pre: async () => { await createCat(sent().name.replace('Am thanh 2', 'Am thanh')); }, test: T_NOT_CREATED(403) })),
      a3('API3-AI-29', Object.assign({}, CASE, { body: nm('Phu kien exp'), note: 'Token có exp đã qua, ký bằng khóa ngẫu nhiên (không dùng secret của SUT).',
        pre: async () => { pm.variables.set('caseToken', expiredToken(env('adminId'), 'admin')); }, test: T_NOT_CREATED(401) })),
    ]),
    folder('Security', [
      a3('API3-AI-30', { body: nm('Dien thoai noauth'), test: T_NOT_CREATED(401) }),
      a3('API3-AI-31', { body: nm('Dien thoai badtoken'), test: T_NOT_CREATED(401) }),
      a3('API3-AI-32', Object.assign({}, CASE, { body: nm('Dien thoai tamper'), pre: async () => { pm.variables.set('caseToken', tamper(env('userToken'), { role: 'admin' })); }, test: T_NOT_CREATED(401) })),
      a3('API3-AI-33', { body: nm('Dien thoai nobearer'), test: T_NOT_CREATED(401) }),
      a3('API3-AI-34', Object.assign({}, USER, { body: nm('Hack category'), test: T_NOT_CREATED(403) })),
      a3('API3-AI-35', Object.assign({}, CASE, { body: nm('Hack category 2'), pre: async () => { pm.variables.set('caseToken', (await newUser('cat')).token); }, test: T_NOT_CREATED(403) })),
      a3('API3-AI-36', Object.assign({}, USER, { body: '{"name": "Hack category 3 {{runId}}", "role": "admin"}', test: T_NOT_CREATED(403) })),
      a3('API3-AI-37', Object.assign({}, USER, { body: nm('Hack category 4'), dropHeaders: ['X-Role'], test: T_NOT_CREATED(403) })),
      a3('API3-AI-38', { body: '{"name": "<script>alert(1)</script> {{runId}}"}', test: T_CREATED }),
      a3('API3-AI-39', { body: '{"name": "<img src=x onerror=alert(1)> {{runId}}"}', test: T_CREATED }),
      a3('API3-AI-40', { body: '{"name": "\' OR 1=1-- {{runId}}"}', test: T_CREATED }),
      a3('API3-AI-41', { body: '{"name": "Sach\'); DROP TABLE categories;-- {{runId}}"}', pre: PRE_COUNT, test: async () => {
        const { list } = await created();
        t('bảng categories còn nguyên, chỉ tăng 1 phần tử', () => pm.expect(list.length).to.eql(Number(V('catCount')) + 1));
      } }),
      a3('API3-AI-42', { body: '{"id": 1, "name": "Ghi de id {{runId}}"}', pre: async () => { pm.variables.set('cat1', ((await cats()).find(c => c.id === 1) || {}).name); }, test: async () => {
        const { id, list } = await created();
        t('id trả về khác 1', () => pm.expect(id).to.not.eql(1));
        t('danh mục id=1 giữ tên cũ', () => pm.expect((list.find(c => c.id === 1) || {}).name).to.eql(V('cat1')));
      } }),
      a3('API3-AI-43', { body: '{"name": "Created at test {{runId}}", "created_at": "2000-01-01"}', test: async () => {
        const { id, list } = await created();
        t('phần tử mới không có field created_at', () => pm.expect(list.find(c => c.id === id)).to.not.have.property('created_at'));
      } }),
    ]),
    folder('Schema', [
      a3('API3-AI-44', { body: nm('Schema test'), test: async () => {
        await created();
        t('body có name (string) đúng tên đã gửi', () => pm.expect(pm.response.json().name).to.eql(sent().name));
      } }),
      a3('API3-AI-45', { body: nm('Schema test 2'), test: async () => { isJson(); await created(); } }),
      a3('API3-AI-46', { pre: PRE_COUNT, test: async () => { status(400); isJson(); errBody(); noStack(); await countSame(); } }),
      a3('API3-AI-47', { body: nm('Schema test 3'), test: async () => { status(401); isJson(); errBody(); } }),
      a3('API3-AI-48', Object.assign({}, USER, { body: nm('Schema test 4'), test: async () => { status(403); isJson(); errBody(); } })),
      a3('API3-AI-49', { pre: async () => { pm.variables.set('newId', await createCat('Schema list ' + env('runId'))); }, test: async () => {
        status(200);
        t('mảng, mỗi phần tử id number + name string', () => pm.response.to.have.jsonSchema({ type: 'array', items: { type: 'object', required: ['id', 'name'], properties: { id: { type: 'number' }, name: { type: 'string' } } } }));
        t('có danh mục vừa tạo', () => pm.expect((pm.response.json().find(c => c.id === Number(V('newId'))) || {}).name).to.eql('Schema list ' + env('runId')));
      } }),
      a3('API3-AI-50', { pre: async () => {
        const r = must(await send('POST', '/api/categories', env('adminToken'), { id: 1, name: 'Field thua ' + env('runId') }), [200, 201], 'tạo danh mục có field id');
        pm.variables.set('newId', r.json().id);
      }, test: async () => {
        status(200); const c = pm.response.json().find(x => x.id === Number(V('newId')));
        t('phần tử mới chỉ có id, name; id khác 1', () => { pm.expect(Object.keys(c).sort()).to.eql(['id', 'name']); pm.expect(c.id).to.not.eql(1); });
      } }),
    ]),
    folder('Extended', [
      a3('API3-EXT-01', Object.assign({}, USER, { body: nm('QTEST-ext01'), pre: async () => { pm.variables.set('catId', await createCat('QTEST-ext01-own ' + env('runId'))); }, test: async () => {
        status(403);
        const p = await send('PUT', '/api/categories/' + V('catId'), env('userToken'), { name: 'QTEST-ext01-sua' });
        t('user PUT danh mục bị 403 (nhận ' + p.code + ')', () => pm.expect(p.code).to.eql(403));
        const d = await send('DELETE', '/api/categories/' + V('catId'), env('userToken'));
        t('user DELETE danh mục bị 403 (nhận ' + d.code + ')', () => pm.expect(d.code).to.eql(403));
        const c = (await cats()).find(x => x.id === Number(V('catId')));
        t('danh mục admin tạo vẫn còn, tên không đổi', () => pm.expect((c || {}).name).to.eql('QTEST-ext01-own ' + env('runId')));
      } })),
      a3('API3-EXT-02', NOCAT),
      a3('API3-EXT-03', { headers: [{ key: 'Content-Type', value: 'application/x-www-form-urlencoded' }, { key: 'Authorization', value: 'Bearer {{adminToken}}' }],
        body: 'name=QTEST-ext03-form', pre: PRE_COUNT, test: async () => { status(400); noStack(); await countSame(); } }),
      a3('API3-EXT-04', { url: '{{baseUrl}}/api/categories/{{catId}}', headers: [{ key: 'Authorization', value: 'Bearer {{adminToken}}' }], body: '',
        pre: async () => {
          const id = await createCat('QTEST-ext04 ' + env('runId'));
          const p = must(await send('POST', '/api/products', env('adminToken'), { name: 'QTEST-ext04-sp ' + env('runId'), price: 1000, description: 'test', imageUrl: '', category_id: id }), 200, 'tạo sản phẩm');
          pm.variables.set('catId', id); pm.variables.set('prodId', p.json().id);
        }, test: async () => {
          statusIn([400, 409]);
          const c = (await cats()).find(x => x.id === Number(V('catId')));
          t('danh mục còn sản phẩm không bị xóa', () => pm.expect(c).to.be.an('object'));
        } }),
      a3('API3-EXT-05', { body: nm('QTEST-ext05-flood'), note: 'Gửi thêm 20 POST song song trong pre-request.', pre: async () => {
        const codes = (await Promise.all([...Array(20)].map((_, i) => send('POST', '/api/categories', env('adminToken'), { name: 'QTEST-ext05-flood-' + i + ' ' + env('runId') })))).map(r => r.code);
        pm.variables.set('codes', JSON.stringify(codes));
      }, test: async () => {
        const codes = JSON.parse(V('codes'));
        t('có giới hạn tần suất: ít nhất 1 request bị 429 (nhận ' + codes.filter(c => c === 429).length + '/20)', () => pm.expect(codes.concat(pm.response.code)).to.include(429));
      } }),
      a3('API3-EXT-06', Object.assign({}, CASE, { body: nm('QTEST-ext06'), pre: async () => {
        const u = await newUser('ext3esc');
        await send('PUT', '/api/users/me', u.token, { name: 'Quang Ext3', shipping_address: '1 Le Loi', phone: '0912345678', role: 'admin' });
        pm.variables.set('caseToken', must(await login(u.email, u.pw), 200, 'login lại').json().token);
      }, test: T_NOT_CREATED(403) })),
    ]),
  ]);

  return [setup, api1, api2, api3];
}

module.exports = { build };
