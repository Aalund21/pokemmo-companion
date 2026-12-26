const rewardFixture=require('./helpers/route-reward-fixture.cjs');
const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-route-tools.js'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../'+p),'utf8'),rs=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
const route=id=>rs.find(r=>r.id===id),key=(r,k,id)=>JSON.stringify([r.id,k,id]);
test('32 source-listed rewards and 51 trainer associations across 26 areas round-trip',()=>{
 let n=0,t=0;const areas=new Set(),before=JSON.stringify(rs);
 for(const r of rs)for(const i of r.items)for(const q of R.battleRewardPrerequisites(r,i.id)){n++;areas.add(r.id);a.ok(q.source.startsWith('https://'));a.equal(q.marked,0);for(const b of q.trainers){t++;a.ok(R.trainerRewardReferences(r,b.id).some(x=>x.key===q.key));}}
 a.equal(n,32);a.equal(t,51);a.equal(areas.size,26);a.equal(JSON.stringify(rs),before);
});
test('consecutive Winstrate fights remain separate checklist leads, never eligibility',()=>{
 const r=route('hoenn:route-111'),q=R.battleRewardPrerequisites(r,'macho-brace')[0],checks=Object.fromEntries(q.trainers.map(t=>[t.key,true])),before=JSON.stringify(checks);
 a.equal(q.trainers.length,4);const next=R.battleRewardPrerequisites(r,'macho-brace',checks)[0];a.equal(next.marked,4);a.ok(next.note.includes('do not prove'));a.equal(JSON.stringify(checks),before);
});
test('both Floaroma grunts must remain identifiable; stale or ambiguous records suppress whole group',()=>{
 const r=route('sinnoh:floaroma-meadow'),q=R.battleRewardPrerequisites(r,'works-key')[0],t=r.trainers[0];a.equal(q.trainers.length,2);a.equal(R.battleRewardPrerequisites(r,'works-key',{[q.trainers[0].key]:true})[0].marked,1);
 for(const trainers of [[...r.trainers,t],r.trainers.slice(1),r.trainers.map(x=>x===t?{...t,stageUnresolved:true}:x)])a.deepEqual(R.battleRewardPrerequisites({...r,trainers},'works-key'),[]);
 a.deepEqual(R.battleRewardPrerequisites({...r,source:{url:'https://example.test'}},'works-key'),[]);
 a.deepEqual(R.battleRewardPrerequisites({...r,items:r.items.map(i=>i.id==='works-key'?{...i,location:'changed'}:i)},'works-key'),[]);
});
test('Bianca Fly and Elder Li Flash open exact trainer and reward cards; stale clicks do nothing',()=>{
 let current='unova:driftveil-city',listener;const calls=[];
 const h=rewardFixture({A:R,checks:()=>({}),esc:String,L:(u,t)=>t,document:{addEventListener(_,fn){listener=fn}},sub:'Route library',rs:rs,prefs:()=>({id:current}),window:{v5OpenAreaCheckpoint:k=>calls.push(k)}});
 const r=route(current),q=R.battleRewardPrerequisites(r,'fly')[0],b=q.trainers[0];
 a.ok(h.battleRewardPanel(r,{id:'fly'}).includes('Rival Bianca'));a.ok(h.trainerRewardPanel(r,b).includes('HM - Fly'));
 const click=v=>listener({target:{closest:s=>s==='[data-battle-reward-link]'?{dataset:{battleRewardLink:JSON.stringify(v)}}:null}});
 click([r.id,'items','fly',b.key]);click([r.id,'trainers',b.id,q.key]);click([r.id,'items','fly','bad']);current='johto:sprout-tower';click([r.id,'items','fly',b.key]);
 const flash=R.battleRewardPrerequisites(route(current),'flash')[0];click([current,'items','flash',flash.trainers[0].key]);a.deepEqual(calls,[b.key,q.key,flash.trainers[0].key]);
});

test('Cerulean Dig remains an independently collected reward after the Rocket battle',()=>{
 const r=route('kanto:cerulean-city'),q=R.battleRewardPrerequisites(r,'dig')[0],b=q.trainers[0];
 a.equal(b.id,'npc:kanto:cerulean-city:team-rocket-grunt');a.equal(q.trainers.length,1);
 a.ok(R.trainerRewardReferences(r,b.id).some(x=>x.key===q.key));
 const checks={[b.key]:true};a.equal(R.battleRewardPrerequisites(r,'dig',checks)[0].marked,1);
 a.equal(checks[q.key],undefined);
 a.deepEqual(R.battleRewardPrerequisites({...r,trainers:r.trainers.filter(x=>x.id!==b.id)},'dig'),[]);
});
