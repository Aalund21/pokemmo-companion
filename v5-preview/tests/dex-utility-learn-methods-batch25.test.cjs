'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('six Dragon-family cards distinguish confirmed breeding, tutor, and machine moves',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const full=id=>D.selectLearnset(id,null,catalog,opt),m=(id,name,method)=>full(id).rows.find(r=>r.name===name&&r.method===method);
 let count=0;
 for(const [id,slug,total] of [[443,"gible",6],[444,"gabite",5],[371,"bagon",7],[372,"shelgon",6],[610,"axew",6],[611,"fraxure",6]]){
  const ref=full(id),extra=ref.rows.filter(r=>r.method!=='level');count+=extra.length;a.equal(extra.length,total);
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);
 }
 a.equal(count,36);
 const egg=m(371,'Dragon Rush','EGG');a.deepEqual([egg.power,egg.accuracy,egg.pp],[100,75,10]);
 a.equal(m(372,'Dragon Rush','EGG'),undefined);
 for(const id of [443,371,372])a.equal(m(id,'Twister','TUTOR').pp,20);
 for(const id of [610,611]){const r=m(id,'Endeavor','MACHINE');a.deepEqual([r.power,r.accuracy,r.pp],[null,100,5]);}
});
