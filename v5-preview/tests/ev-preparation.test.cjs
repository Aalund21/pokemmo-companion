const test=require('node:test'),assert=require('node:assert/strict');
(function suite(test,a,api){
 const current=[0,0,0,0,0,0],target=[0,252,0,0,0,0],base={current,target,yield:[0,10,0,0,0,0],recipientConfirmed:true,conditionsConfirmed:true};
 test("caps at 252 for exact max stat",()=>{const r=api.plan(base);a.equal(r.battles,26);a.equal(r.final[1],252)});
 test("exact nonmax target refuses overshoot",()=>{const r=api.plan({...base,target:[0,24,0,0,0,0]});a.equal(r.status,"would-overshoot");a.equal(r.safeBattles,2)});
 test("unwanted EV gain rejected",()=>a.equal(api.plan({...base,yield:[1,10,0,0,0,0]}).safeBattles,0));
 test("existing unwanted EVs require removal first",()=>{const r=api.deficits([4,100,0,0,0,0],target);a.equal(r.status,"reduce-excess-first");a.equal(r.minimumRemoval,4)});
 test("total cap enforced",()=>a.throws(()=>api.deficits(current,[252,252,252,0,0,0])));
 test("unknown recipient or conditions never forecasts",()=>a.equal(api.plan({...base,recipientConfirmed:false}).status,"review"));
 test("complete spread no extra battles",()=>a.equal(api.plan({...base,current:target}).battles,0));
 test("single-stat training partial for multi-stat target",()=>{const r=api.plan({...base,target:[0,252,0,0,0,252]});a.equal(r.status,"partial");a.equal(r.safeBattles,26)});
 test("reference horde yields kept separate from received gains",()=>{const p={name:"fixture",obtainable:true,yields:{ev_hp:0,ev_attack:2,ev_defense:0,ev_sp_attack:0,ev_sp_defense:0,ev_speed:0},locations:[{region_name:"Unova",location_name:"Fixture",is_horde_5x:true}]};const r=api.spots([p],1,"Unova");a.equal(r[0].baseYield[1],10);a.equal(r[0].recipientYield,null);a.equal(r[0].pure,true)});
 test("missing yield stat excluded rather than assumed zero",()=>a.equal(api.spots([{name:"fixture",obtainable:true,yields:{ev_attack:2},locations:[{}]}],1).length,0));
})(test,assert,require('../v5-ev-preparation.js'));
