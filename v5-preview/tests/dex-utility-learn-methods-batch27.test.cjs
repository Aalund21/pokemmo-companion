'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('six Unova physical attackers preserve distinct verified machine, tutor, and egg methods',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const full=id=>D.selectLearnset(id,null,catalog,opt),m=(id,name,method)=>full(id).rows.find(r=>r.name===name&&r.method===method);
 let count=0;
 for(const [id,slug,total] of [[532,"timburr",6],[533,"gurdurr",5],[534,"conkeldurr",6],[551,"sandile",6],[552,"krokorok",6],[526,"gigalith",7]]){
  const ref=full(id),extra=ref.rows.filter(r=>r.method!=='level');count+=extra.length;a.equal(extra.length,total);
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);
 }
 a.equal(count,36);
 const egg=m(532,'Mach Punch','EGG');a.deepEqual([egg.power,egg.accuracy,egg.pp],[40,100,30]);
 a.equal(m(534,'Mach Punch','EGG'),undefined);
 a.equal(m(534,'Drain Punch','MACHINE').pp,10);
 for(const id of [551,552]){const r=m(id,'Aqua Tail','TUTOR');a.deepEqual([r.power,r.accuracy,r.pp],[90,90,10]);}
 a.equal(m(526,'Rock Slide','level').level,30);a.equal(m(526,'Rock Slide','MACHINE').pp,10);
});
