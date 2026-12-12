const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-route-tools.js');
const n=['unova:n-s-castle','npc:unova:n-s-castle:n','initial',{kind:'opponent',starter:null},{species:'Reshiram',level:52},'Fusion Fire'];
const h=['johto:bell-tower','npc:johto:bell-tower:roof-ho-oh-boss-encounter','initial',{kind:'phase',label:'Second Phase'},{species:'Ho-Oh',level:45},'Purification'];
test('source conflict is exact contextual evidence, not a global move alias',()=>{
 a.ok(R.trainerMoveEvidence(...n).note.includes('Fusion Flare'));
 a.equal(R.trainerMoveIndex()('Fusion Fire').type,null);
 for(const [i,v] of [[0,'unova:route-1'],[1,'other'],[2,'rematch'],[3,{kind:'partner',starter:null}],[4,{species:'Reshiram',level:53}],[5,'Fusion Flare']]){const x=n.slice();x[i]=v;a.equal(R.trainerMoveEvidence(...x),null);}
});
test('custom move references are isolated to exact boss phase and name',()=>{
 a.ok(R.trainerMoveEvidence(...h).note.includes('unverified'));
 const marked=h.slice();marked[5]='Sacred Fire☆';a.ok(R.trainerMoveEvidence(...marked));
 marked[5]='Sacred Fire';a.equal(R.trainerMoveEvidence(...marked),null);
 const first=h.slice();first[3]={kind:'phase',label:'First Phase'};first[5]='Burning Wind';a.ok(R.trainerMoveEvidence(...first));first[5]='Purification';a.equal(R.trainerMoveEvidence(...first),null);
 a.equal(R.trainerMoveIndex()('Sacred Fire☆').category,null);
});