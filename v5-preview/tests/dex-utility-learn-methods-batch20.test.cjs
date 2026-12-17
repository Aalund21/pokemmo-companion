'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('all regional starter stages now have selected nonlevel methods, with six newly checked cards',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const reviewed=id=>D.selectLearnset(id,null,catalog,opt);
 const rows=id=>reviewed(id).rows.filter(r=>r.method!=='level');
 let count=0;
 for(const [slug,id,total] of [["servine",496,6],["pignite",499,6],["dewott",502,6],["torterra",389,7],["infernape",392,7],["empoleon",395,7]]){
  const extra=rows(id),ref=reviewed(id);
  a.equal(ref.selectedMethods,true);a.equal(extra.length,total);
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.ok(extra.every(r=>r.known&&r.publicReference&&r.level===null&&r.pp>0));
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);count+=total;
 }
 a.equal(count,39);
 const m=(id,name,method)=>rows(id).find(r=>r.name===name&&r.method===method);
 for(const [id,name] of [[496,'Grass Pledge'],[499,'Fire Pledge'],[502,'Water Pledge']])a.deepEqual([m(id,name,'TUTOR').power,m(id,name,'TUTOR').accuracy,m(id,name,'TUTOR').pp],[80,100,10]);
 for(const [id,name] of [[389,'Frenzy Plant'],[392,'Blast Burn'],[395,'Hydro Cannon']])a.deepEqual([m(id,name,'TUTOR').power,m(id,name,'TUTOR').accuracy,m(id,name,'TUTOR').pp],[150,90,5]);
 for(const start of [1,152,252,387,495])for(let i=0;i<9;i++)a.ok(rows(start+i).length>0);
});
