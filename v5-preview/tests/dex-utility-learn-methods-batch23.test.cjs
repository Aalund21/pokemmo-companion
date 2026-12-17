'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('Gastly, Haunter and the Duskull family retain distinct checked TM, tutor and egg methods',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const full=id=>D.selectLearnset(id,null,catalog,opt),m=(id,name,method)=>full(id).rows.find(r=>r.name===name&&r.method===method);
 let count=0;
 for(const [id,slug,total] of [[92,"gastly",7],[93,"haunter",6],[355,"duskull",6],[356,"dusclops",5],[477,"dusknoir",6]]){
  const ref=full(id),extra=ref.rows.filter(r=>r.method!=='level');count+=extra.length;a.equal(extra.length,total);
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);
 }
 a.equal(count,30);
 for(const id of [92,93]){const r=m(id,'Hypnosis','TUTOR');a.deepEqual([r.power,r.accuracy,r.pp],[null,60,20]);a.ok(m(id,'Hypnosis','level'));}
 a.equal(m(355,'Memento','EGG').pp,10);
 a.equal(m(356,'Helping Hand','MACHINE').pp,20);
 a.equal(m(477,'Ally Switch','MACHINE').pp,15);
 for(const id of [93,356,477])a.equal(m(id,'Memento','EGG'),undefined);
});
