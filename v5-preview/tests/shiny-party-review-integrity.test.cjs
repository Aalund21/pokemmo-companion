const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../v5-challenge.js');

const startedAt = 1_000, checkedAt = 1_900, now = 2_000;
function review({ allowTrade = false, allowEvolution = false, starterException = false, members = [] } = {}) {
  const run = C.newRun({ id: 'fixture', name: 'Fictional run', at: startedAt, shinyMode: 'team', progression: 'strict', allowTrade, allowEvolution, starterException }, now);
  const caught = { speciesId: 1, origin: 'caught', stage: 'original', variant: 'shiny' };
  return C.reviewParty(run, { at: checkedAt, confirmed: true, members: [caught, ...members] }, ['Fixture One', 'Fixture Two'], now);
}
function withParty(run, patch) { return { ...run, party: { ...run.party, ...patch } }; }
function withMember(run, patch) { return withParty(run, { members: [{ ...run.party.members[0], ...patch }] }); }
const canPass = run => C.reviewedTeam(run, now).allowed;

test('reviewed team needs a numeric, finite and in-run confirmation time', () => {
  const run = review();
  assert.equal(canPass(run), true);
  for (const at of [undefined, null, NaN, Infinity, '1900', startedAt - 1, now + 1]) {
    assert.equal(canPass(withParty(run, { at })), false, String(at));
  }
});

test('saved members cannot pass with missing or unrecognized observation fields', () => {
  const run = review();
  for (const field of ['origin', 'stage', 'variant']) {
    for (const value of [undefined, null, 'unknown', 'invented']) {
      assert.equal(canPass(withMember(run, { [field]: value })), false, field + ': ' + value);
    }
  }
  assert.equal(canPass(withMember(run, { speciesId: 0 })), false);
  assert.equal(canPass(withMember(run, { speciesId: '1' })), false);
  assert.equal(canPass(withMember(run, { name: '' })), false);
  assert.equal(canPass(withParty(run, { members: [null] })), false);
});

test('stored flags cannot contradict the actual documented origin, stage or variant', () => {
  const run = review();
  for (const patch of [
    { origin: 'trade', trade: false },
    { stage: 'evolved', evolution: false },
    { variant: 'normal', shiny: true },
    { origin: 'starter', starter: false },
  ]) assert.equal(canPass(withMember(run, patch)), false, JSON.stringify(patch));
});

test('party review cannot reuse a slot, lose slot ordering, or claim two starters', () => {
  const run = review({ starterException: true });
  const [one] = run.party.members;
  assert.equal(canPass(withParty(run, { members: [one, one] })), false);
  assert.equal(canPass(withMember(run, { id: '6' })), false);
  const starter = { ...one, origin: 'starter', starter: true, variant: 'normal', shiny: false };
  assert.equal(canPass(withParty(run, { members: [starter, { ...starter, id: '2' }] })), false);
});

test('actual review still honors trade, evolution and starter rules independently', () => {
  const evolvedTrade = { speciesId: 2, origin: 'trade', stage: 'evolved', variant: 'shiny' };
  assert.equal(canPass(review({ allowTrade: true, allowEvolution: true, members: [evolvedTrade] })), true);
  assert.equal(canPass(review({ allowTrade: false, allowEvolution: true, members: [evolvedTrade] })), false);
  assert.equal(canPass(review({ allowTrade: true, allowEvolution: false, members: [evolvedTrade] })), false);
  const starter = { speciesId: 2, origin: 'starter', stage: 'original', variant: 'normal' };
  assert.equal(canPass(review({ starterException: true, members: [starter] })), true);
  assert.equal(canPass(review({ starterException: false, members: [starter] })), false);
  const off = C.updateRules(withParty(review(), { at: undefined, members: [null] }), { mode: 'story', shinyMode: 'off' });
  assert.equal(canPass(off), true);
});
