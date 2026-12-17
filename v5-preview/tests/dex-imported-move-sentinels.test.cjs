'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('imported display translates exact export sentinels without touching the raw catalog or PP',()=>{
 const samples=[
  [{id:9001,name:'Status fixture',type:'MACHINE'},{skill_damage_type:'STATUS',type:'NORMAL',base_power:0,base_accuracy:101,base_pp:20},[0,null,20]],
  [{id:9002,name:'Fixed damage fixture',type:'TUTOR'},{skill_damage_type:'PHYSICAL',type:'FIGHTING',base_power:1,base_accuracy:100,base_pp:20},[null,100,20]],
  [{id:9003,name:'Never-miss damage fixture',type:'EGG'},{skill_damage_type:'SPECIAL',type:'FLYING',base_power:60,base_accuracy:101,base_pp:20},[60,null,20]],
  [{id:9004,name:'One-hit fixture',type:'LEVEL',level:60},{skill_damage_type:'PHYSICAL',type:'GROUND',base_power:1,base_accuracy:30,base_pp:5},[null,30,5]],
  [{id:9005,name:'Ordinary attack',type:'MACHINE'},{skill_damage_type:'SPECIAL',type:'FIRE',base_power:130,base_accuracy:90,base_pp:5},[130,90,5]],
  [{id:9006,name:'Missing catalog row',type:'EGG'},undefined,[null,null,null]]
 ];
 const imported=samples.map(([entry])=>Object.freeze(entry)),catalog=new Map(samples.filter(([,raw])=>raw).map(([entry,raw])=>[entry.id,Object.freeze(raw)]));
 const selected=D.selectLearnset(1,imported,catalog,{includeSelectedMethods:true});
 a.equal(selected.kind,'imported');a.deepEqual(selected.sourceURLs,[]);
 a.deepEqual(selected.rows.map(r=>[r.power,r.accuracy,r.pp]),samples.map(([, ,expected])=>expected));
 a.deepEqual(selected.rows.map(r=>[r.method,r.level]),imported.map(m=>[m.type,m.level??null]));
 a.deepEqual(selected.rows.map(r=>r.known),[true,true,true,true,true,false]);
 a.equal(catalog.get(9001).base_accuracy,101);a.equal(catalog.get(9002).base_power,1);
 a.deepEqual(D.selectLearnset(1,[],catalog,{includeSelectedMethods:true}).rows,[]);
 const publicRow=D.selectLearnset(1,null,catalog).rows.find(r=>r.name==='Synthesis');
 a.deepEqual([publicRow.power,publicRow.accuracy,publicRow.pp],[null,null,5]);
});
