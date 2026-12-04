const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-context-feedback.js');
const now=Date.UTC(2026,11,3,12),base={id:'report-1',build:'0.316',category:'Timer or progression',description:'Timer continued after logout',confirmed:true,target:{module:'Adventure',page:'Playthrough',kind:'timer',path:[1,2]},component:'Playthrough timer'};
test('report records exact page and component position, with no private metadata',()=>{
 const rows=A.create({...base,account:'private',rawChat:'secret',target:{...base.target,profile:'private',value:'secret'}},[],now);
 const exported=A.exportReport({...rows[0],account:'private',rawChat:'secret'});
 assert.deepEqual(exported.report.target,base.target);
 assert.equal(exported.report.description,base.description);
 assert.equal(exported.report.at,now);
 assert.equal(exported.format,'pokemmo-v5-context-feedback-v1');
 assert.doesNotMatch(JSON.stringify(exported),/private|secret/);
});
test('whole-page and component reports are separate, with no mutation of existing history',()=>{
 const rows=A.create(base,[],now);
 const page=A.create({...base,id:'report-2',target:{module:'Workshop',page:'Farming',kind:'page',path:[]}},rows,now);
 assert.equal(rows.length,1);assert.equal(page.length,2);
 assert.equal(page[1].target.kind,'page');
 const path=[1,2];const x=A.context({...base.target,path});path.push(3);assert.deepEqual(x.path,[1,2]);
});
test('invalid targets, unconfirmed reports, duplicate IDs and excessive input are rejected',()=>{
 for(const bad of [{confirmed:false},{description:''},{description:'x'.repeat(2001)},{category:'fake'},{target:{...base.target,kind:'unknown'}},{target:{...base.target,path:[-1]}},{target:{...base.target,kind:'page'}},{component:'x'.repeat(121)}])assert.throws(()=>A.create({...base,...bad},[],now));
 assert.throws(()=>A.create(base,A.create(base,[],now),now));
 assert.throws(()=>A.create(base,Array(500).fill({id:'other'}),now),/limit/);
 assert.throws(()=>A.exportReport({}));
});

test('multiline descriptions retain useful details without hidden control characters',()=>{
 const description='First step\nSecond step';
 assert.equal(A.create({...base,description},[],now)[0].description,description);
 assert.throws(()=>A.create({...base,description:'Bad\u0000entry'},[],now));
 assert.throws(()=>A.context({...base.target,path:[]}));
});

test('stable feature identifiers are fixed and cannot contain private values',()=>{
 const target={module:'Workshop',page:'Farming',kind:'control',path:[2,1],feature:'berry-schedule'};
 assert.deepEqual(A.context(target),target);
 assert.throws(()=>A.context({...target,feature:'personal-character-name'}));
 assert.throws(()=>A.context({...target,kind:'page',path:[]}));
 assert.throws(()=>A.context({...target,feature:'playthrough-clock'}));
 assert.ok(A.features.every(x=>Object.isFrozen(x)));
});
