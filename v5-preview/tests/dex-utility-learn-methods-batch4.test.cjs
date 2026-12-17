'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('Unova and rematch cards preserve current extra methods and exact import precedence',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const reviewed=id=>D.selectLearnset(id,null,catalog,opt);
 const rows=id=>reviewed(id).rows.filter(r=>r.method!=='level');
 let count=0;
 for(const [slug,id,total] of [["serperior",497,7],["emboar",500,7],["snivy",495,7],["tepig",498,7],["oshawott",501,7],["typhlosion",157,5],["chandelure",609,5],["garchomp",445,5]]){
  const extra=rows(id),ref=reviewed(id);
  a.equal(ref.selectedMethods,true);a.equal(extra.length,total);
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.ok(extra.every(r=>r.known&&r.publicReference&&r.level===null&&r.pp>0));
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);count+=total;
 }
 a.equal(count,50);
 const move=(id,name,method)=>rows(id).find(r=>r.name===name&&r.method===method);
 a.equal(move(497,'Frenzy Plant','TUTOR').pp,5);
 a.equal(move(498,'Yawn','EGG').accuracy,null);
 a.equal(move(501,'Sacred Sword','EGG').power,90);
 a.equal(move(609,'Trick Room','MACHINE').pp,5);
 a.equal(move(445,'Aqua Tail','TUTOR').accuracy,90);
});
