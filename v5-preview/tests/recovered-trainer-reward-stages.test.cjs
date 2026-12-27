const rewardFixture=require('./helpers/route-reward-fixture.cjs');
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),A=require('../v5-route-tools.js');
const root=path.join(__dirname,'..'),rows=JSON.parse(fs.readFileSync(path.join(root,'v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
const specs=[["kanto:mt-moon","npc:kanto:mt-moon:super-nerd-miguel","dome"],["kanto:mt-moon","npc:kanto:mt-moon:super-nerd-miguel","helix"],["johto:route-34","npc:johto:route-34:ace-trainer-kate","power"],["unova:castelia-city","npc:unova:castelia-city:janitor-geoff","exp"],["hoenn:route-119","npc:hoenn:route-119:rival-brendan-may","fly"],["unova:icirrus-city","npc:unova:icirrus-city:leader-brycen","gym-frost-breath"]],rematches=[["johto:route-30","npc:johto:route-30:joey","joey-hp-up"],["johto:route-45","npc:johto:route-45:hiker-parry","iron-parry"],["johto:route-45","npc:johto:route-45:black-belt-kenji","pp-up-kenji"],["johto:route-46","npc:johto:route-46:picnicker-erin","calcium"]];
test('six recovered story rewards round-trip without completing item flags',()=>{
 for(const [area,tid,id] of specs){const r=rows.find(x=>x.id===area),i=r.items.find(x=>x.id===id),checks={[JSON.stringify([area,'trainers',tid])]:true},key=JSON.stringify([area,'items',id]);const q=A.trainerRewardReferences(r,tid,checks).find(x=>x.key===key);a.ok(q);a.equal(q.marked,1);a.equal(A.completion(r,'items',i,checks).done,false);a.match(q.note,/Story reward/);if(id==='gym-frost-breath')a.match(q.note,/U-video-5/);if(id==='dome'||id==='helix')a.match(q.note,/only one fossil/);}
});
test('four reported rematch rewards are navigation-only and do not masquerade as story prerequisites',()=>{
 for(const [area,tid,id] of rematches){const r=rows.find(x=>x.id===area),q=A.trainerRematchRewardLeads(r,tid)[0];a.equal(q.stage,'rematch-unverified');a.equal(q.key,JSON.stringify([area,'items',id]));a.equal(A.battleRewardPrerequisites(r,id).length,0);a.equal(A.trainerRematchRewardLeads({...r,trainers:r.trainers.map(t=>t.id===tid?{...t,rematchListed:false}:t)},tid).length,0);a.equal(A.trainerRematchRewardLeads({...r,items:r.items.map(i=>i.id===id?{...i,location:'changed'}:i)},tid).length,0);}
});
test('rematch references navigate only exact current area and endpoints',()=>{
 let handler,calls=[],area=rematches[0][0];const panel=rewardFixture({A:A,checks:()=>({}),esc:String,L:(u,t)=>t,document:{addEventListener(_,f){handler=f}},sub:'Route library',rs:rows,prefs:()=>({id:area}),window:{v5OpenAreaCheckpoint:k=>calls.push(k)}}).trainerRewardPanel;const [rid,tid,id]=rematches[0],r=rows.find(x=>x.id===rid),key=JSON.stringify([rid,'items',id]);a.match(panel(r,{id:tid}),/Unverified rematch reward leads/);const click=v=>handler({target:{closest:s=>s==='[data-battle-reward-link]'?{dataset:{battleRewardLink:JSON.stringify(v)}}:null}});click([rid,'rematch-lead',tid,key]);click([rid,'trainers',tid,key]);area='wrong';click([rid,'rematch-lead',tid,key]);a.deepEqual(calls,[key]);
});

test('disputed Route 44 Carbos cannot inherit an unverified trainer identity',()=>{
 const r=rows.find(x=>x.id==='johto:route-44');
 for(const t of r.trainers) a.equal(A.trainerRematchRewardLeads(r,t.id).length,0);
});
