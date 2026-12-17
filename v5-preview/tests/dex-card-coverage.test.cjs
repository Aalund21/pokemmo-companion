'use strict';
const a=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path');
const {namesFromHtml,inventory,compare}=require('../tools/dex-card-coverage.cjs');
const names=namesFromHtml(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'));
const move=(overrides={})=>({level:null,name:'Fixture',type:'NORMAL',category:'Physical',power:40,accuracy:100,pp:10,method:'MACHINE',...overrides});
const refs=['https://source-a.example/species','https://source-b.example/species'];
const fake=(species=[])=>inventory(names,{select:id=>({sourceURLs:refs,rows:id===1?species:[]}),ability:()=>null,encounters:()=>[]});
test('audit inventories bundled level-up, selected methods, abilities and named encounters independently',()=>{
 const report=inventory(names);
 a.equal(report.total.species,649);
 a.equal(report.total.levelUpSpecies,649);
 a.equal(report.total.levelUpRows,14282);
 a.equal(report.total.abilitySpecies,649);
 a.deepEqual(report.issues,[]);
 a.equal(report.total.selectedSpecies+report.missingSelected.length,649);
 a.equal(Object.values(report.total.selectedByMethod).reduce((n,v)=>n+v,0),report.total.selectedRows);
 a.ok(report.total.numericEncounterSpecies<report.total.encounterSpecies);
 a.ok(report.total.hiddenSlotSpecies<report.total.abilitySpecies);
 a.equal(Object.values(report.generations).reduce((n,g)=>n+g.species,0),649);
});
test('stray, duplicate, and invalid rows do not inflate method coverage',()=>{
 const report=fake([move(),move(),move({method:'PREVO'}),move({name:'Invalid',pp:0}),move({name:'Unknown method',method:'OTHER'})]);
 a.equal(report.total.selectedSpecies,1);a.equal(report.total.selectedRows,2);
 a.equal(report.total.selectedByMethod.PRE_EVOLUTION,1);
 a.deepEqual(report.issues.map(r=>r.reason),['duplicate-method-row','invalid-move-metadata','invalid-move-metadata']);
 a.equal(report.missingSelected.length,648);
});
test('comparison exposes missing previously bundled data and truly newly covered species',()=>{
 const first=fake([move()]),next=fake([]),d=compare(first,next);
 a.deepEqual(d.dropped,[{id:1,name:'Bulbasaur',dimension:'selectedRows',from:1,to:0}]);
 a.deepEqual(compare(next,first).newlyCoveredSelected,[{id:1,name:'Bulbasaur'}]);
 const mismatched={...first,species:first.species.map(x=>x.id===2?{...x,name:'Wrong'}:x)};
 a.throws(()=>compare(mismatched,next),/identities/);
});
