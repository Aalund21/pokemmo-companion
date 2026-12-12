const test = require('node:test');
const assert = require('node:assert/strict');
const rematch = require('../v5-rematch.js');
const tools = require('../v5-route-tools.js');
const one = { id: 'npc:unova:route-3:one', name: 'Youngster Lee', rematchListed: true };
const two = { id: 'npc:unova:route-3:two', name: 'Youngster Lee', rematchListed: true };
const route = { id: 'unova:route-3', name: 'Route 3', region: 'Unova', trainers: [one, two] };
const key = (r, t) => JSON.stringify([r.id, 'trainers', t.id]);
const activity = rematch.registration(route, one, []).activity;
const review = (a, routes = [route]) => rematch.opponentReference(a, routes, tools);

test('a same-name opponent cannot borrow another trainer’s reviewed checkpoint', () => {
  assert.equal(review({ ...activity, routeCheckpoint: key(route, two) }).target, null);
  assert.equal(review(activity).target.entry.id, one.id);
});

test('a saved link with the right trainer ID but wrong area is not reviewed', () => {
  const other = { ...route, id: 'unova:route-4', name: 'Route 4' };
  assert.equal(review({ ...activity, routeCheckpoint: key(other, one) }, [route, other]).target, null);
  const duplicateLabel = { ...route, id: 'unova:route-3-second-area' };
  assert.equal(review({ ...activity, routeCheckpoint: key(duplicateLabel, one) }, [route, duplicateLabel]).target, null);
});

test('existing canonical links without an area ID keep working when the area is unambiguous', () => {
  const { routeId, ...legacy } = activity;
  assert.equal(review(legacy).target.entry.id, one.id);
  assert.equal(review({ ...legacy, location: 'Route 4' }).target, null);
  const collision = { ...route, id: 'unova:route-3-side' };
  assert.equal(review(legacy, [route, collision]).target, null);
});

test('unknown identity, unresolved stage, and gym-to-NPC links never promote', () => {
  for (const flag of ['stageUnresolved', 'identityUnknown']) {
    const changed = { ...route, trainers: [{ ...one, [flag]: true }] };
    assert.equal(review(activity, [changed]).target, null);
    assert.equal(review({ ...activity, routeCheckpoint: undefined }, [changed]).candidate, undefined);
  }
  assert.equal(review({ ...activity, id: 'gym:Unova:2' }).target, null);
});

test('exact source ID wins the candidate review over another same-name trainer', () => {
  assert.equal(review({ ...activity, routeCheckpoint: undefined }).candidate, key(route, one));
  assert.equal(review({ ...activity, id: 'npc:manual', routeCheckpoint: undefined }).candidate, undefined);
});
