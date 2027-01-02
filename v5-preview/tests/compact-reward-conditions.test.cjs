'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('fs'),path=require('path'),A=require('../v5-route-tools.js'),C=require('../v5-area-browser.js');
const read=p=>fs.readFileSync(path.join(__dirname,'../'+p),'utf8'),rs=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,'')),html=read('index.html');
const regions=new Function(html.slice(html.indexOf('const regionData='),html.indexOf('const walkthrough'))+';return regionData;')();
const ids=(area,id)=>{const r=rs.find(x=>x.id===area);return [r,r.items.find(x=>x.id===id)]};
const get=(area,id,progress={},checks={})=>C.compactRewardConditions(rs,...ids(area,id),A,regions,progress,checks);
const target=(area,id,kind,key)=>C.compactRewardTarget(rs,...ids(area,id),A,regions,{},{},kind,key);
test('compact conditions retain all 122 exact source groups across 112 cards and all 51 trainer links',()=>{
 const before=JSON.stringify(rs),n={requests:0,disputed:0,gym:0,dex:0,conditions:0,battles:0,trainers:0,species:0,items:0};
 for(const r of rs)for(const i of r.items){
  const q=C.compactRewardConditions(rs,r,i,A,regions);
  a.deepEqual(q.requests,A.pokemonRewardRequests(rs,r.id,i.id));a.deepEqual(q.milestones,A.collectibleMilestoneRequirements(rs,r.id,i.id,regions));
  a.deepEqual(q.condition,A.sourceRewardCondition(r,i.id));a.deepEqual(q.battles,A.battleRewardPrerequisites(r,i.id));
  n.requests+=q.requests.length;n.disputed+=q.requests.filter(x=>x.rewardIdentityUnverified).length;n.gym+=q.milestones.filter(x=>x.kind==='gym').length;n.dex+=q.milestones.filter(x=>x.kind==='dex').length;n.conditions+=!!q.condition;n.battles+=q.battles.length;
  if(q.requests.length+q.milestones.length+q.battles.length+!!q.condition)n.items++;
  for(const x of q.battles)for(const t of x.trainers){n.trainers++;a.equal(target(r.id,i.id,'reward-trainer',t.key),true);}
  for(const x of q.requests)for(const s of x.species){n.species++;a.equal(target(r.id,i.id,'reward-species',s),true);}
 }
 a.deepEqual(n,{requests:31,disputed:1,gym:26,dex:10,conditions:23,battles:32,trainers:51,species:7,items:112});a.equal(JSON.stringify(rs),before);
});
test('independent disputed request stays source-only, changed metadata fails closed',()=>{
 const [r,i]=ids('unova:route-6','leaf-reward'),q=get(r.id,i.id);
 a.equal(q.requests[0].rewardIdentityUnverified,true);a.deepEqual(q.milestones,[]);a.deepEqual(q.battles,[]);a.equal(q.condition,null);
 const changed={...r,items:r.items.map(x=>x===i?{...i,location:'wrong'}:x)},raw=rs.map(x=>x===r?changed:x);
 a.deepEqual(C.compactRewardConditions(raw,changed,i,A,regions),{requests:[],milestones:[],condition:null,battles:[]});
 a.equal(target(r.id,i.id,'reward-species','Sawsbuck'),false);
});
test('gym and dex progress remains separate from checklist and source eligibility; consecutive group not auto-certified',()=>{
 const progress={'Hoenn:gym4':true},q=get('hoenn:petalburg-city','wally-surf',progress);
 a.equal(q.milestones[0].marked,1);a.match(q.milestones[0].milestones[0].label,/Norman/);
 a.equal(get('unova:nuvema-town','hidden-power').milestones[0].metric,'seen');
 a.equal(get('kanto:route-2','aide-flash').milestones[0].metric,'owned');
 const w=get('hoenn:route-111','macho-brace'),checks=Object.fromEntries(w.battles[0].trainers.map(t=>[t.key,true]));
 a.equal(w.condition.consecutive,true);a.equal(get('hoenn:route-111','macho-brace',{},checks).battles[0].marked,4);
 a.equal(checks[JSON.stringify(['hoenn:route-111','items','macho-brace'])],undefined);
 a.equal(target('hoenn:route-111','macho-brace','reward-trainer',get('unova:driftveil-city','fly').battles[0].trainers[0].key),false);
 a.deepEqual(progress,{'Hoenn:gym4':true});
});

test('46 compact trainer cards return to all 51 exact source-linked rewards, not rematch payouts',()=>{
 let cards=0,links=0;
 for(const r of rs)for(const t of r.trainers){
  const q=C.compactTrainerRewards(rs,r,t,A);if(q.length)cards++;links+=q.length;
  a.deepEqual(q.map(({exact,...x})=>x),A.trainerRewardReferences(r,t.id));
  a.ok(q.every(x=>x.exact&&x.trainers.some(y=>y.id===t.id)));
 }
 a.equal(cards,46);a.equal(links,51);
 const [r,i]=ids('hoenn:route-111','macho-brace'),t=r.trainers.find(x=>A.trainerRewardReferences(r,x.id).length);
 const changed={...r,trainers:[...r.trainers,t]};
 a.deepEqual(C.compactTrainerRewards(rs.map(x=>x===r?changed:x),changed,t,A),[]);
});

test('a multi-reward trainer card resolves canonical prerequisite rows just once',()=>{
 const [r]=ids('kanto:mt-moon','dome'),t=r.trainers.find(x=>x.id==='npc:kanto:mt-moon:super-nerd-miguel');a.ok(t);
 let calls=0;const wrapped={...A,trainerRewardReferences(...args){calls++;return A.trainerRewardReferences(...args);}};
 const cards=C.compactTrainerRewardMaps(rs,r,t,wrapped,'https:');
 a.equal(calls,1);a.equal(cards.length,2);a.ok(cards.every(c=>c.mapHref));
 for(const q of cards)a.equal(C.trainerRewardMapHref(rs,r,t,q,A,'https:'),q.mapHref);
});

test('batch canonical resolution is exact, operation-local, and scans each multi-link area once',()=>{
 const F=require('../v5-canonical-area-records.js'),r=rs.find(x=>x.id==='hoenn:littleroot-town');
 let areaReads=0;const copy={...r,get items(){areaReads++;return r.items;}},routes=rs.map(x=>x===r?copy:x);
 const keys=['mom-amulet','mom-shoes','home-ticket'].map(id=>JSON.stringify([r.id,'items',id]));
 const hit=F.resolveAreaRecords(routes,[...keys,keys[0]+' ',null]);
 a.equal(hit.slice(0,3).every(x=>x?.area===copy),true);a.deepEqual(hit.slice(3),[null,null]);a.equal(areaReads,1);
 const duplicate={...r,items:[...r.items,r.items.find(i=>i.id==='mom-amulet')]};
 a.deepEqual(F.resolveAreaRecords(rs.map(x=>x===r?duplicate:x),keys).map(x=>x?.record.id??null),[null,'mom-shoes','home-ticket']);
 a.deepEqual(F.resolveAreaRecords([...rs,r],keys),[null,null,null]);
 a.deepEqual(F.resolveAreaRecords(routes,keys).map(x=>x.record.id),['mom-amulet','mom-shoes','home-ticket']);
});
test('NPC card reward render uses one exact canonical area pass for multiple linked items',()=>{
 const r=rs.find(x=>x.id==='hoenn:littleroot-town'),n=A.npcInteractionCards(r).find(x=>x.name==='Mother');
 let calls=0;const F=require('../v5-canonical-area-records.js'),original=F.resolveAreaRecords;
 F.resolveAreaRecords=(...args)=>{calls++;return original(...args);};
 try{
  const rows=C.compactNpcRewardMaps(rs,r,n,'https:');a.equal(calls,1);a.equal(rows.length,2);
  a.ok(rows.every(x=>x.hit?.record.name===x.item.name&&x.mapHref));
  for(const x of rows)a.equal(C.npcLinkedRewardMapHref(rs,r,n,x.item,'https:'),x.mapHref);
  const duplicate=C.compactNpcRewardMaps(rs,r,{...n,linked:[...n.linked,n.linked[0]]},'https:');
  a.equal(duplicate[0].mapHref,null);a.equal(duplicate[2].mapHref,null);
  a.ok(duplicate[1].mapHref);
 }finally{F.resolveAreaRecords=original;}
});

test('trainer and reward links use one canonical area scan, reject duplicate entries and refresh on later renders',()=>{
 const [r]=ids('kanto:mt-moon','dome'),t=r.trainers.find(x=>x.id==='npc:kanto:mt-moon:super-nerd-miguel');
 let scans=0,calls=0;const routes=new Proxy(rs,{get(target,key,receiver){
  if(key==='filter')return (...args)=>{scans++;return Array.prototype.filter.apply(target,args);};
  return Reflect.get(target,key,receiver);
 }});
 const wrapped={...A,trainerRewardReferences(...args){calls++;return A.trainerRewardReferences(...args);}};
 const rows=C.compactTrainerRewardMaps(routes,r,t,wrapped,'https:');
 a.equal(scans,1);a.equal(calls,1);a.equal(rows.length,2);a.ok(rows.every(q=>q.exact&&q.mapHref));
 const raw=rs.map(x=>x===r?{...r,items:[...r.items,r.items.find(i=>i.id==='dome')]}:x);
 const rejected=C.compactTrainerRewardMaps(raw,r,t,A,'https:');
 a.equal(rejected.find(q=>JSON.parse(q.key)[2]==='dome').exact,false);a.ok(rejected.every(q=>!q.mapHref),'a different directory area cannot issue a map action');
 a.equal(C.compactTrainerRewardMaps(routes,r,t,wrapped,'https:').filter(q=>q.mapHref).length,2);
 const before=calls;const invalid=rs.map(x=>x===r?{...r,trainers:[...r.trainers,t]}:x);
 a.deepEqual(C.compactTrainerRewardMaps(invalid,r,t,wrapped,'https:'),[]);a.equal(calls,before,'source prerequisites do not run for ambiguous trainer identity');
});
