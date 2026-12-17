'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const D=require('../v5-dex-detail.js');
test('official 2026 TM updates surface as selected compatible moves rather than level-up rows',()=>{
 const get=(id,imp=null,includeSelectedMethods=true)=>D.selectLearnset(id,imp,new Map(),{includeSelectedMethods,includeReviewedAdditions:true});
 const src="https://forums.pokemmo.com/index.php?/topic/196308-changelog-lunar-new-year-2026/#comment-2217174";
 const affected=[1,2,3,7,8,9,15,23,26,35,36,39,40,42,52,53,56,71,80,115,120,121,122,123,127,136,137,149,152,153,154,158,159,160,167,168,169,172,173,174,181,196,197,199,212,214,225,227,233,253,256,257,258,308,310,315,316,325,326,334,335,352,353,354,358,359,362,373,374,375,376,396,397,398,406,407,427,428,433,439,444,445,470,471,474,475,478,491,498,499,500,504,505,509,510,511,514,515,516,517,518,529,530,531,538,539,545,551,553,559,560,562,569,587,590,591,602,604,607,608,609,622,623,638,639,640];
 const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
 for(const id of affected){
  const ref=get(id),machines=ref.rows.filter(x=>x.method==='MACHINE');
  a.ok(ref.sourceURLs.includes(src),id);
  a.equal(new Set(machines.map(x=>norm(x.name))).size,machines.length,id);
  a.deepEqual(ref.rows.filter(x=>x.method==='level'),get(id,null,false).rows,id);
  a.deepEqual(get(id,[]).rows,[],id);
 }
 for(const [id,name,type,cat,power,acc,pp] of [[1,"Sludge Wave","POISON","Special",95,100,10],[7,"Iron Head","STEEL","Physical",80,100,15],[26,"Drain Punch","FIGHTING","Physical",75,100,10],[39,"Fake Out","NORMAL","Physical",40,100,10],[42,"X-Scissor","BUG","Physical",80,100,15],[52,"Spikes","GROUND","Status",null,null,20]]){
  const row=get(id).rows.find(x=>x.method==='MACHINE'&&x.name===name);
  a.ok(row,name);
  a.deepEqual([row.type,row.category,row.power,row.accuracy,row.pp],[type,cat,power,acc,pp]);
 }
 for(const id of [384,647])a.ok(get(id).rows.every(x=>x.method==='level'),id);
});
