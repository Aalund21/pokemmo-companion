'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('five cave-team Unova cards retain distinct verified field moves, tutors and breeding options',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const full=id=>D.selectLearnset(id,null,catalog,opt),m=(id,name,method)=>full(id).rows.find(r=>r.name===name&&r.method===method);
 let count=0;
 for(const [id,slug,total] of [[524,"roggenrola",7],[525,"boldore",7],[529,"drilbur",6],[595,"joltik",8],[596,"galvantula",7]]){
  const ref=full(id),extra=ref.rows.filter(r=>r.method!=='level');count+=extra.length;a.equal(extra.length,total);
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);
 }
 a.equal(count,35);
 a.equal(m(524,'Wide Guard','EGG').pp,10);
 a.equal(m(525,'Block','TUTOR').pp,5);
 a.equal(m(529,'Rock Climb','MACHINE').pp,20);
 a.equal(m(529,'Rapid Spin','level').pp,40);
 a.equal(m(595,'Disable','EGG').accuracy,100);a.equal(m(596,'Disable','EGG'),undefined);
 for(const id of [595,596]){const r=m(id,'Volt Switch','MACHINE');a.deepEqual([r.power,r.accuracy,r.pp],[70,100,20]);a.equal(m(id,'Signal Beam','TUTOR').pp,15);}
});
