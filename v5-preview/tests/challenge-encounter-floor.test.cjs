const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../v5-challenge.js');
const A = require('../v5-atlas.js');
const L = require('../v5-locations.js');
const R = require('../v5-route-tools.js');

const now = 2000;
const route = { id: 'unova:fixture-tower', name: 'Fixture Tower', region: 'Unova', trainers: [], items: [] };
function fixture(floorSuffix = ' (2F)') {
  const location = route.name + floorSuffix;
  const dex = [{ id: 16, name: 'Fixture species', obtainable: true, locations: [{
    location_name: route.name, location_name_full: location, region_name: 'Unova', type: 'Interior',
    min_level: 20, max_level: 21, season: 'Spring', is_horde_5x: true,
  }] }];
  const idx = A.encounterIndex(dex);
  const collection = L.areaCollection(route, dex, {}, {}, R);
  let run = C.newRun({ id: 'r', name: 'Fictional hunt', at: 1000, shinyMode: 'area' }, now);
  const r = collection.pokemon[0].rows[0];
  run = C.reviewMethod(run, route, collection, {
    speciesId: 16, rowKey: C.rowKey(r), confirmed: true, at: now,
    status: 'available', shiny: 'available', evidence: 'Fictional exact encounter review',
  }, now);
  const gate = C.areaGate(run, route, collection);
  function map(id, floor, metadata = {}) {
    const m = { id, title: route.name, region: 'Unova', floor, tileGrid: { cols: 2, rows: 2, revision: 'r1' }, ...metadata };
    const zone = A.encounterZone(m, {
      key: JSON.stringify(['Unova', location, 'Interior']), label: 'Fixture access',
      left: 0, top: 0, right: 1, bottom: 1, accessCol: 1, accessRow: 1,
    }, idx);
    return { ...m, encounterZones: [zone] };
  }
  return { map, search: maps => C.huntTargets(run, route, collection, gate, maps, idx, A, now) };
}

test('an exact 2F encounter never routes to 1F, another floor or an unlabelled map', () => {
  const f = fixture();
  const q = f.search([f.map('wrong', '1F'), f.map('unknown', ''), f.map('correct', ' 2f '), f.map('basement', 'B2F')]);
  assert.deepEqual(q.targets.map(t => t.point.mapId), ['correct']);
  assert.equal(q.targets[0].shiny, true);
});

test('a reviewed basement floor never aliases the corresponding above-ground floor', () => {
  const f = fixture(' B2F');
  assert.deepEqual(f.search([f.map('above', '2F'), f.map('below', 'B2F')]).targets.map(t => t.point.mapId), ['below']);
  const q = f.search([f.map('above', '2F')]);
  assert.deepEqual(q.targets, []);
  assert.equal(q.unmapped.length, 1);
});

test('a real map with contradictory area provenance cannot reuse this exact encounter zone', () => {
  const f = fixture();
  const wrong = 'unova:other-tower';
  const m = [
    f.map('candidate-conflict', '2F', { candidateEvidence: { routeId: wrong } }),
    f.map('visual-conflict', '2F', { visualReference: { routeId: wrong } }),
    f.map('correct', '2F', { candidateEvidence: { routeId: route.id }, visualReference: { routeId: route.id } }),
  ];
  assert.deepEqual(f.search(m).targets.map(t => t.point.mapId), ['correct']);
});

test('an unfloored encounter keeps the existing reviewed zone route without guessing a floor', () => {
  const f = fixture('');
  assert.deepEqual(f.search([f.map('surface', '')]).targets.map(t => t.point.mapId), ['surface']);
});

test('a matching floor does not revive stale zone geometry', () => {
  const f = fixture(), m = f.map('stale', '2F');
  m.tileGrid.revision = 'r2';
  assert.deepEqual(f.search([m]).targets, []);
});
