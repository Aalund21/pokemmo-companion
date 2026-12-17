'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('Hoenn starter breeding cards distinguish Egg moves from Pledge tutors and field TMs',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const reviewed=id=>D.selectLearnset(id,null,catalog,opt);
 const rows=id=>reviewed(id).rows.filter(r=>r.method!=='level');
 let count=0;
 for(const [slug,id,total] of [["treecko",252,7],["grovyle",253,6],["torchic",255,7],["combusken",256,6],["mudkip",258,7],["marshtomp",259,6]]){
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
 for(const [id,name] of [[252,'Grass Pledge'],[253,'Grass Pledge'],[255,'Fire Pledge'],[256,'Fire Pledge'],[258,'Water Pledge'],[259,'Water Pledge']])a.deepEqual([m(id,name,'TUTOR').power,m(id,name,'TUTOR').accuracy,m(id,name,'TUTOR').pp],[80,100,10]);
 a.equal(m(252,'Grass Whistle','EGG').accuracy,55);
 a.equal(m(255,'Feint','EGG').pp,10);
 a.equal(m(258,'Wide Guard','EGG').pp,10);
 for(const id of [253,256,259])a.equal(rows(id).filter(r=>r.method==='EGG').length,0);
});
