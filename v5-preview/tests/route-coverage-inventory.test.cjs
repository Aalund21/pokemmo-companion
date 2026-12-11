const test=require('node:test'),assert=require('node:assert/strict');
const {audit}=require('../tools/route-coverage-inventory.cjs');
test('groups areas without treating missing entries or rewards as confirmed absence',()=>{
 const rows=[{id:'a',region:'Unova',items:[{requires:null}],trainers:[{listedReward:null}],npcs:[],connections:[]},{id:'b',region:'Unova',items:[],trainers:[]},{id:'c',region:'Johto',items:[],trainers:[]}];
 const result=audit(rows);assert.equal(result.length,2);
 const u=result.find(x=>x.region==='Unova');assert.equal(u.areas,2);assert.equal(u.items,1);assert.equal(u.trainers,1);assert.equal(u.gaps[0].id,'b');assert.equal(u.gaps[1].unknownItems,1);assert.equal(u.gaps[1].unknownTrainers,1);
});
test('known zero reward and explicit empty requirements are not unknown',()=>{
 const [g]=audit([{id:'a',region:'Kanto',items:[{requires:[]}],trainers:[{listedReward:0}],npcs:[{}],connections:[{}]}]);assert.deepEqual(g.gaps,[]);
});
