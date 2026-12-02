const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const routes = require('../v5-route-tools.js');

const bundle = vm.runInNewContext(
  fs.readFileSync(path.join(__dirname, '../v5-route-data.js'), 'utf8') + '\nV5Routes;'
);
const area = id => bundle.find(route => route.id === id);
const patch = 'https://forums.pokemmo.com/index.php?/topic/201822-changelog-november-19th-2026/#comment-2251706';

test('four updated regions have a sourced, one-time Defog checkpoint without guessed access', () => {
  for (const [id, floor] of [
    ['kanto:pokemon-tower', '1F'],
    ['johto:route-28', undefined],
    ['hoenn:rusturf-tunnel', undefined],
    ['unova:celestial-tower', 'Rooftop']
  ]) {
    const rows = routes.accessItems([area(id)], [], {query: 'Defog', filter: 'unknown'});
    assert.equal(rows.length, 1, id);
    const {item} = rows[0];
    assert.equal(item.id, 'hm-defog', id);
    assert.equal(item.source, patch, id);
    assert.equal(item.floor, floor, id);
    assert.equal(item.repeat, undefined, id);
    assert.equal(item.requires, null, id);
  }
  assert.equal(area('sinnoh:solaceon-ruins').items.filter(i => i.name === 'HM - Defog').length, 1);
});

test('Silver keeps the correct opposing starter line after Burned Tower', () => {
  for (const id of ['johto:goldenrod-tunnel', 'johto:victory-road']) {
    const silver = area(id).trainers.find(t => t.name === 'Rival Silver');
    const battle = routes.selectBattleStage(silver);
    for (const [player, opponent] of [
      ['Chikorita', 'Typhlosion'],
      ['Cyndaquil', 'Feraligatr'],
      ['Totodile', 'Meganium']
    ]) {
      const starter = routes.battleStarter({Johto: player}, 'Johto', battle);
      assert.equal(battle.teamVariants.find(v => v.starter === starter)?.species[0], opponent, id + ' / ' + player);
    }
  }
});
