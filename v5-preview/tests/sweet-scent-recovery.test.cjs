const test = require('node:test');
const assert = require('node:assert/strict');
const { scent, scentReference } = require('../v5-hunt-resources.js');

const base = { hordes: 10, maxPP: 20, initialPP: 5, perUse: 5, restorePP: 10, stock: 1, price: 100, heals: 1 };

test('full-heals-only reports shortfall, ignoring owned items and price', () => {
  const r = scent({ ...base, restorePP: undefined, stock: undefined, price: undefined, recoveryPolicy: 'full-heals-only' });
  assert.deepEqual([r.plannedCastsCovered, r.uncoveredCasts, r.usedHeals, r.usedItems, r.buy, r.cost], [5, 5, 1, 0, 0, 0]);
});

test('owned-items-only consumes the finite stock but plans no purchase', () => {
  const r = scent({ ...base, price: undefined, recoveryPolicy: 'owned-items-only' });
  assert.deepEqual([r.plannedCastsCovered, r.uncoveredCasts, r.usedItems, r.buy, r.cost], [7, 3, 1, 0, 0]);
});

test('a partial refill is not consumed when it cannot fund another cast', () => {
  const r = scent({ ...base, initialPP: 1, restorePP: 3, stock: 1, heals: 0, recoveryPolicy: 'owned-items-only' });
  assert.deepEqual([r.plannedCastsCovered, r.usedItems, r.remainingPP], [0, 0, 1]);
});

test('explicit and legacy purchase budgets agree; invalid policy is rejected', () => {
  const r = scent(base);
  assert.deepEqual(r, scent({ ...base, recoveryPolicy: 'plan-purchases' }));
  assert.deepEqual([r.plannedCastsCovered, r.uncoveredCasts, r.usedItems, r.buy, r.cost], [10, 0, 3, 2, 200]);
  for (const recoveryPolicy of [null, '', 'center', false]) {
    assert.throws(() => scent({ ...base, recoveryPolicy }), /recovery policy/);
  }
});

test('reference models one move PP bar and keeps Ocarina capacity unverified', () => {
  const ref = scentReference.move;
  const out = scent({ ...base, maxPP: ref.basePP, initialPP: ref.basePP, perUse: ref.overworldPPPerUse, restorePP: ref.leppaPP, heals: 0, recoveryPolicy: 'owned-items-only' });
  assert.equal(out.castsPerFull, 4);
  assert.equal(out.plannedCastsCovered, 6);
  assert.equal(scentReference.ocarina.refillAtPC, true);
  assert.equal(scentReference.ocarina.capacity, null);
  assert.equal(scentReference.ocarina.partyMovePPIsSeparate, true);
});

test('bulk simulation conserves PP and item cap waste across many single-point restores', () => {
  const r = scent({ ...base, hordes: 100000, maxPP: 1000, initialPP: 0, perUse: 1000, restorePP: 1, price: 1, heals: 0, stock: 0 });
  assert.deepEqual([r.plannedCastsCovered, r.usedItems, r.remainingPP, r.wastedPP], [100000, 100000000, 0, 0]);
});
