// Collection data-driven: 1 request PUT /api/users/me, chạy với -d data/api1-phone-partitions.csv
function build({ makeItem, COLLECTION_PRE }) {
  const item = makeItem({
    id: 'DD-PHONE', title: 'PUT /api/users/me với phone = {{phone}} ({{partition}})',
    method: 'PUT', url: '{{baseUrl}}/api/users/me',
    headers: [{ key: 'Content-Type', value: 'application/json' }, { key: 'Authorization', value: 'Bearer {{caseToken}}' }],
    body: '{"name": "Quang DD", "shipping_address": "227 Nguyen Van Cu, Q5", "phone": "{{phone}}"}',
    pre: async () => {
      // mỗi vòng dùng 1 user mới, đặt phone ban đầu hợp lệ để biết dữ liệu có bị đổi không
      const u = await newUser('dd'); pm.variables.set('caseToken', u.token);
      must(await send('PUT', '/api/users/me', u.token, B), 200, 'PUT baseline');
    },
    test: async () => {
      const exp = Number(pm.iterationData.get('expectedStatus'));
      t('[' + pm.iterationData.get('partition') + '] status ' + exp, () => pm.response.to.have.status(exp));
      const p = await me(V('caseToken'));
      const want = exp === 200 ? String(pm.iterationData.get('phone')) : B.phone;
      t('GET /api/users/me phone = ' + want, () => pm.expect(p.phone).to.eql(want));
    },
  });
  item.name = 'DD-PHONE PUT /api/users/me – phone theo data file';
  return {
    info: { name: 'HW06_20120359 – Data-driven phone (API1)', description: 'Chạy với data/api1-phone-partitions.csv. FR-04: phone bắt đầu bằng 0, 10–11 chữ số.', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
    event: [{ listen: 'prerequest', script: { type: 'text/javascript', exec: COLLECTION_PRE } }],
    item: [item],
  };
}
module.exports = { build };
