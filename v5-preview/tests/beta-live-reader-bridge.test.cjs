'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const Wire=require('../live-contract.js'),catalog=require('../reader-catalog.json'),contract=Wire.create(catalog);
const {createServer}=require('../beta-server.cjs');
const password='test-live-reader-password-not-real',basic='Basic '+Buffer.from('beta:'+password).toString('base64'),hosted=Buffer.from('<!doctype html><title>Local reader integration test fixture</title>');
const sat=()=>({hp:31,atk:30,def:29,spa:28,spd:27,spe:26});
let clock=Date.now();
const result=(extra={})=>({area:{id:'unova:nuvema-town'},areaStatus:'Explicit location-label candidate',species:['Pikachu'],items:['Poké Ball'],people:[],observations:[{kind:'Item / reward'}],levelCandidates:['Pikachu Lv. 15'],capture:null,stats:[],...extra});
const pkt=(sequence=1,r=result(),capturedAt=new Date(clock).toISOString())=>contract.fromResult(r,{sequence,capturedAt},clock);
async function withServer(opts,fn){
 const server=createServer(opts);await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 async function req(endpoint,{authorization=basic,read,body,method='POST',browser=true,more={}}={}){
  const headers={...(authorization?{Authorization:authorization}:{}),...(browser?{Origin:origin,'X-Companion-Reader':'1','Sec-Fetch-Site':'same-origin'}:{}),...(read?{'X-Reader-Token':read}:{}),...(body!==undefined?{'Content-Type':'application/json'}:{}),...more};
  const r=await fetch(origin+endpoint,{method,headers,...(body!==undefined?{body:typeof body==='string'?body:JSON.stringify(body)}:{})});let payload;try{payload=await r.json()}catch{payload=null}return {status:r.status,body:payload,headers:r.headers};
 }
 try{await fn(req,origin)}finally{await new Promise(r=>server.close(r))}
}
const P=Wire.ROOT,enabled=()=>({password,readerLiveEnabled:true,readerDesktopHtml:hosted,now:()=>clock});
async function paired(req){const a=(await req(P+'create')).body,claim=await req(P+'claim',{authorization:null,browser:false,body:{pairCode:a.pairCode}});assert.equal(claim.status,200);return {...a,auth:'Bearer '+claim.body.writeToken}}
test('default beta read-only; explicit opt-in requires private password and provided reader HTML',async()=>{
 for(const opts of [{password},{readerLiveEnabled:true,readerDesktopHtml:hosted},{password,readerLiveEnabled:true}]){
  await withServer(opts,async req=>{
   for(const route of ['reader-live.html','reader-live-viewer.html','v5-live-reader-viewer.js'])assert.equal((await req('/'+route,{method:'GET'})).status,404);
   assert.equal((await req(P+'create')).status,404);assert.equal((await req('/healthz',{method:'GET',authorization:null})).status,200);
   assert.equal((await req('/index.html',{method:'POST'})).status,405);
  });
 }
});
test('same-origin pairing, distinct writer/read token, privacy and session isolation; no other app mutation',async()=>{
 await withServer(enabled(),async req=>{
  assert.equal((await req(P+'create',{authorization:null})).status,401);
  assert.equal((await req(P+'create',{more:{Origin:'https://unrelated.invalid'}})).status,403);
  assert.equal((await req(P+'create',{more:{'Sec-Fetch-Site':'cross-site'}})).status,403);
  assert.equal((await req('/reader-live.html',{method:'GET',authorization:null})).status,401);
  assert.equal((await req('/reader-live-viewer.html',{method:'GET'})).status,200);
  const a=await paired(req),b=await paired(req);
  assert.equal((await req(P+'claim',{authorization:null,browser:false,body:{pairCode:a.pairCode}})).status,403);
  const o=pkt();assert.equal((await req(P+'observe',{authorization:a.auth,browser:false,body:o})).status,202);
  const feed=await req(P+'feed',{read:a.readToken});assert.equal(feed.body.observation.areaLabel,'Unova · Nuvema Town');assert.equal(feed.body.observation.areaNavigation.map,'./unova-local-review.html?region=Unova&area=Nuvema+Town');assert.match(feed.body.observation.areaNavigation.guide,/^\.\/index\.html#readerGuide=unova%3Anuvema-town&captured=/);assert.equal(feed.body.observation.source,'desktop-selected-window-ocr');assert.equal(feed.headers.get('cache-control'),'private, no-store');
  assert.equal((await req(P+'feed',{read:b.readToken})).body.observation,null);
  assert.equal((await req(P+'feed',{read:a.auth.slice(7)})).status,410);
  assert.equal((await req(P+'observe',{authorization:'Bearer '+a.readToken,browser:false,body:o})).status,403);
  assert.equal((await req('/index.html',{authorization:a.auth,method:'GET'})).status,401);
  assert.equal((await req('/index.html',{method:'POST'})).status,405);
  assert.equal((await req(P+'feed?token=bad',{read:a.readToken})).status,400);
  assert.equal((await req(P+'disconnect',{authorization:a.auth,browser:false})).status,200);
  assert.equal((await req(P+'feed',{read:a.readToken})).status,410);
  clock+=1000;assert.equal((await req(P+'observe',{authorization:a.auth,browser:false,body:pkt(2)})).status,403);
 });
});
test('strict schema3 captures only selected-window candidate semantics, no screenshot protocol, raw text or coordinates',()=>{
 const o=pkt();assert.equal(contract.valid(o,clock),true);assert.equal(o.areaEvidence,'explicit-location-label');assert.deepEqual(o.levels,[{species:'Pikachu',level:15}]);
 const invalid=[{schemaVersion:2},{source:'screenshot'},{source:'game-memory'},{sequence:0},{areaId:'invalid'},{areaEvidence:'verified'},{raw:'private text'},{areaNavigation:{map:'https://invalid.example'}},{image:'pixels'},{position:{x:1,y:2}},{species:['unknown']},{people:['arbitrary']},{events:['gtl']},{caughtSpecies:'Pikachu'},{levels:[{species:'Eevee',level:15}]},{stats:{species:'Eevee',level:15,iv:sat(),ev:null}}];
 for(const e of invalid)assert.equal(Boolean(contract.valid({...o,...e},clock)),false,JSON.stringify(e));
 assert.equal(contract.valid({...o,capturedAt:new Date(clock-10001).toISOString()},clock),false);
 assert.equal(contract.valid({...o,capturedAt:new Date(clock+2001).toISOString()},clock),false);
 assert.equal(pkt(1,{blocked:true}),null);
 const empty=pkt(1,result({area:null,species:[],items:[],people:[],observations:[],levelCandidates:[]}));assert.equal(empty.scene,'unknown');assert.equal(empty.areaId,null);
 const details=pkt(1,result({species:['Genesect','Eevee'],levelCandidates:['Genesect Lv. 50','Eevee Lv. 40'],stats:[{species:'Genesect',level:50,kind:'iv',values:{hp:31,attack:30,defense:29,specialAttack:28,specialDefense:27,speed:26},confidence:90,evidence:'explicit-summary-six-stat-values'}]}));
 assert.equal(details.scene,'details');assert.equal(details.stats.species,'Genesect');assert.equal(details.stats.iv.spe,26);assert.deepEqual(details.levels,[{species:'Genesect',level:50},{species:'Eevee',level:40}]);
 assert.equal(contract.valid({...details,stats:{...details.stats,iv:{...details.stats.iv,hp:32}}},clock),false);
});
test('no timeline, old sequences/changed timestamps rejected; fresh unknown clears prior location and TTL does not renew',async()=>{
 await withServer(enabled(),async req=>{
  const a=await paired(req),post=async b=>{clock+=1000;return req(P+'observe',{authorization:a.auth,browser:false,body:b})};
  const first=pkt();assert.equal((await post(first)).status,202);
  const next=pkt(2,result({area:{id:'unova:route-1'}}));assert.equal((await post(next)).status,202);
  assert.equal((await post(first)).status,409);assert.equal((await post({...next,capturedAt:new Date(clock).toISOString()})).status,409);
  const re=await post(next);assert.deepEqual(re.body,{accepted:true,duplicate:true});
  let feed=(await req(P+'feed',{read:a.readToken})).body;assert.equal(feed.observation.sequence,2);assert.equal(feed.events,undefined);
  const empty=pkt(3,result({area:null,species:[],items:[],people:[],observations:[],levelCandidates:[]}));assert.equal((await post(empty)).status,202);
  feed=(await req(P+'feed',{read:a.readToken})).body;assert.equal(feed.observation.scene,'unknown');assert.equal(feed.observation.areaId,null);assert.equal(feed.observation.areaNavigation,null);
  clock+=10002;assert.equal((await req(P+'feed',{read:a.readToken})).body.observation,null);
  assert.equal((await post(empty)).status,400);
  const old=pkt(4,result(),new Date(clock-1000).toISOString());assert.equal((await post(old)).status,202);
  assert.equal((await req(P+'pause',{authorization:a.auth,browser:false})).status,200);
  assert.equal((await post(pkt(5))).status,409);assert.equal((await req(P+'feed',{read:a.readToken})).body.observation,null);
 });
});
test('partial body arriving after disconnect cannot resurrect an observation',async()=>{
 await withServer(enabled(),async(req,origin)=>{
  const a=await paired(req),body=JSON.stringify(pkt());let pending;
  const response=new Promise((resolve,reject)=>{pending=http.request(origin+P+'observe',{method:'POST',headers:{Authorization:a.auth,'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)}},r=>{r.resume();r.on('end',()=>resolve(r.statusCode))});pending.on('error',reject)});
  pending.write(body.slice(0,10));await new Promise(r=>setTimeout(r,30));assert.equal((await req(P+'disconnect',{authorization:a.auth,browser:false})).status,200);pending.end(body.slice(10));assert.equal(await response,403);assert.equal((await req(P+'feed',{read:a.readToken})).status,410);
 });
});

test('same-subject complete IV and EV sets share one fresh packet; malformed or mixed sets rejected atomically',async()=>{
 const iv={species:'Pikachu',level:50,kind:'iv',values:{hp:31,attack:30,defense:29,specialAttack:28,specialDefense:27,speed:26},confidence:95,evidence:'explicit-summary-six-stat-values'};
 const ev={...iv,kind:'ev',values:{hp:6,attack:252,defense:0,specialAttack:0,specialDefense:0,speed:252}};
 const both=pkt(1,result({levelCandidates:['Pikachu Lv. 50'],stats:[iv,ev]}));
 assert.equal(both.scene,'details');assert.deepEqual(both.stats,{species:'Pikachu',level:50,iv:sat(),ev:{hp:6,atk:252,def:0,spa:0,spd:0,spe:252}});
 assert.equal(contract.valid(both,clock),true);
 assert.deepEqual(pkt(1,result({levelCandidates:['Pikachu Lv. 50'],stats:[ev,iv]})).stats,both.stats);
 for(const stats of [[iv,iv],[iv,{...ev,species:'Eevee'}],[iv,{...ev,level:51}],[iv,{...ev,confidence:74}],[iv,{...ev,confidence:Infinity}],[iv,{...ev,values:{...ev.values,hp:7}}],[iv,{...ev,values:{hp:1}}],[iv,ev,iv],[iv,null]]){
  assert.equal(pkt(1,result({levelCandidates:['Pikachu Lv. 50'],stats})).stats,null);
 }
 for(const s of [{...both.stats,iv:null,ev:null},{...both.stats,ev:{...both.stats.ev,hp:7}},{...both.stats,iv:{...both.stats.iv,spe:32}},{...both.stats,ev:{hp:1}},{...both.stats,other:'raw text'}]){
  assert.equal(contract.valid({...both,stats:s},clock),false);
 }
 assert.equal(pkt(1,result({levelCandidates:['Pikachu Lv. 50','Pikachu Lv. 51'],stats:[iv,ev]})).stats,null);
 await withServer(enabled(),async req=>{
  const a=await paired(req);
  assert.equal((await req(P+'observe',{authorization:a.auth,browser:false,body:both})).status,202);
  const feed=await req(P+'feed',{read:a.readToken});assert.deepEqual(feed.body.observation.stats,both.stats);
  clock+=1000;
  const single=pkt(2,result({levelCandidates:['Pikachu Lv. 50'],stats:[iv]}));
  assert.equal((await req(P+'observe',{authorization:a.auth,browser:false,body:single})).status,202);
  assert.equal((await req(P+'feed',{read:a.readToken})).body.observation.stats.ev,null,'no previous-frame EV retained');
  clock+=1000;
  const invalid=pkt(3,result({levelCandidates:['Pikachu Lv. 50'],stats:[iv,ev]}));
  invalid.stats.ev.hp=7;
  assert.equal((await req(P+'observe',{authorization:a.auth,browser:false,body:invalid})).status,400);
 });
});
