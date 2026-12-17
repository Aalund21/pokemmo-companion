'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('six breeding-family cards gain verified egg, tutor and machine options',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const reviewed=id=>D.selectLearnset(id,null,catalog,opt);
 const rows=id=>reviewed(id).rows.filter(r=>r.method!=='level');
 let count=0;
 for(const [slug,id,total] of [["leafeon",470,8],["glaceon",471,7],["ralts",280,8],["kirlia",281,7],["budew",406,7],["roselia",315,7]]){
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
 const m=(id,name,method)=>rows(id).find(r=>r.name===name&&r.method===method);
 for(const id of [470,471])a.equal(m(id,'Heal Bell','TUTOR').pp,5);
 for(const id of [280,281])a.equal(m(id,'Hypnosis','TUTOR').accuracy,60);
 a.equal(m(280,'Destiny Bond','EGG').pp,5);
 a.deepEqual([m(406,'Sleep Powder','EGG').accuracy,m(406,'Sleep Powder','EGG').pp],[75,15]);
 a.equal(rows(315).filter(r=>r.method==='EGG').length,0);
});
