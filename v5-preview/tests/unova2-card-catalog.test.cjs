'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {catalog,counts,validate}=require('../prerelease/unova2/card-catalog.cjs');
const copy=()=>structuredClone(catalog);
test('all eight normal gym teams and all five first League teams are distinct references',()=>{
 assert.equal(counts.gymLeaders,8);assert.equal(counts.leagueMembers,5);
 assert.equal(counts.battles,43);assert.equal(counts.partyVariants,51);assert.equal(counts.interactions,69);assert.equal(counts.productionVerified,0);
 assert.deepEqual(catalog.battles.filter(b=>b.role==='gym-leader').map(b=>b.name),['Cheren','Roxie','Burgh','Elesa','Clay','Skyla','Drayden','Marlon']);
 assert.equal(catalog.battles.find(b=>b.name==='Iris').teams.any.length,6);
 assert(Object.isFrozen(catalog.battles[0].teams.any[0]));
});
test('both Hugh encounters have distinct locations and complete starter-dependent team variants',()=>{
 const h=catalog.battles.filter(b=>b.name==='Hugh');
 assert.equal(h.length,2);assert.notEqual(h[0].id,h[1].id);
 assert.deepEqual(h.map(b=>b.teams.Snivy),[[{species:'Tepig',level:5}],[{species:'Tepig',level:8}]]);
 assert.deepEqual(h.map(b=>b.teams.Oshawott[0].species),['Snivy','Snivy']);
});
test('every badge TM links to its own trainer and achievement',()=>{assert.equal(catalog.interactions.filter(r=>r.battle).length,8);const c=copy();c.interactions.find(r=>r.battle).battle=c.battles[1].id;assert.throws(()=>validate(c));});
test('reject cross-region, fabricated location and unsupported route coordinates',()=>{for(const changes of [{area:'unova:aspertia-gym'},{area:'unova2:unknown'},{x:7},{live:true}]){const c=copy();Object.assign(c.battles[0],changes);assert.throws(()=>validate(c));}});
test('reject production/PTS relabeling and source substitutions',()=>{for(const changes of [{releaseState:'live'},{evidence:'pts-feature-only'}])assert.throws(()=>validate({...copy(),...changes}));const c=copy();c.sources['gym-teams'].url='https://example.com';assert.throws(()=>validate(c));});
test('reject duplication, incomplete roster and missing starter variant',()=>{let c=copy();c.battles.push(c.battles[0]);assert.throws(()=>validate(c));c=copy();c.battles.shift();assert.throws(()=>validate(c));c=copy();delete c.battles.find(b=>b.name==='Hugh').teams.Snivy;assert.throws(()=>validate(c));});
test('reject a League step outside its consecutive attempt',()=>{const c=copy();c.battles.find(b=>b.name==='Iris').attemptGroup='unova:league';assert.throws(()=>validate(c));});
test('hidden and visible items with same name stay separate; seasonal return preserved',()=>{const balls=catalog.interactions.filter(r=>r.area==='unova2:route-20'&&r.name==='Poké Ball');assert.equal(balls.length,2);assert.deepEqual(balls.map(b=>b.kind),['hidden','pickup']);assert.deepEqual(balls[1].requirements,['autumn']);});
test('trade costs and starter choice cannot be mistaken for free repeatable pickups',()=>{const trade=catalog.interactions.find(r=>r.kind==='trade');assert.deepEqual(trade.cost,{name:'Poké Ball',quantity:1});assert.equal(trade.repeat,'daily');let c=copy();delete c.interactions.find(r=>r.kind==='trade').cost;assert.throws(()=>validate(c));c=copy();c.interactions.find(r=>r.kind==='choice').quantity=3;assert.throws(()=>validate(c));});
test('invalid levels and item quantities rejected',()=>{let c=copy();c.battles[0].teams.any[0].level=101;assert.throws(()=>validate(c));c=copy();c.interactions[0].quantity=0;assert.throws(()=>validate(c));});
