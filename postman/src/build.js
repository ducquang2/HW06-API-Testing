// Sinh postman collection cho HW06 từ testcases/*.csv + script từng case.
// Chạy: node postman/src/build.js .
const fs = require('fs');
const path = require('path');
const REPO = process.argv[2];

// ---------- đọc CSV (có field nhiều dòng, dấu "") ----------
function parseCsv(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else if (c !== '\r') f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const head = rows.shift();
  return rows.filter(r => r.length > 1).map(r => Object.fromEntries(head.map((h, i) => [h, r[i] || ''])));
}
const csv = {};
for (const d of ['api1-users-me', 'api2-my-orders', 'api3-categories'])
  for (const f of ['audited', 'extended'])
    for (const r of parseCsv(fs.readFileSync(path.join(REPO, 'testcases', d, f + '.csv'), 'utf8'))) csv[r.ID] = r;

// ---------- helper dùng trong script (chỉ chèn helper nào script có dùng) ----------
const H = {
  env: `const env = (k) => pm.environment.get(k);`,
  send: `const send = (method, path, token, body, ctype) => new Promise((ok, fail) => {
  const header = [{ key: 'X-Student-Id', value: env('studentId') }];
  if (token) header.push({ key: 'Authorization', value: 'Bearer ' + token });
  const req = { url: env('baseUrl') + path, method, header };
  if (body !== undefined) {
    header.push({ key: 'Content-Type', value: ctype || 'application/json' });
    req.body = { mode: 'raw', raw: typeof body === 'string' ? body : JSON.stringify(body) };
  }
  pm.sendRequest(req, (err, res) => err ? fail(err) : ok(res));
});`,
  must: `const must = (res, codes, what) => {
  if (![].concat(codes).includes(res.code)) throw new Error(what + ': mong ' + codes + ', nhận ' + res.code + ' ' + res.text().slice(0, 120));
  return res;
};`,
  newUser: `const newUser = async (tag) => {
  const email = 'quang_nm_' + tag + '_' + Date.now() + '_' + Math.floor(Math.random() * 1000) + '@eshop.com';
  const pw = env('userPassword');
  const r = must(await send('POST', '/api/register', null, { name: 'Quang ' + tag, email, password: pw }), 200, 'register ' + tag);
  const l = must(await send('POST', '/api/login', null, { email, password: pw }), 200, 'login ' + tag);
  return { id: r.json().id, email, pw, token: l.json().token };
};`,
  login: `const login = (email, password) => send('POST', '/api/login', null, { email, password });`,
  B: `const B = { name: 'Quang Baseline', shipping_address: '227 Nguyen Van Cu, Q5', phone: '0901234567' };`,
  setBaseline: `const setBaseline = async (token) => { must(await send('PUT', '/api/users/me', token || env('userToken'), B), 200, 'PUT baseline'); };`,
  me: `const me = async (token) => must(await send('GET', '/api/users/me', token || env('userToken')), 200, 'GET /api/users/me').json() || {};`,
  sent: `const sent = () => JSON.parse(pm.variables.replaceIn(pm.request.body.raw));`,
  b64url: `const b64url = (wa) => CryptoJS.enc.Base64.stringify(wa).replace(/=+$/, '').replace(/\\+/g, '-').replace(/\\//g, '_');`,
  jwtPayload: `const jwtPayload = (tok) => JSON.parse(CryptoJS.enc.Base64.parse(tok.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')).toString(CryptoJS.enc.Utf8));`,
  // Không dùng secret của SUT: ký bằng khóa ngẫu nhiên, nên token này vừa hết hạn vừa sai chữ ký.
  expiredToken: `const expiredToken = (id, role) => {
  const enc = (o) => b64url(CryptoJS.enc.Utf8.parse(JSON.stringify(o)));
  const now = Math.floor(Date.now() / 1000);
  const data = enc({ alg: 'HS256', typ: 'JWT' }) + '.' + enc({ id: Number(id), role, iat: now - 7200, exp: now - 3600 });
  return data + '.' + b64url(CryptoJS.HmacSHA256(data, CryptoJS.lib.WordArray.random(32)));
};`,
  tamper: `const tamper = (tok, change) => {
  const p = Object.assign(jwtPayload(tok), change);
  const parts = tok.split('.');
  return parts[0] + '.' + b64url(CryptoJS.enc.Utf8.parse(JSON.stringify(p))) + '.' + parts[2];
};`,
  checkout: `const checkout = async (token, body) => must(await send('POST', '/api/checkout', token || env('userToken'), body || { total_amount: 200000, shipping_address: '123 Le Loi, TP.HCM' }), 200, 'checkout').json().orderId;`,
  adminSt: `const adminSt = (id, status) => send('PUT', '/api/admin/orders/' + id + '/status', env('adminToken'), { status });`,
  cancel: `const cancel = (id, token) => send('PUT', '/api/orders/' + id + '/cancel', token || env('userToken'));`,
  toStatus: `const toStatus = async (id, target, token) => {
  if (target === 'canceled') { must(await cancel(id, token), 200, 'user hủy đơn pending'); return; }
  const steps = { pending: [], confirmed: ['confirmed'], shipping: ['confirmed', 'shipping'], delivered: ['confirmed', 'shipping', 'delivered'] }[target];
  for (const s of steps) must(await adminSt(id, s), 200, 'admin đổi sang ' + s);
};`,
  myOrders: `const myOrders = async (token) => must(await send('GET', '/api/orders/my-orders', token || env('userToken')), 200, 'GET my-orders').json();`,
  cats: `const cats = async () => must(await send('GET', '/api/categories'), 200, 'GET /api/categories').json();`,
  createCat: `const createCat = async (name) => must(await send('POST', '/api/categories', env('adminToken'), { name }), [200, 201], 'admin tạo danh mục').json().id;`,
  delByName: `const delByName = async (name) => { for (const c of await cats()) if (c.name === name) must(await send('DELETE', '/api/categories/' + c.id, env('adminToken')), 200, 'xóa danh mục trùng tên cũ'); };`,
  V: `const V = (k) => pm.variables.get(k);`,
  t: `const t = (name, fn) => pm.test(ID + ' ' + name, fn);`,
  status: `const status = (code) => t('status ' + code, () => pm.response.to.have.status(code));`,
  statusIn: `const statusIn = (codes) => t('status ' + codes.join(' hoặc '), () => pm.expect(pm.response.code).to.be.oneOf(codes));`,
  ERR: `const ERR = { type: 'object', anyOf: [{ required: ['error'], properties: { error: { type: 'string' } } }, { required: ['message'], properties: { message: { type: 'string' } } }] };`,
  MSG: `const MSG = { type: 'object', required: ['message'], properties: { message: { type: 'string' } } };`,
  errBody: `const errBody = () => t('body JSON có error/message', () => pm.response.to.have.jsonSchema(ERR));`,
  msgBody: `const msgBody = () => t('body có message (string)', () => pm.response.to.have.jsonSchema(MSG));`,
  noStack: `const noStack = () => t('không lộ stack trace', () => pm.expect(pm.response.text()).to.not.match(/at .+\\.js:\\d+|node_modules|<pre>/));`,
  isJson: `const isJson = () => t('Content-Type application/json', () => pm.expect(pm.response.headers.get('Content-Type') || '').to.include('application/json'));`,
  sameAsB: `const sameAsB = (p) => t('dữ liệu không đổi (GET /api/users/me như trước khi gửi)', () => pm.expect({ name: p.name, shipping_address: p.shipping_address, phone: p.phone }).to.eql(B));`,
  notArray: `const notArray = () => t('không trả mảng đơn hàng', () => { let b = null; try { b = pm.response.json(); } catch (e) {} pm.expect(Array.isArray(b)).to.eql(false); });`,
  findOrder: `const findOrder = (id) => (pm.response.json() || []).find(o => o.id == id);`,
  orderStatus: `const orderStatus = (id, st) => t('đơn ' + id + ' có status = ' + st, () => { const o = findOrder(id); pm.expect(o, 'không thấy đơn trong my-orders').to.be.an('object'); pm.expect(o.status).to.eql(st); });`,
  created: `const created = async () => {
  statusIn([200, 201]);
  let id; try { id = pm.response.json().id; } catch (e) {}
  t('body có id kiểu số', () => pm.expect(id).to.be.a('number'));
  const list = await cats();
  t('GET /api/categories có phần tử id đó, name đúng như đã gửi', () => { const c = list.find(x => x.id === id); pm.expect(c, 'không thấy danh mục').to.be.an('object'); pm.expect(c.name).to.eql(sent().name); });
  return { id, list };
};`,
  notCreated: `const notCreated = async (name) => { const list = await cats(); t('không tạo danh mục "' + name + '"', () => pm.expect(list.filter(c => c.name === name).length).to.eql(0)); };`,
  countSame: `const countSame = async () => { const n = (await cats()).length; t('số danh mục không đổi (trước ' + V('catCount') + ')', () => pm.expect(n).to.eql(Number(V('catCount')))); };`,
  saveCount: `const saveCount = async () => pm.variables.set('catCount', (await cats()).length);`,
};
// helper phụ thuộc helper khác
function helpersFor(code) {
  const used = new Set();
  let changed = true;
  while (changed) {
    changed = false;
    const text = code + [...used].map(k => H[k]).join('\n');
    for (const k of Object.keys(H)) if (!used.has(k) && new RegExp('\\b' + k + '\\b').test(text)) { used.add(k); changed = true; }
  }
  return Object.keys(H).filter(k => used.has(k)).map(k => H[k]).join('\n');
}
const body = (fn) => { const s = fn.toString(); return s.slice(s.indexOf('{') + 1, s.lastIndexOf('}')).replace(/^\n/, '').replace(/\n\s*$/, '').split('\n').map(l => l.replace(/^    /, '')).join('\n'); };

function preScript(id, fn) {
  const main = fn ? body(fn) : '';
  return `const ID = '${id}';\npm.variables.unset('setupError');\n` + (fn ? helpersFor(main) + `\n(async () => {\n${main}\n})().catch(e => { pm.variables.set('setupError', String(e && e.message || e)); console.error(ID, 'setup lỗi:', String(e)); });` : '');
}
function testScript(id, fn) {
  const main = body(fn);
  return `const ID = '${id}';\n` + helpersFor(main + ' t') + `
const setupErr = pm.variables.get('setupError');
if (setupErr) {
  t('SETUP LỖI: ' + setupErr, () => { throw new Error(setupErr); });
} else {
  (async () => {
${main}
  })().catch(e => t('LỖI SCRIPT: ' + e.message, () => { throw e; }));
}`;
}

// ---------- dựng request ----------
function parseHeaders(h) {
  return (h || '').split(';').map(s => s.trim()).filter(s => s && s.includes(':') && !/^Không/.test(s) && !/^\(/.test(s))
    .map(s => { const i = s.indexOf(':'); return { key: s.slice(0, i).trim(), value: s.slice(i + 1).trim() }; });
}
function makeItem(c) {
  const row = csv[c.id] || {};
  const name = c.id + ' ' + (c.title || row['Tiêu đề']);
  const method = c.method || row.Method;
  let url = c.url || row.Endpoint;
  let headers = c.headers || parseHeaders(row.Headers);
  if (c.auth !== undefined) {
    headers = headers.filter(h => h.key !== 'Authorization');
    if (c.auth) headers.push({ key: 'Authorization', value: c.auth });
  }
  if (c.dropHeaders) headers = headers.filter(h => !c.dropHeaders.includes(h.key));
  let raw = c.body !== undefined ? c.body : row.Body;
  if (raw && typeof raw !== 'string') raw = JSON.stringify(raw);
  const u = url.replace('{{baseUrl}}', '');
  const [p, q] = u.split('?');
  const urlObj = { raw: url, host: ['{{baseUrl}}'], path: p.replace(/^\//, '').split('/') };
  if (q) urlObj.query = q.split('&').map(kv => { const [key, value] = kv.split('='); return { key, value }; });
  const request = { method, header: headers, url: urlObj };
  if (raw) request.body = { mode: 'raw', raw };
  const desc = row['Expected status (sau sửa)'] !== undefined && row.ID
    ? `Expected (sau sửa): ${row['Expected status (sau sửa)']} – ${row['Expected response / assertion (sau sửa)']}\nPrecondition: ${row['Precondition (sau sửa)']}\nNhãn audit: ${row['Nhãn']}`
    : row.ID ? `Expected: ${row['Expected status']} – ${row['Expected response / assertion']}\nPrecondition: ${row.Precondition}` : '';
  if (c.note) request.description = desc + '\nGhi chú khi chạy: ' + c.note; else if (desc) request.description = desc;
  return {
    name,
    event: [
      { listen: 'prerequest', script: { type: 'text/javascript', exec: preScript(c.id, c.pre).split('\n') } },
      { listen: 'test', script: { type: 'text/javascript', exec: testScript(c.id, c.test).split('\n') } },
    ],
    request,
  };
}
const folder = (name, items) => ({ name, item: items });

const COLLECTION_PRE = [
  'pm.request.headers.add({ key: "X-Student-Id", value: pm.environment.get("studentId") });',
  'console.log("X-Student-Id:", pm.environment.get("studentId"));',
];

module.exports = { csv, H, makeItem, folder, COLLECTION_PRE, preScript, testScript, helpersFor };
if (require.main === module) {
  const cases = require('./cases.js');
  const out = {
    info: { name: 'HW06_20120359 – API Testing (Quang)', description: 'MSSV 20120359 – 3 API: PUT /api/users/me, GET /api/orders/my-orders, POST /api/categories. Expected theo spec (audit sau sửa), không theo code.', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
    event: [{ listen: 'prerequest', script: { type: 'text/javascript', exec: COLLECTION_PRE } }],
    item: cases.build({ makeItem, folder }),
  };
  fs.writeFileSync(path.join(REPO, 'postman/HW06_20120359.postman_collection.json'), JSON.stringify(out, null, 2) + '\n');
  const dd = require('./dd.js').build({ makeItem, COLLECTION_PRE });
  fs.writeFileSync(path.join(REPO, 'postman/HW06_20120359_datadriven.postman_collection.json'), JSON.stringify(dd, null, 2) + '\n');
  let n = 0; const walk = (it) => it.forEach(x => x.item ? walk(x.item) : n++); walk(out.item);
  console.log('requests:', n);
}
