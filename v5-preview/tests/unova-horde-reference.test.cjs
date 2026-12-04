const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const reference = require('../v5-unova-horde-reference.js');
const { assess } = reference;

test('Unova horde rows link sources and resolve exact canonical area IDs', () => {
  assert.equal(new Set(reference.entries.map(r => r.id)).size, 7);
  for (const row of reference.entries) {
    const route = require('../routes/' + row.areaId.replace(':', '-') + '.json');
    assert.equal(route.id, row.areaId);
    assert.ok(row.sourceUrls.every(url => new URL(url).protocol === 'https:'));
  }
  assert.deepEqual(assess({ areaId: 'Route 1', habitat: 'surf' }), []);
  assert.deepEqual(assess({ areaId: 'kanto:route-1', habitat: 'surf' }), []);
});

test('Route 1 Basculin is a Surf reference, not a grass or fishing horde', () => {
  const areaId = 'unova:route-1';
  assert.deepEqual(assess({ areaId, habitat: 'tall-grass' }), []);
  assert.deepEqual(assess({ areaId, habitat: 'fishing' }), []);
  assert.deepEqual(assess({ areaId })[0].missing, ['habitat']);
  const [row] = assess({ areaId, habitat: 'surf', season: 'winter' });
  assert.equal(row.state, 'source-conditions-match');
  assert.equal(row.species, 'Basculin');
  assert.equal(row.stat, 'spe');
  assert.equal(row.baseYieldIfAllDefeated, 10);
});

test('Celestial Tower Litwick is scoped to the first encounter floor', () => {
  const areaId = 'unova:celestial-tower';
  assert.deepEqual(assess({ areaId, habitat: 'inside' })[0].missing, ['subarea']);
  assert.deepEqual(assess({ areaId, habitat: 'inside', subarea: '3f' }), []);
  const [row] = assess({ areaId, habitat: 'inside', subarea: '2f' });
  assert.equal(row.stat, 'spa');
  assert.equal(row.baseYieldIfAllDefeated, 5);
});

test('Dragonspiral entrance rows do not conflate habitat, season or floor', () => {
  const q = { areaId: 'unova:dragonspiral-tower', subarea: 'entrance', habitat: 'tall-grass' };
  assert.deepEqual(assess(q)[0].missing, ['season']);
  assert.equal(assess({ ...q, season: 'spring' })[0].state, 'source-conditions-match');
  assert.equal(assess({ ...q, season: 'winter' })[0].state, 'outside-source-season');
  assert.equal(assess({ ...q, season: 'summer' })[0].state, 'source-conditions-match');
  assert.equal(assess({ ...q, season: 'summer', habitat: 'source-shaking-grass' })[0].state, 'source-conditions-match');
  assert.deepEqual(assess({ ...q, season: 'spring', subarea: '1f' }), []);
});

test('Route 10 winter reference separates alternatives from gate-section rows', () => {
  const q = { areaId: 'unova:route-10', subarea: 'route', habitat: 'tall-grass', season: 'winter' };
  const rows = assess(q);
  assert.deepEqual(rows.map(r => r.species), ['Herdier', 'Sawk']);
  assert.ok(rows.every(r => r.baseYieldIfAllDefeated === 10));
  assert.deepEqual(assess({ ...q, subarea: 'badge-check-gates' }), []);
  assert.equal(assess({ ...q, subarea: 'badge-check-gates', habitat: 'source-shaking-grass' })[0].species, 'Bouffalant');
});

test('Source match never implies travel, award, weighted yield, or complete pool', () => {
  for (const entry of reference.entries) {
    const row = assess({ ...entry, season: entry.seasons[0] }).find(x => x.id === entry.id);
    assert.equal(row.state, 'source-conditions-match');
    assert.equal(row.evidence, 'community-reference');
    assert.equal(row.routeEligible, false);
    assert.equal(row.autoCreditEligible, false);
    assert.equal(row.spawnChance, null);
    assert.equal(row.currentFullPoolVerified, false);
  }
});

test('Reference can load in a browser without Node globals or a game connection', () => {
  const frame = {};
  runInNewContext(readFileSync(require.resolve('../v5-unova-horde-reference.js'), 'utf8'), frame);
  assert.equal(frame.V5UnovaHordeReference.entries.length, 7);
});
