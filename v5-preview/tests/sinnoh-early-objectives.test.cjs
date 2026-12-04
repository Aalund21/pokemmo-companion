const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../v5-challenge.js');
const R = require('../v5-route-tools.js');
const routes = area => require('../routes/sinnoh-' + area + '.json');
const make = mode => C.newRun({ id: 'fixture', name: 'Fictional run', mode, at: 100 }, 200);
const rows = (mode, area, checks = {}) => C.areaObjectives(make(mode), routes(area), checks, R, []);
const key = (area, kind, id) => JSON.stringify(['sinnoh:' + area, kind, id]);
const ids = rows => rows.map(x => x.key);

test('Floaroma Meadow grunts and Works Key are distinct mandatory story objectives', () => {
  const area = 'floaroma-meadow';
  const a = key(area, 'trainers', 'npc:sinnoh:floaroma-meadow:galactic-grunt-a');
  const b = key(area, 'trainers', 'npc:sinnoh:floaroma-meadow:galactic-grunt-b');
  const item = key(area, 'items', 'works-key');
  const q = rows('rush', area);
  assert.deepEqual(ids(q.rows.filter(x => x.required)).sort(), [a, b, item].sort());
  const next = rows('rush', area, { [a]: true, [b]: true });
  assert.equal(next.rows.find(x => x.key === item).state, 'access-review');
  assert.equal(next.rows.find(x => x.key === a).state, 'done');
  assert.equal(rows('rush', area, { [item]: true }).rows.find(x => x.key === b).state, 'access-review');
});

test('Jupiter rescue stays an explicitly reviewed story action, not a fabricated trainer key', () => {
  const area = routes('eterna-city'), run = make('story');
  const k = key('eterna-city', 'story', 'eterna-cycle-shop-rescue');
  assert.equal(C.areaObjectives(run, area, {}, R).rows.find(x => x.key === k).state, 'story-review');
  assert.equal(C.areaObjectives(run, area, { [key('eterna-city', 'items', 'bike')]: true }, R).rows.find(x => x.key === k).state, 'story-review');
  const r = C.reviewStory(run, area, { key: k, at: 199, confirmed: true, evidence: 'Fictional rescue review' }, 200);
  assert.equal(C.areaObjectives(r, area, {}, R).rows.find(x => x.key === k).state, 'done');
  assert.throws(() => C.reviewStory(run, routes('route-206'), { key: k, at: 199, confirmed: true, evidence: 'Wrong area' }, 200));
});

test('Bicycle is a story pickup; Exp. Share and Soothe Bell remain completion-only stops', () => {
  const bicycle = rows('story', 'eterna-city').rows.find(x => x.key === key('eterna-city', 'items', 'bike'));
  assert.equal(bicycle.required, true);
  assert.equal(bicycle.state, 'access-review');
  for (const [area, id] of [['route-206', 'exp'], ['eterna-forest', 'soothe']]) {
    for (const mode of ['rush', 'story']) {
      const q = rows(mode, area).rows.find(x => x.key === key(area, 'items', id));
      assert.equal(q.classification, 'optional');
      assert.equal(q.state, 'skipped-optional');
    }
    assert.equal(rows('completion', area).rows.find(x => x.key === key(area, 'items', id)).wanted, true);
  }
});

test('the advisory additions do not silently clear the real route or infer undated trainer levels', () => {
  const city = routes('eterna-city');
  const reference = C.sourceNotes(city).objectives.filter(x => x.id.startsWith('eterna-'));
  assert.ok(reference.every(x => x.sources.every(s => s.url.startsWith('https://forums.pokemmo.com/'))));
  assert.equal(city.connections.find(x => x.name === 'Route 206').requires, null);
  assert.equal(reference.some(x => Object.hasOwn(x, 'level')), false);
});
