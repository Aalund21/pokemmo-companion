'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('Kanto starter breeding cards distinguish Egg moves from Pledge tutors and field TMs',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const reviewed=id=>D.selectLearnset(id,null,catalog,opt);
 const rows=id=>reviewed(id).rows.filter(r=>r.method!=='level');
 let count=0;
 for(const [slug,id,total] of [["bulbasaur",1,8],["ivysaur",2,7],["charmander",4,7],["charmeleon",5,6],["squirtle",7,7],["wartortle",8,6]]){
  const extra=rows(id),ref=reviewed(id);
  a.equal(ref.selectedMethods,true);a.equal(extra.length,total);
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.ok(extra.every(r=>r.known&&r.publicReference&&r.level===null&&r.pp>0));
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);count+=total;
 }
 a.equal(count,41);
 const m=(id,name,method)=>rows(id).find(r=>r.name===name&&r.method===method);
 for(const [id,name] of [[1,'Grass Pledge'],[2,'Grass Pledge'],[4,'Fire Pledge'],[5,'Fire Pledge'],[7,'Water Pledge'],[8,'Water Pledge']])a.deepEqual([m(id,name,'TUTOR').power,m(id,name,'TUTOR').accuracy,m(id,name,'TUTOR').pp],[80,100,10]);
 a.equal(m(1,'Ingrain','EGG').pp,20);
 a.equal(m(4,'Belly Drum','EGG').pp,10);
 a.equal(m(7,'Mirror Coat','EGG').power,null);
 for(const id of [2,5,8])a.equal(rows(id).filter(r=>r.method==='EGG').length,0);
});
