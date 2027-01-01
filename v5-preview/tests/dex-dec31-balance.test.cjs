'use strict';
const a=require('node:assert/strict'),test=require('node:test'),D=require('../v5-dex-detail.js'),A=require('../v5-dex-public-abilities.js');
const changes={'Rock Slide':{accuracy:95},Crabhammer:{accuracy:95},Screech:{accuracy:100},'Metal Sound':{accuracy:100},'Steel Wing':{accuracy:100},'Frost Breath':{accuracy:100},Slash:{power:80},'Bone Rush':{power:30},'Night Daze':{power:90},'Iron Head':{},Growth:{type:'GRASS'},Protect:{pp:5},Sandstorm:{pp:5},Wish:{pp:5},'Fake Out':{}};
test('current public move card projection applies all 15 official move changes, with no new learnset records',()=>{
 const seen=new Set();
 for(let id=1;id<=649;id++){
  const historical=D.selectLearnset(id,null,new Map(),{includeSelectedMethods:true,includeReviewedAdditions:true});
  const before=JSON.stringify(historical),shown=D.currentLearnset(historical);
  a.equal(shown.kind,historical.kind);a.equal(shown.rows.length,historical.rows.length);a.equal(JSON.stringify(historical),before);
  for(let i=0;i<shown.rows.length;i++){
   const r=shown.rows[i],old=historical.rows[i];
   a.equal(r.name,old.name);a.equal(r.method,old.method);a.equal(r.level,old.level);
   if(!Object.hasOwn(changes,r.name)){a.deepEqual(r,old);continue}
   seen.add(r.name);for(const [k,v] of Object.entries(changes[r.name]))a.equal(r[k],v,id+' '+r.name+' '+k);
   a.match(shown.balanceSource,/202544-changelog-december-31st-2026/);
   if(['Rock Slide','Iron Head'].includes(r.name))a.equal(r.balancePatch,'Flinch chance 20%');
   if(r.name==='Fake Out')a.match(r.balancePatch,/first turn.*except contests/);
  }
 }
 a.deepEqual([...seen].sort(),Object.keys(changes).sort());
});
test('private historic import stats and unknown metadata stay unchanged, while the dated change is shown separately',()=>{
 const input={kind:'imported',sourceURLs:[],rows:[{name:'Rock Slide',known:true,accuracy:90,power:75,pp:10},{name:'Wish',known:false,pp:null},{name:'Healing Wish',known:true,pp:10}]};
 const before=JSON.stringify(input),shown=D.currentLearnset(input);
 a.equal(JSON.stringify(input),before);a.equal(shown.rows[0].accuracy,90);a.match(shown.rows[0].balancePatch,/Accuracy 95.*Flinch chance 20%/);a.deepEqual(shown.rows.slice(1),input.rows.slice(1));
 a.equal(D.currentLearnset({kind:'imported',rows:[{name:'Rock Slide',known:false}]}).balanceSource,undefined);
 a.equal(D.currentLearnset({kind:'unavailable',rows:[]}).balanceSource,undefined);
});
test('three changed ability effects carry the dated official source without changing hidden slot availability',()=>{
 a.match(A.effect('Healer'),/50%.*each adjacent ally/);a.match(A.effect('Toxic Boost'),/Doubles physical move power/);a.match(A.effect('Run Away'),/switching out despite.*trapping abilities/);
 for(const name of ['Healer','Toxic Boost','Run Away'])a.match(A.effectSource(name),/202544-changelog-december-31st-2026/);
 a.equal(A.effectSource('Technician'),null);a.equal(A.get(335).rows.find(r=>r.name==='Toxic Boost').slot,'hidden');
});
