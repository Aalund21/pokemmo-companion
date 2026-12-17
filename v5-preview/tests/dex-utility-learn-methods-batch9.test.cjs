'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('six weather and doubles cards expose cross-checked supplementary machine moves',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const reviewed=id=>D.selectLearnset(id,null,catalog,opt);
 const rows=id=>reviewed(id).rows.filter(r=>r.method!=='level');
 let count=0;
 for(const [slug,id,total] of [["torkoal",324,7],["whimsicott",547,7],["murkrow",198,7],["volcarona",637,7],["kingdra",230,7],["cloyster",91,7]]){
  const extra=rows(id),ref=reviewed(id);
  a.equal(ref.selectedMethods,true);a.equal(extra.length,total);
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.ok(extra.every(r=>r.known&&r.publicReference&&r.level===null&&r.pp>0));
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);count+=total;
 }
 a.equal(count,42);
 const m=(id,name)=>rows(id).find(r=>r.name===name&&r.method==='MACHINE');
 a.deepEqual([m(637,'Overheat').power,m(637,'Overheat').accuracy,m(637,'Overheat').pp],[130,90,5]);
 a.deepEqual([m(547,'Tailwind').power,m(547,'Tailwind').accuracy,m(547,'Tailwind').pp],[null,null,15]);
 a.equal(m(198,'Quash').accuracy,100);
 a.equal(m(91,'Rock Blast').pp,10);
});
