'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),C=require('../v5-challenge.js'),R=require('../v5-route-tools.js'),{routes}=require('./regional-room-appearance-fixtures.cjs'),{cases}=require('./guide-item-context-fixtures.cjs');
test('exact existing item context is displayed on allowed and observed Guide pages without changing status or credit',()=>{
 const run=C.newRun({id:'synthetic',name:'Test',at:1,mode:'completion'},2);
 for(const c of cases){
  const r=routes.get(c.area),i=r.items.find(i=>i.id===c.id),key=JSON.stringify([r.id,'items',i.id]),checks=c.done?{[key]:true}:{},available=c.access||[],before=JSON.stringify([r,run,checks,available]);
  assert.equal(i.name,c.name);const o=C.areaObjectives(run,r,checks,R,available),step=C.guideCompletionSteps(run,r,o,R).find(x=>x.keys[0]===key);
  assert(step,key);assert.deepEqual(step.action,c.done?null:{kind:'items',key});assert.equal(step.done,!!c.done);
  for(const x of c.expected)assert.ok(step.note.includes(x),key+' '+step.note);
  const without=C.areaObjectives(run,r,{},R,[]);const row=without.rows.find(x=>x.key===key);
  if(row.state==='access-review')assert(!C.guideCompletionSteps(run,r,without,R).some(x=>x.keys.includes(key)),key);
  assert.equal(JSON.stringify([r,run,checks,available]),before);
 }
});
test('display note validates source values, avoids duplicate explicit facts, retains uncertainty and alternatives',()=>{
 const f=C.guideObjectiveNote;
 assert.equal(f({floor:'B1F',location:'2 Nuggets from the twins',name:'Nugget',quantity:2,requires:[]},'items'),'B1F · 2 Nuggets from the twins');
 assert.equal(f({name:'Potion',quantity:2,note:'Quantity: 2; Requires Surf',requires:['Surf']},'items'),'Quantity: 2; Requires Surf');
 assert.equal(f({name:'Potion',quantity:1,requires:['Surf'],note:'Surf path'},'items'),'Surf path · Listed field access: Surf');
 assert.equal(f({requires:['Strength'],alternativeRequires:[['Surf'],['Rock Climb']]},'items'),'Listed field access: Strength + Surf OR Strength + Rock Climb');
 assert.equal(f({requires:null,alternativeRequires:[['Surf'],['Cut']]},'items'),'Listed field access: Surf OR Cut · Additional requirements unverified');
 assert.equal(f({requires:['Surf'],alternativeRequires:[[]]},'items'),'Listed field access: Surf · Additional requirements unverified');
 assert.equal(f({requires:[],requirementsUnknown:true,note:'Field access requirements not established.'},'items'),'Field access requirements not established.');
 assert.equal(f({quantity:'2',requires:[false],location:'By tree'},'items'),'By tree');
 assert.equal(f({quantity:-2,requires:[]},'items','Exact landmark not yet reviewed.'),'Exact landmark not yet reviewed.');
 assert.equal(f({quantity:2,requires:['Surf'],location:'Near stairs'},'trainers'),'Near stairs');
 assert.equal(f(null,'items'),'');
});
