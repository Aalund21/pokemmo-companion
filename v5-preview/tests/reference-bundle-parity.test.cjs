const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const A = require('../v5-route-tools.js');

test('every bundled area matches its canonical JSON and every canonical area is bundled', () => {
  const root = path.join(__dirname, '..');
  const dir = path.join(root, 'routes');
  const source = fs.readFileSync(path.join(root, 'v5-route-data.js'), 'utf8');
  const rows = JSON.parse(JSON.stringify(vm.runInNewContext(source + '\nV5Routes;')));
  A.validate(rows);
  const byId = new Map();
  for (const filename of fs.readdirSync(dir).filter(n => n.endsWith('.json'))) {
    const row = JSON.parse(fs.readFileSync(path.join(dir, filename), 'utf8'));
    if (!row.id || !row.region || !Array.isArray(row.items) || !Array.isArray(row.trainers)) continue;
    assert.equal(filename, row.id.replace(':', '-') + '.json');
    assert.ok(!byId.has(row.id), 'Duplicate canonical area: ' + row.id);
    byId.set(row.id, row);
  }
  assert.equal(rows.length, byId.size, 'Canonical and bundled counts differ');
  for (const row of rows) {
    assert.ok(byId.has(row.id), 'Missing canonical area: ' + row.id);
    assert.deepEqual(row, byId.get(row.id), 'Browser data drift: ' + row.id);
  }
});
