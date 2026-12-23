'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createReferenceLoader}=require('../v5-map-npc-card.js');
const empty=()=>({trainers:[],npcs:[],gifts:[],shops:[],trades:[],randomRewards:[]});
const scoped=(name,data=empty())=>({...data,region:'Unova',area:name,requestedArea:name});
const ok=data=>({ok:true,status:200,data});
const read=async r=>r.data;
test('NPC reference loader caches valid and missing areas, and bounds entries by recency',async()=>{
 const calls=[];
 const load=createReferenceLoader(async name=>{calls.push(name);return name==='missing'?{status:404,ok:false}:ok(scoped(name))},read,2);
 await load('A');assert.equal(await load('missing'),null);
 await load('A');await load('B');await load('A');
 assert.equal(await load('missing'),null);
 assert.equal(await load('missing'),null);
 assert.deepEqual(calls,['A','missing','B','missing']);
});
test('NPC reference loader retries transient and malformed responses instead of caching them',async()=>{
 let calls=0;
 const load=createReferenceLoader(async()=>[++calls===1?{status:503,ok:false}:calls===2?ok({trainers:[]}):ok(scoped('A'))][0],read);
 await assert.rejects(load('A'),/unavailable/);
 await assert.rejects(load('A'),/Invalid/);
 assert.deepEqual(await load('A'),scoped('A'));
 await load('A');assert.equal(calls,3);
});
test('NPC reference loader does not cache a canceled request even if transport resolves',async()=>{
 let release,calls=0;
 const load=createReferenceLoader(async()=>{calls++;return calls===1?new Promise(resolve=>release=resolve):ok(scoped('A'))},read);
 const ctrl=new AbortController(),old=load('A',ctrl.signal);ctrl.abort();release(ok(scoped('A')));
 await assert.rejects(old,{name:'AbortError'});
 await load('A');assert.equal(calls,2);
});
test('NPC reference loader rejects cancellation during JSON parsing without poisoning cache',async()=>{
 let release,calls=0;
 const load=createReferenceLoader(async()=>{calls++;return ok(scoped('A'))},async r=>calls===1?new Promise(resolve=>release=resolve):r.data);
 const ctrl=new AbortController(),old=load('A',ctrl.signal);await Promise.resolve();ctrl.abort();release(scoped('A'));
 await assert.rejects(old,{name:'AbortError'});
 await load('A');assert.equal(calls,2);
});
test('NPC reference loader keeps area identities separate and honors already aborted cache hits',async()=>{
 const load=createReferenceLoader(async name=>ok(scoped(name)),read);
 assert.equal((await load('Route 1')).area,'Route 1');
 assert.equal((await load('Route 10')).area,'Route 10');
 const ctrl=new AbortController();ctrl.abort();
 await assert.rejects(load('Route 1',ctrl.signal),{name:'AbortError'});
});

test('NPC loader rejects incorrect region and map identity without caching; exact echoed aliases remain valid',async()=>{
 const responses=[{...empty(),region:'Kanto',area:'Route 1',requestedArea:'Shopping Mall'},{...empty(),region:'Unova',area:'Route 1',requestedArea:'Route 1'},{...empty(),area:'Route 10'},{...empty(),region:'Unova',area:'Shopping Mall Nine',requestedArea:'Shopping Mall'}];
 let calls=0;const load=createReferenceLoader(async()=>ok(responses[calls++]),read);
 for(let i=0;i<3;i++)await assert.rejects(load('Shopping Mall'),/Mismatched/);
 assert.equal((await load('Shopping Mall')).area,'Shopping Mall Nine');
 assert.equal((await load('Shopping Mall')).requestedArea,'Shopping Mall');assert.equal(calls,4);
});

test('NPC loader rejects missing response scope and retries before caching a valid response',async()=>{
 const responses=[empty(),{...empty(),area:'A',region:'Unova'},{...empty(),area:'A',requestedArea:'A'},{...scoped('A'),area:''},scoped('A')];
 let calls=0;const load=createReferenceLoader(async()=>ok(responses[calls++]),read);
 for(let i=0;i<4;i++)await assert.rejects(load('A'),/Mismatched/);
 assert.deepEqual(await load('A'),scoped('A'));await load('A');assert.equal(calls,5);
});

test('regional cards require an exact area in the intended region and only suggest unique full names',async()=>{
 const {regionalCandidate}=require('../v5-map-npc-card.js');
 const route={...scoped('Route 3'),region:'Kanto',trainers:[{id:1,name:'Lass Janice'}]};
 const replies=[{...route,region:'Unova'},{...route,area:'Route 30'},route];
 const load=createReferenceLoader(async()=>ok(replies.shift()),read,2,'Kanto');
 await assert.rejects(load('Route 3'),/Mismatched/);await assert.rejects(load('Route 3'),/Mismatched/);
 const ref=await load('Route 3');assert.equal(regionalCandidate('LASS  JANICE',ref).id,1);
 for(const name of ['Lass','Janice','Lass Jane',null])assert.equal(regionalCandidate(name,ref),null);
 ref.trainers.push({name:'Lass Janice',id:2});assert.equal(regionalCandidate('Lass Janice',ref),null);
 assert.throws(()=>createReferenceLoader(async()=>{},read,2,'Unknown'),/Invalid NPC region/);
});

test('native class formatting and diacritics normalize without fuzzy or partial matching',()=>{
 const {regionalCandidate}=require('../v5-map-npc-card.js');
 const ref={trainers:[{id:1,name:'Bug Catcher Rick'},{id:2,name:'Pokéfan Miguel'}]};
 assert.equal(regionalCandidate('BUG_CATCHER RICK',ref).id,1);
 assert.equal(regionalCandidate('POKEFAN MIGUEL',ref).id,2);
 for(const s of ['RICK','BUG_CATCHER','BUG_CATCHER RICKY','YOUNGSTER RICK'])assert.equal(regionalCandidate(s,ref),null);
 ref.trainers.push({id:3,name:'POKEFAN MIGUEL'});assert.equal(regionalCandidate('Pokéfan Miguel',ref),null);
});
test('regional alias response requires explicit surveyed pair, flag and original request identity',async()=>{
 const responses=[
 {...empty(),region:'Johto',area:'Glitter Lighthouse',requestedArea:'Lighthouse'},
 {...empty(),region:'Johto',area:'Goldenrod Radio Tower',requestedArea:'Lighthouse',mapReferenceAlias:true},
 {...empty(),region:'Kanto',area:'Glitter Lighthouse',requestedArea:'Lighthouse',mapReferenceAlias:true},
 {...empty(),region:'Johto',area:'Glitter Lighthouse',requestedArea:'Lighthouse',mapReferenceAlias:true}];
 const load=createReferenceLoader(async()=>ok(responses.shift()),read,2,'Johto');
 for(let i=0;i<3;i++)await assert.rejects(load('Lighthouse'),/Mismatched/);
 assert.equal((await load('Lighthouse')).area,'Glitter Lighthouse');
});
test('regional gender notation and pair conjunctions retain unique exact full trainer identities',()=>{
 const {regionalCandidate}=require('../v5-map-npc-card.js');
 const ref={trainers:[{id:'swim',name:'Swimmer Elaine'},{id:'tuber',name:'Tuber Chandler'},{id:'pair',name:'Twins Gina and Mia'},{id:'cool',name:'Cool Trainer Mary'}]};
 for(const [name,id] of [['SWIMMER_F ELAINE','swim'],['Swimmer♀ Elaine','swim'],['TUBER_M CHANDLER','tuber'],['TWINS GINA & MIA','pair'],['COOLTRAINER MARY','cool']])assert.equal(regionalCandidate(name,ref)?.id,id);
 assert.equal(regionalCandidate('Swimmer Rodney',ref),null);
 assert.equal(regionalCandidate('LASS ELAINE',ref),null);
 assert.equal(regionalCandidate('TWINS MIA & GINA',ref),null);
 assert.equal(regionalCandidate('Swimmer Elaine',{trainers:[...ref.trainers,{id:'other',name:'Swimmer♀ Elaine'}]}),null);
});

test('regional native abbreviations preserve exact complete trainer names and refuse collisions',()=>{
 const {regionalCandidate}=require('../v5-map-npc-card.js');
 const ref={trainers:[{id:1,name:'Pokémon Ranger Jackson'},{id:2,name:'Pokémon Breeder Kahlil'},{id:3,name:'PokéManiac Donald'},{id:4,name:'Sr. and Jr. Kate & Joy'},{id:5,name:'Cooltrainer Jazmyn'},{id:6,name:'Breeder Lydia'}]};
 for(const [name,id] of [['PKMN RANGER JACKSON',1],['₧₦ BREEDER KAHLIL',2],['Poké Maniac Donald',3],['SR AND JR KATE & JOY',4],['COOLTRAINER 2 JAZMYN',5],['PKMN BREEDER LYDIA',6]])assert.equal(regionalCandidate(name,ref)?.id,id);
 for(const name of ['PKMN RANGER JACK','PKMN BREEDER JACKSON','COOLTRAINER 3 JAZMYN','SWIMMER JAZMYN','Maniac Donald','SR AND JR KATE'])assert.equal(regionalCandidate(name,ref),null);
 ref.trainers.push({id:7,name:'PKMN Ranger Jackson'});assert.equal(regionalCandidate('PKMN RANGER JACKSON',ref),null);
});
