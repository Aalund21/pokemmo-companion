'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('six Sweet Scent support cards distinguish selected machines and tutors from egg and level moves',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const full=id=>D.selectLearnset(id,null,catalog,opt),m=(id,name,method)=>full(id).rows.find(r=>r.name===name&&r.method===method);
 let count=0;
 for(const [id,slug,total] of [[590,"foongus",7],[591,"amoonguss",7],[43,"oddish",8],[44,"gloom",7],[45,"vileplume",7],[182,"bellossom",7]]){
  const ref=full(id),extra=ref.rows.filter(r=>r.method!=='level');count+=extra.length;a.equal(extra.length,total);
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.deepEqual([m(id,'Sweet Scent','MACHINE').accuracy,m(id,'Sweet Scent','MACHINE').pp],[100,20]);
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);
 }
 a.equal(count,43);
 for(const id of [590,591])a.deepEqual([m(id,'Gastro Acid','TUTOR').accuracy,m(id,'Gastro Acid','TUTOR').pp],[100,10]);
 a.equal(m(43,'Teeter Dance','EGG').pp,20);
 a.equal(m(45,'Synthesis','TUTOR').pp,5);
 for(const id of [44,45,182])a.equal(m(id,'Teeter Dance','EGG'),undefined);
});
