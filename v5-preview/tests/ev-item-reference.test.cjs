const {test} = require("node:test");
const assert = require("node:assert/strict");
const ref = require("../v5-ev-item-reference.js");
const base = {held:"none", reamplifier:"off", eligible:true, participated:true, baseEV:10};
const model = patch => ref.modelRecipient({...base, ...patch});

test("two individual Exp. Share holders both get the full base EV", () => {
  const party = [model({}), ...[1, 2].map(() => model({held:"exp-share", participated:false}))];
  assert.deepEqual(party.map(p => p.rawEV), [10, 10, 10]);
  assert.equal(model({held:"exp-share"}).rawEV, 10);
});

test("Macho Brace doubles only the eligible participant's award and slows that holder", () => {
  const switchedOut = model({held:"macho-brace", participated:true});
  assert.equal(switchedOut.rawEV, 20);
  assert.equal(switchedOut.halvesBattleSpeed, true);
  assert.equal(switchedOut.blocksXP, false);
  assert.equal(model({held:"macho-brace", participated:false}).rawEV, 0);
});

test("Training Link grants double EV off the field and bars XP", () => {
  for (const participated of [false, true]) {
    const result = model({held:"training-link", participated});
    assert.equal(result.rawEV, 20);
    assert.equal(result.blocksXP, true);
    assert.equal(result.halvesBattleSpeed, false);
  }
});

test("breeding braces retain the inherited IV stat but add no battle EV", () => {
  assert.equal(Object.keys(ref.powerStats).length, 6);
  for (const [held, stat] of Object.entries(ref.powerStats)) {
    assert.equal(model({held}).breedingStat, stat);
    assert.equal(model({held}).rawEV, 10);
    assert.equal(model({held, participated:false}).rawEV, 0);
  }
  assert.equal(model({participated:false}).rawEV, 0);
});

test("unknown or active Reamplifier, ambiguous eligibility, and unsupported items fail closed", () => {
  for (const held of ["none","exp-share","training-link","macho-brace"]) {
    for (const reamplifier of ["on","unknown",undefined,false]) {
      const r = model({held, reamplifier});
      assert.equal(r.status, "review");
      assert.equal(r.rawEV, null);
    }
  }
  for (const patch of [{eligible:false},{eligible:"yes"},{eligible:undefined},
    {participated:undefined},{participated:"false"},{held:"exp-share + macho-brace"},
    {held:undefined},{held:"constructor"},{held:["power-anklet"]}]) {
    assert.equal(model(patch).rawEV, null);
  }
  assert.equal(ref.modelRecipient(null).rawEV, null);
});

test("bad base EV values are not coerced; actual zero remains distinct from unknown", () => {
  for (const baseEV of [null, undefined, "10", -1, 1.5, Infinity, Number.MAX_SAFE_INTEGER]) {
    assert.equal(model({baseEV}).rawEV, null);
  }
  assert.equal(model({baseEV:0}).rawEV, 0);
});
