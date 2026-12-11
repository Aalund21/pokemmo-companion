const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const A = require('../v5-route-tools.js');
const bundled = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../v5-route-data.js'), 'utf8') + '\nV5Routes;');
const stage = 'rematch:Observed repeat battle — level 28, tier unconfirmed';
test('Route 2 repeat evidence never replaces initial battles or guesses repeat tiers', () => {
  const route = require('../routes/unova-route-2.json');
  assert.deepEqual(JSON.parse(JSON.stringify(bundled.find(r => r.id === route.id))), route);
  for (const [name, species, reward] of [
    ['Lass Mali', ['Liepard', 'Pidove'], 448],
    ['Youngster Roland', ['Spearow', 'Herdier'], null]
  ]) {
    const trainer = route.trainers.find(t => t.name === name);
    const initial = A.selectBattleStage(trainer, 'initial');
    assert.equal(initial.team[0].level, 7);
    assert.equal(initial.team[0].species, null);
    const repeat = A.selectBattleStage(trainer, stage);
    assert.deepEqual(repeat.team.map(p => p.species), species);
    assert.deepEqual(repeat.team.map(p => p.level), [28, 28]);
    assert.equal(repeat.listedReward, reward);
    assert.equal(A.summary([route], {}).trainersDone, 0);
  }
});
test('Striaton observed pickups keep stable checkpoint identities and unverified geometry', () => {
  const route = require('../routes/unova-striaton-city.json');
  assert.deepEqual(JSON.parse(JSON.stringify(bundled.find(r => r.id === route.id))), route);
  assert.ok(route.items.length >= 12); // preserve newer item additions
  for (const [id, name, kind] of [['south-x-speed','X Speed','item'], ['alley-dusk-ball','Dusk Ball','gift']]) {
    const item = route.items.find(x => x.id === id);
    assert.equal(item.name, name);
    assert.equal(item.kind, kind);
    assert.equal(item.quantity, 1);
    assert.equal(A.summary([route], {}).itemsDone, 0);
  }
  assert.equal(route.map.coordinates, null);
  assert.equal(route.map.status, 'external-reference-only');
});
