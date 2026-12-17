'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('selected PokeMMO move methods show exact metadata without conflating level-up, machines, tutors, eggs or previous evolution',()=>{
 const catalog=new Map();
 a.equal(D.selectLearnset(285,undefined,catalog).rows.length,13);
 const check=(id,name,method,[power,accuracy,pp])=>{
  const result=D.selectLearnset(id,undefined,catalog,{includeSelectedMethods:true});
  a.equal(result.kind,'public');a.equal(result.selectedMethods,true);a.ok(result.sourceURLs.length>=2);
  const row=result.rows.find(row=>row.name===name&&row.method===method);
  a.ok(row,name);a.deepEqual([row.level,row.power,row.accuracy,row.pp],[null,power,accuracy,pp]);
 };
 check(285,'Wake-Up Slap','EGG',[70,100,10]);
 check(286,'False Swipe','MACHINE',[40,100,40]);
 check(286,'Substitute','MACHINE',[null,null,10]);
 check(286,'Spore','PREVO',[null,100,15]);
 check(503,'Hydro Cannon','TUTOR',[150,90,5]);
 check(503,'Waterfall','MACHINE',[80,100,15]);
});
test('imported species learnsets (even explicitly empty ones) replace public methods, not merge',()=>{
 for(const id of [285,286,503]){
  a.deepEqual(D.selectLearnset(id,[],new Map(),{includeSelectedMethods:true}),{kind:'imported',sourceURLs:[],rows:[]});
  const imported=D.selectLearnset(id,[{id:1,level:5}],new Map(),{includeSelectedMethods:true});
  a.equal(imported.kind,'imported');a.equal(imported.rows.length,1);
 }
});
