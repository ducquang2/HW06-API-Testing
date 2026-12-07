// Lọc collection chính theo postman/ci-cases.txt -> postman/HW06_20120359_ci.postman_collection.json
// Chạy: node postman/src/build-ci.js
const fs = require('fs');
const ids = new Set(fs.readFileSync('postman/ci-cases.txt', 'utf8').split('\n').filter(l => !l.startsWith('#')).join(' ').split(/\s+/).filter(Boolean));
const col = JSON.parse(fs.readFileSync('postman/HW06_20120359.postman_collection.json', 'utf8'));
const keep = (items) => items.map(it => it.item ? { ...it, item: keep(it.item) } : it)
  .filter(it => it.item ? it.item.length : (it.name.startsWith('SETUP') || ids.has(it.name.split(' ')[0])));
col.info.name += ' – CI';
col.item = keep(col.item);
let n = 0; const walk = (it) => it.forEach(x => x.item ? walk(x.item) : n++); walk(col.item);
fs.writeFileSync('postman/HW06_20120359_ci.postman_collection.json', JSON.stringify(col, null, 2) + '\n');
console.log('CI requests:', n, '(case:', ids.size + ')');
