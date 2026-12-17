'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('seven utility and competitive cards expose source-backed additional TM/HM moves',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const reviewed=id=>D.selectLearnset(id,null,catalog,opt);
 const rows=id=>reviewed(id).rows.filter(r=>r.method!=='level');
 let count=0;
 for(const [slug,id,total] of [["sableye",302,5],["machamp",68,5],["gliscor",472,7],["hydreigon",635,7],["haxorus",612,6],["jellicent",593,7],["bronzong",437,7]]){
  const extra=rows(id),ref=reviewed(id);
  a.equal(ref.selectedMethods,true);a.equal(extra.length,total);
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.ok(extra.every(r=>r.known&&r.publicReference&&r.level===null&&r.pp>0));
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);count+=total;
 }
 a.equal(count,44);
 const m=(id,name)=>rows(id).find(r=>r.name===name&&r.method==='MACHINE');
 a.equal(m(472,'Roost').pp,5);
 a.equal(m(635,'Nasty Plot').pp,20);
 a.deepEqual([m(593,'Icy Wind').power,m(593,'Icy Wind').accuracy,m(593,'Icy Wind').pp],[55,95,15]);
 a.equal(m(437,'Skill Swap').pp,10);
});
