'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {codes,createClient,readJson}=require('../v5-incremental-map-viewer.js');
const release='a'.repeat(64),regions=Object.values(codes),dir={names:{'1':'Town'},groups:{}},p={region:'BPRE',sectionId:'1',section:{cells:[]},images:{}};
const json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'content-type':'application/json'}});
test('validated release, all region directories and section identity',async()=>{
 const calls=[],responses=[json({schema:1,release,regions}),...regions.map(region=>json({schema:1,release,region,payload:dir})),json({schema:1,release,region:'BPRE',sectionId:'1',payload:p})],c=createClient(async (url,opts)=>{calls.push({url,opts});return responses.shift()});
 assert.equal(await c.release(),release);for(const region of regions)assert.deepEqual(await c.directory(region,release),dir);
 assert.deepEqual(await c.section('BPRE','1',release),p);
 assert.ok(calls.every(x=>x.opts.credentials==='same-origin'&&x.opts.redirect==='error'&&x.url.startsWith('/api/incremental-map/v1/')));
});
test('mismatched release, region, section and invalid path rejected',async()=>{
 const queue=[json({schema:1,release:'b'.repeat(64),region:'BPRE',payload:dir}),json({schema:1,release,region:'IPKE',payload:dir}),json({schema:1,release,region:'BPRE',sectionId:'1',payload:{...p,sectionId:'2'}})],c=createClient(async()=>queue.shift());
 await assert.rejects(c.directory('BPRE',release),/mismatch/);await assert.rejects(c.directory('BPRE',release),/mismatch/);await assert.rejects(c.section('BPRE','1',release),/mismatch/);await assert.rejects(c.section('BPRE','../secret',release),/Invalid/);await assert.rejects(c.directory('BPRE','bad'),/Invalid/);
});
test('unprovisioned, stale and over-limit responses are not rendered',async()=>{
 const queue=[json({},503),json({},409),new Response('proxy error',{headers:{'content-type':'text/html'}})],c=createClient(async()=>queue.shift());
 await assert.rejects(c.release(),e=>e.status===503);await assert.rejects(c.section('BPRE','1',release),e=>e.status===409);await assert.rejects(c.release(),/Unexpected/);await assert.rejects(readJson(json({data:'123456'}),4),/too large/);
});

test('overview tiles require exact component, region, version and requested image set',async()=>{
 const id='b'.repeat(64),other='c'.repeat(64),image='data:image/webp;base64,AAAA',valid={schema:1,release,region:'BPRE',component:0,payload:{component:0,images:{[id]:image}}};
 let calls=0;const queue=[json(valid),json({...valid,release:other}),json({...valid,region:'IPKE'}),json({...valid,component:1}),json({...valid,payload:{component:1,images:{[id]:image}}}),json({...valid,payload:{component:0,images:{[other]:image}}}),json({...valid,payload:{component:0,images:{[id]:image,[other]:image}}}),json({...valid,payload:{component:0,images:{[id]:'https://example.test/image'}}})],c=createClient(async()=>{calls++;return queue.shift()});
 assert.deepEqual(await c.tiles('BPRE',0,[id],release),{[id]:image});
 for(let i=0;i<7;i++)await assert.rejects(c.tiles('BPRE',0,[id],release),/identity mismatch/);
 await assert.rejects(c.tiles('BPRE',0,[id,id],release),/Invalid/);await assert.rejects(c.tiles('BPRE',0,['../bad'],release),/Invalid/);await assert.rejects(c.tiles('BPRE',-1,[id],release),/Invalid/);assert.equal(calls,8);
});

test('release watcher deduplicates overlapping checks and abandons a disposed view',async()=>{
 const {watchRelease}=require('../v5-incremental-map-viewer.js'),next='b'.repeat(64);let calls=0,resolve,signal,changes=0;
 const c={release(s){calls++;signal=s;return new Promise(r=>{resolve=r})},async directory(){throw Error('Must not fetch a directory after disposal')}};
 const watcher=watchRelease({client:c,region:'BPRE',release,pollMs:0,onChange(){changes++}});
 const first=watcher.refresh(),second=watcher.refresh();assert.equal(first,second);assert.equal(calls,1);
 watcher.dispose();assert.equal(signal.aborted,true);resolve(next);assert.equal(await first,false);
 assert.equal(await watcher.refresh(),false);assert.equal(changes,0);
});

const {placeRows,searchPlaces,resolvePlace,cameraBox,visibleTiles,tileCache,streamTiles,anchorsFor}=require('../v5-incremental-map-viewer.js');
test('a region opens with one authenticated request and the search result is bound to its release',async()=>{
 const index=Object.fromEntries(regions.map(r=>[r,dir.names]));
 const answers=[json({schema:1,region:'BPRE',release,payload:dir}),json({schema:1,release,places:index}),json({schema:1,region:'CPUE',release,payload:dir}),json({schema:1,release,places:{BPRE:dir.names}})];
 const paths=[],c=createClient(async (url,options)=>{assert.equal(options.credentials,'same-origin');paths.push(url);return answers.shift()});
 assert.deepEqual(await c.start('BPRE'),{release,directory:dir});assert.equal(paths.length,1);
 assert.match(paths[0],/\/current\/BPRE$/);
 const rows=await c.places();assert.equal(rows.length,4);
 const row=rows.find(x=>x.region==='Kanto');
 assert.equal(resolvePlace(dir.names,row,release),'1');
 assert.equal(resolvePlace(dir.names,row,'b'.repeat(64)),null);
 assert.equal(resolvePlace({'1':'New Town'},row,release),null);
 await assert.rejects(c.start('BPRE'),/Invalid current/);
 await assert.rejects(c.places(),/Invalid place/);
 await assert.rejects(c.start('../'),/Invalid region/);assert.equal(paths.length,4);
});
test('cross-region search uses release-bound group metadata for corrected underwater destinations',async()=>{
 const names={'0_50':'Underwater 124','0_51':'Underwater 125','0_52':'Underwater 126','0_53':'Underwater 127','0_54':'Underwater','0_55':'Underwater','0_56':'Underwater','24_101':'Underwater · Underwater'};
 const groups={'Underwater 124':['0_50'],'Underwater 125':['0_51'],'Underwater 126':['0_52'],'Underwater 127':['0_53'],Underwater:['0_54','0_55','0_56','24_101']};
 const places=Object.fromEntries(regions.map(r=>[r,r==='BPEE'?names:dir.names]));
 const placeGroups=Object.fromEntries(regions.map(r=>[r,r==='BPEE'?groups:{}]));
 const response={schema:1,release,places,groups:placeGroups};
 const c=createClient(async()=>json(response)),rows=await c.places();
 for(const [route,id] of [[124,'0_50'],[126,'0_51'],[127,'0_52'],[128,'0_53'],[129,'0_54'],[105,'0_55'],[125,'0_56']]){
  const matches=searchPlaces(rows,'underwater '+route+' Hoenn');
  assert.deepEqual(matches.map(x=>x.id),[id]);
  assert.equal(matches[0].display,'Route '+route+' · Underwater');
  assert.equal(resolvePlace(names,matches[0],release,'Hoenn',groups),id);
  assert.equal(resolvePlace(names,matches[0],release,'Hoenn',{}),null);
  assert.equal(resolvePlace(names,matches[0],'b'.repeat(64),'Hoenn',groups),null);
 }
 for(const malformed of [null,{BPEE:groups},{...placeGroups,BPEE:[]}])
  await assert.rejects(createClient(async()=>json({...response,groups:malformed})).places(),/Invalid place groups/);
 const old=await createClient(async()=>json({schema:1,release,places})).places();
 assert.equal(searchPlaces(old,'underwater 126 Hoenn').length,0);
 assert.equal(searchPlaces(old,'underwater 129 Hoenn').length,0);
 const conflicting={...groups,Other:['0_51']};
 const conflict=await createClient(async()=>json({...response,groups:{...placeGroups,BPEE:conflicting}})).places();
 assert.equal(searchPlaces(conflict,'underwater 126 Hoenn').length,0);
 assert.equal(searchPlaces(conflict,'underwater 127 Hoenn')[0].id,'0_52');
});
test('global map search opens the seven original Hoenn underwater identities from the approved directory',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const data=JSON.parse(require('node:fs').readFileSync(process.env.HOENN_OPENING_METADATA,'utf8')).regions.BPEE;
 const places=Object.fromEntries(regions.map(r=>[r,r==='BPEE'?data.names:dir.names]));
 const groups=Object.fromEntries(regions.map(r=>[r,r==='BPEE'?data.groups:{}]));
 const rows=await createClient(async()=>json({schema:1,release,places,groups})).places();
 for(const [id,route] of [['0_50',124],['0_51',126],['0_52',127],['0_53',128],['0_54',129],['0_55',105],['0_56',125]]){
  const hits=searchPlaces(rows,'underwater '+route+' Hoenn');
  assert.deepEqual(hits.map(r=>r.id),route===128?[id,'24_26']:[id]);assert.equal(resolvePlace(data.names,hits[0],release,'Hoenn',data.groups),id);
 }
});
test('all four approved regional directories preserve their exact named search aliases in the global index',{skip:!['KANTO_SOURCE_METADATA','HOENN_OPENING_METADATA','JOHTO_SOURCE_METADATA','SINNOH_SOURCE_METADATA'].every(k=>process.env[k])},async()=>{
 const fs=require('node:fs'),sources={BPRE:'KANTO_SOURCE_METADATA',BPEE:'HOENN_OPENING_METADATA',IPKE:'JOHTO_SOURCE_METADATA',CPUE:'SINNOH_SOURCE_METADATA'};
 const directories=Object.fromEntries(Object.entries(sources).map(([code,key])=>[code,JSON.parse(fs.readFileSync(process.env[key],'utf8')).regions[code]]));
 const places=Object.fromEntries(Object.entries(directories).map(([code,d])=>[code,d.names]));
 const groups=Object.fromEntries(Object.entries(directories).map(([code,d])=>[code,d.groups]));
 const rows=await createClient(async()=>json({schema:1,release,places,groups})).places();let count=0;
 for(const [region,code] of Object.entries(codes)){
  const d=directories[code],named=placeRows(region,d.names,d.groups).filter(r=>r.display);
  assert.ok(named.length>30);
  for(const r of named){
   const hit=rows.find(x=>x.region===region&&x.id===r.id);
   assert.deepEqual(hit,{...r,release});
   assert.equal(resolvePlace(d.names,hit,release,region,d.groups),r.id);
   assert.equal(resolvePlace(d.names,{name:r.display},release,region,d.groups),r.id);
   assert.ok(searchPlaces(rows,r.display+' '+region).some(x=>x.region===region&&x.id===r.id),r.display);
   count++;
  }
 }
 assert.equal(count,435);
});
test('218 named original room references require exact label, region and group membership',()=>{
 const I=require('../v5-map-interior-references.js'),refs=I.originalNamedRoomReferences;assert.equal(refs.length,218);
 assert.equal(new Set(refs.map(r=>r[0]+'|'+r[1])).size,refs.length);
 for(const [region,id,group,header,display] of refs){
  const name=group+' · section '+id,names={[id]:name},groups={[group]:[id]};
  const row=placeRows(region,names,groups)[0];assert.equal(row.display,display);
  assert.equal(resolvePlace(names,{name:display},release,region,groups),id);
  assert.equal(resolvePlace(names,{...row,release},release,region,groups),id);
  assert.equal(resolvePlace(names,{name:display},release,region,{Other:[id]}),null);
  assert.equal(resolvePlace(names,{...row,release},release,region,{Other:[id]}),null);
  assert.equal(resolvePlace(names,{name:display},release,region,{[group]:[id],Other:[id]}),null);
  assert.equal(resolvePlace({...names,duplicate:name},{name:display},release,region,groups),null);
  assert.equal(resolvePlace(names,{name:display},release,region==='Kanto'?'Hoenn':'Kanto',groups),null);
  assert.ok(header&&!/unused|unknown|wifi|union|sinjoh|_dp_/i.test(header));
 }
});
test('approved terrain and original public headers match the 218 named room identities',{skip:!process.env.REGIONAL_ORIGINAL_ROOM_HEADERS||!process.env.KANTO_SOURCE_METADATA||!process.env.HOENN_OPENING_METADATA||!process.env.JOHTO_SOURCE_METADATA||!process.env.SINNOH_SOURCE_METADATA},()=>{
 const fs=require('node:fs'),I=require('../v5-map-interior-references.js');
 const dirs={Kanto:JSON.parse(fs.readFileSync(process.env.KANTO_SOURCE_METADATA,'utf8')).regions.BPRE,Hoenn:JSON.parse(fs.readFileSync(process.env.HOENN_OPENING_METADATA,'utf8')).regions.BPEE,Johto:JSON.parse(fs.readFileSync(process.env.JOHTO_SOURCE_METADATA,'utf8')).regions.IPKE,Sinnoh:JSON.parse(fs.readFileSync(process.env.SINNOH_SOURCE_METADATA,'utf8')).regions.CPUE};
 const headers=JSON.parse(fs.readFileSync(process.env.REGIONAL_ORIGINAL_ROOM_HEADERS,'utf8'));
 assert.equal(headers.length,I.originalNamedRoomReferences.length);
 for(const [region,id,group,header,display] of I.originalNamedRoomReferences){
  const d=dirs[region],r=d.sections[id],source=headers.find(x=>x.region===region&&x.id===id);
  assert.equal(source?.header,header);assert.equal(r?.complete_terrain,true);assert.ok(r.cells.length);
  assert.equal(d.names[id],group+' · section '+id);assert.equal(resolvePlace(d.names,{name:display},release,region,d.groups),id);
 }
});
test('place search indexes are operation-local and reject changed, duplicate or invalid group membership',()=>{
 const id='5_0',name='Viridian City · section 5_0',display='Viridian City · Original house',names={[id]:name},groups={'Viridian City':[id]};
 const row=()=>placeRows('Kanto',names,groups).find(r=>r.id===id);
 assert.equal(row().display,display);
 groups.Other=[id];assert.equal(row().display,undefined);
 delete groups.Other;names.other=name;assert.equal(row().display,undefined);
 delete names.other;groups['Viridian City'].push(id);assert.equal(row().display,undefined);
 groups['Viridian City'].pop();groups[' ']=[id];assert.equal(row().display,undefined);
 delete groups[' '];assert.equal(row().display,display);
 names[id]='Renamed room';assert.equal(row().display,undefined);assert.equal(row().name,'Renamed room');
 names[id]=name;assert.equal(row().display,display);
});
test('a pre-upgrade server can supply the pinned directory, but auth and quota failures do not fall back',async()=>{
 const seq=[json({},404),json({schema:1,release,regions}),json({schema:1,release,region:'BPRE',payload:dir}),json({},401),json({},429)];
 const c=createClient(async()=>seq.shift());
 assert.equal((await c.start('BPRE')).release,release);
 for(const status of [401,429])await assert.rejects(c.start('BPRE'),e=>e.status===status);
 assert.equal(seq.length,0);
});
test('search distinguishes numbered routes, regions and ambiguous floors, while tolerating punctuation and accents',()=>{
 const kanto={1:'Route 1',2:'Route 10',3:'Route 12',4:'Café Cave',5:'Cave 1F',6:'Cave 1F'};
 const rows=[...placeRows('Kanto',kanto),{region:'Unova',name:'Route 1'}];
 assert.deepEqual(searchPlaces(rows,'route 1').map(x=>x.region),['Kanto','Unova']);
 assert.deepEqual(searchPlaces(rows,'1 unova').map(x=>x.name),['Route 1']);
 assert.equal(searchPlaces(rows,'cafe-cave')[0].name,'Café Cave');
 assert.equal(resolvePlace(kanto,{name:'Café-Cave'},release),'4');
 assert.equal(resolvePlace(kanto,{name:'Route'},release),null);
 assert.equal(resolvePlace(kanto,{name:'Cave 1F'},release),null);
 assert.equal(searchPlaces(rows,'').length,0);
});
test('fit, zoom and panning keep the visible area bounded with uniform scaling',()=>{
 const fit=cameraBox(100,50,300,600,{cx:0,cy:0,zoom:1});
 assert.deepEqual(fit,{x:0,y:-75,w:100,h:200,scale:3,zoom:1});
 const edge=cameraBox(100,50,300,600,{cx:1000,cy:-100,zoom:20});
 assert.equal(edge.zoom,16);assert.equal(edge.x+edge.w,100);assert.equal(edge.y,0);assert.equal(edge.w/edge.h,.5);
});
test('anchor stays on an occupied cell even when a section wraps around a gap',()=>{
 const cells=[0,10,11].map(x=>({x,y:0,width:1,height:1,section:'42'}));
 assert.deepEqual(anchorsFor(cells),[{section:'42',x:10.5,y:.5}]);
});
const image='data:image/png;base64,AAAA',tick=()=>new Promise(resolve=>setImmediate(resolve));
const terrain=Array.from({length:50},(_,i)=>({x:i,y:0,width:1,height:1,id:String(i)}));
const box={x:0,y:0,w:50,h:1};
const images=ids=>Object.fromEntries(ids.map(id=>[id,image]));
test('tile stream prioritizes the center, deduplicates, drops old backlog on zoom, and never paints after disposal',async()=>{
 const calls=[],painted=[],cache=tileCache();
 const stream=streamTiles({cache,paint:id=>painted.push(id),progress(){},stale:assert.fail,
  request:(ids,signal)=>new Promise(resolve=>calls.push({ids,signal,finish:()=>resolve(images(ids))}))});
 assert.deepEqual(visibleTiles([...terrain,terrain[2]],{x:1,y:0,w:3,h:1},()=>false),['2','1','3']);
 stream.update(terrain,box);
 assert.equal(calls.length,2);assert.equal(calls[0].ids.length,6);assert.equal(calls[1].ids.length,12);
 assert.deepEqual(calls[0].ids.slice(0,2),['24','25']);
 stream.update(terrain,{...box,x:48,w:2});calls[0].finish();await tick();
 assert.deepEqual(calls[2].ids,['48','49']);assert.equal(painted.length,6);
 stream.dispose();assert.ok(calls[1].signal.aborted);calls[1].finish();calls[2].finish();await tick();
 assert.equal(painted.length,6);assert.equal(calls.length,3);
 const reuse=streamTiles({cache,request:assert.fail,progress(){},stale:assert.fail,paint:id=>painted.push(id)});
 reuse.update(terrain,{...box,x:22,w:6});assert.equal(painted.length,12);reuse.dispose();
});
test('hidden terrain aborts in-flight batches, keeps loaded tiles and resumes only the latest camera',async()=>{
 const calls=[],painted=[],cache=tileCache();
 const stream=streamTiles({cache,paint:id=>painted.push(id),progress(){},stale:assert.fail,
  request:(ids,signal)=>new Promise(resolve=>calls.push({ids,signal,finish:()=>resolve(images(ids))}))});
 stream.update(terrain,box);assert.equal(calls.length,2);
 calls[0].finish();await tick();assert.equal(painted.length,6);
 const firstPaint=[...painted],before=calls.length;
 stream.setVisible(false);assert.ok(calls.slice(1).every(c=>c.signal.aborted));
 stream.update(terrain,{...box,x:48,w:2});
 assert.equal(calls.length,before,'hidden camera update never fetches');
 stream.setVisible(true);await tick();
 assert.deepEqual(calls.at(-1).ids,['48','49'],'canceled batches release only the latest camera queue');
 assert.equal(calls.length,before+1);
 for(const c of calls.slice(1,-1))c.finish();await tick();
 assert.deepEqual(painted,firstPaint,'canceled results do not paint');
 calls.at(-1).finish();await tick();assert.deepEqual(painted,[...firstPaint,'48','49']);
 stream.setVisible(false);stream.setVisible(true);await tick();assert.equal(calls.length,before+1,'loaded exact tiles are retained');
 stream.dispose();
});
test('failed batches are retried deliberately, stale data stops the stream, and cache entries are bounded',async()=>{
 const cache=tileCache(image.length*2);for(const key of ['x','y','z'])cache.set(key,image);
 assert.equal(cache.get('x'),undefined);assert.equal(cache.get('y'),image);cache.set('bad','https://invalid');
 assert.equal(cache.get('bad'),undefined);
 let calls=0,stale=0;
 const stream=streamTiles({cache,paint:assert.fail,progress(){},stale:()=>stale++,parallel:1,
  request:async()=>{throw Object.assign(Error('failed'),{status:++calls===1?429:409})}});
 stream.update(terrain,box);await tick();stream.update(terrain,box);await tick();assert.equal(calls,1);
 stream.update(terrain,box,true);await tick();assert.equal(stale,1);
 stream.update(terrain,box,true);await tick();assert.equal(calls,2);
});

test('regional trainer class, name and group membership come from the selected release',()=>{
 const {referenceGroup,nativeTrainerTitle,markerGroup}=require('../v5-incremental-map-viewer.js');
 const d={names:{1:'Town',2:'Town · Store 1F',3:'Other Town'},groups:{Town:[1,'2']}};
 assert.deepEqual(referenceGroup(d,'2'),{name:'Town',ids:['1','2']});
 assert.equal(referenceGroup({...d,groups:{Town:[3]}},'3'),null);
 assert.equal(referenceGroup({...d,groups:{Town:[2],Other:[2]}},'2'),null);
 assert.equal(referenceGroup(d,'4'),null);
 const m={nativeTrainerClass:'YOUNGSTER',nativeTrainerName:' CALVIN '};
 assert.equal(nativeTrainerTitle(m),'YOUNGSTER CALVIN');
 assert.equal(nativeTrainerTitle({...m,nativeTrainerName:'Youngster Calvin'}),'Youngster Calvin');
 assert.equal(nativeTrainerTitle({nativeTrainerClass:'Lass'}),'');
 assert.equal(markerGroup(m),'Trainers');assert.equal(markerGroup({type:'object',role:'Trainer encounter',referenceCandidate:true,referenceGift:true}),'Other');assert.equal(markerGroup({type:'object',role:'Trainer encounter',referenceCandidate:true,referenceTrainer:true,referenceGift:true}),'Trainers');assert.equal(markerGroup({type:'background',role:'Hidden item interaction'}),'Items');
 assert.equal(markerGroup({type:'warp'}),'Exits');assert.equal(markerGroup({role:'Unknown'}),'Other');
});
test('the arrival highlight requires an exact linked return on occupied terrain',()=>{
 const {arrivalPoint}=require('../v5-incremental-map-viewer.js');
 const entry={from:'3',marker:{type:'warp',status:'linked',target:4,arrival:[35,36]}};
 const back={type:'warp',x:35,z:36,status:'linked',target:'3'};
 const section={bounds:[1,1,3,3],markers:[back],cells:[{x:1,z:1}]};
 assert.deepEqual(arrivalPoint(entry,'4',section,32),{x:3.5,y:4.5});
 for(const marker of [{status:'boundary-candidate'},{type:'object'},{target:'5'},{arrival:[35.1,36]},{arrival:[32,36]},{arrival:null}]){
  assert.equal(arrivalPoint({...entry,marker:{...entry.marker,...marker}},'4',section,32),null);
 }
 for(const markers of [[],[back,back],[{...back,target:'2'}],[{...back,status:'unresolved'}]]){
  assert.equal(arrivalPoint(entry,'4',{...section,markers},32),null);
 }
 assert.equal(arrivalPoint(entry,'4',{...section,cells:[{x:2,z:2}]},32),null);
 assert.equal(arrivalPoint(entry,'4',{...section,bounds:[4,4,5,5]},32),null);
});

test('alternate companion names only resolve unique, verified labels in the correct region',()=>{
 const names={a:'Underground Path · North–south tunnel',b:'Underground Path · East–west tunnel',c:'Celadon City · Game Corner'};
 const target={name:'Underground Route 5-6'};
 assert.equal(resolvePlace(names,target,release,'Kanto'),'a');
 assert.equal(resolvePlace(names,{name:'Underground Route 7-8'},release,'Kanto'),'b');
 assert.equal(resolvePlace(names,{name:'Rocket Game Corner'},release,'Kanto'),'c');
 assert.equal(resolvePlace(names,target,release,'Johto'),null);
 assert.equal(resolvePlace({...names,d:names.a},target,release,'Kanto'),null);
 assert.equal(resolvePlace({...names,e:target.name},target,release,'Kanto'),'e');
 assert.equal(resolvePlace({1:'Lighthouse · 1F'},{name:'Glitter Lighthouse'},release,'Johto'),'1');
 assert.equal(resolvePlace({1:'Radio Tower · 1F'},{name:'Goldenrod Radio Tower'},release,'Johto'),'1');
 const site={2:'Route 209'};
 assert.equal(resolvePlace(site,{name:'Hallowed Tower'},release,'Sinnoh'),null);
 const rows=searchPlaces(placeRows('Sinnoh',site),'Hallowed Tower');
 assert.equal(rows[0].name,'Route 209');assert.match(rows[0].display,/area map: Route 209/);
 assert.deepEqual(searchPlaces(placeRows('Kanto',names),'underground route 5-6').map(r=>r.id),['a']);
});

test('revisiting an area uses one network request per release and region',async()=>{
 const next='b'.repeat(64);let calls=0;
 const c=createClient(async url=>{
  calls++;const [,region,id,version]=url.match(/regions\/(\w+)\/sections\/(\w+)\?release=(\w+)/);
  return json({schema:1,region,release:version,sectionId:id,payload:{region,sectionId:id,section:{cells:[],bounds:[0,0,1,1]},images:{}}});
 });
 const first=await c.section('BPRE','1',release);await c.section('BPRE','2',release);
 assert.equal(await c.section('BPRE','1',release),first);assert.equal(calls,2);
 await c.section('IPKE','1',release);await c.section('BPRE','1',next);assert.equal(calls,4);
 const ctrl=new AbortController();ctrl.abort();await assert.rejects(c.section('BPRE','1',release,ctrl.signal),{name:'AbortError'});assert.equal(calls,4);
});
test('section cache evicts least-recently-used entries and bounds large payloads',()=>{
 const {sectionCache}=require('../v5-incremental-map-viewer.js'),cache=sectionCache(50,2);
 cache.set('a',{x:'a'});cache.set('b',{x:'b'});cache.get('a');cache.set('c',{x:'c'});
 assert.equal(cache.get('b'),undefined);assert.deepEqual(cache.get('a'),{x:'a'});
 cache.set('huge',{x:'x'.repeat(100)});assert.equal(cache.get('huge'),undefined);
 cache.set('d',{x:'x'.repeat(16)});assert.equal(cache.get('a'),undefined);assert.equal(cache.get('c'),undefined);assert.ok(cache.get('d'));
});

test('direct regional hotspots use only linked occupied native exits and exact tile footprints',()=>{
 const {warpHitBox}=require('../v5-incremental-map-viewer.js');
 const m={type:'warp',status:'linked',target:2,x:4,z:5,footprint:[3,1]},s={bounds:[0,0,10,10],cells:[{x:0,z:0,w:10,h:10}],markers:[m]},names={'2':'House','3':'Other'};
 assert.deepEqual(warpHitBox(m,s,names,1),{x:4,y:5,width:3,height:1});
 for(const bad of [{...m,status:'unresolved'},{...m,target:9},{...m,x:10},{...m,x:1.5}])assert.equal(warpHitBox(bad,s,names,1),null);
 assert.equal(warpHitBox(m,{...s,markers:[m,{...m,target:3}]},names,1),null);
 assert.equal(warpHitBox(m,{...s,cells:[{x:0,z:0}]},names,1),null);
});


test('multi-tile hotspots cannot cover blank terrain, exceed map bounds, or overlap a different exit',()=>{
 const {warpHitBox}=require('../v5-incremental-map-viewer.js');
 const m={type:'warp',status:'linked',target:2,x:4,z:5,footprint:[3,1]},s={bounds:[0,0,10,10],cells:[{x:0,z:0,w:10,h:10}],markers:[m]},names={'2':'House','3':'Other'};
 assert.equal(warpHitBox(m,{...s,cells:[{x:4,z:5,w:1,h:1},{x:6,z:5,w:1,h:1}]},names,1),null,'middle tile is void');
 assert.equal(warpHitBox(m,{...s,bounds:[0,0,6,10]},names,1),null,'footprint extends beyond map');
 assert.equal(warpHitBox(m,{...s,markers:[m,{...m,x:6,target:3}]},names,1),null,'different exit overlaps last tile');
 assert.equal(warpHitBox({...m,footprint:[0,1]},s,names,1),null,'invalid footprint not guessed');
 assert.deepEqual(warpHitBox(m,{...s,cells:[{x:4,z:5,w:2,h:1},{x:6,z:5,w:1,h:1}]},names,1),{x:4,y:5,width:3,height:1});
});


test('missing Johto elevator rooms use the exact shared native diagnostic art without replacing normal terrain',()=>{
 const {elevatorArtwork}=require('../v5-incremental-map-viewer.js'),image='data:image/png;base64,AAAA',p={section:{cells:[{image:null}],elevatorReference:{routingEnabled:false}},images:{},johtoElevatorArt:{sections:[266,441,446,447],overhead:image}};
 for(const id of ['266','441','446','447'])assert.equal(elevatorArtwork(p,'IPKE',id),image);
 assert.equal(elevatorArtwork(p,'IPKE','123'),null);assert.equal(elevatorArtwork(p,'CPUE','441'),null);
 assert.equal(elevatorArtwork({...p,section:{...p.section,elevatorReference:{routingEnabled:true}}},'IPKE','441'),null);
 assert.equal(elevatorArtwork({...p,section:{...p.section,cells:[{image:'tile'}]},images:{tile:image}},'IPKE','441'),null);
 assert.equal(elevatorArtwork({...p,johtoElevatorArt:{...p.johtoElevatorArt,overhead:'https://example.test/not-private'}},'IPKE','441'),null);
});

test('reference walk requires a known original complete grid, unique adjacent approaches and same elevation',()=>{
 const {guideReferenceWalk}=require('../v5-incremental-map-viewer.js');
 const first={key:'first',type:'object',x:0,z:1},last={key:'last',type:'object',x:4,z:1};
 const bytes=[0,0,0,0,0,0,1,1,1,0,0,0,0,0,0];
 const section={bounds:[0,0,5,3],complete_terrain:true,walkGrid:Buffer.from(bytes).toString('base64'),markers:[first,last]};
 assert.deepEqual(guideReferenceWalk(section,1,first,last),[[1.5,1.5],[2.5,1.5],[3.5,1.5]]);
 assert.equal(guideReferenceWalk({...section,complete_terrain:false},1,first,last),null);
 assert.equal(guideReferenceWalk({...section,walkGrid:'bad'},1,first,last),null);
 assert.equal(guideReferenceWalk({...section,markers:[first,last,{type:'object',x:2,z:1}]},1,first,last),null);
 // A complete walk grid does not establish actor/aperture occupancy when
 // the marker inventory is absent, corrupt, or missing a blocking coordinate.
 for(const markers of [undefined,null,{},[first,last,null],[first,last,{type:'actor',x:'2',z:1}],
  [first,last,{type:'warp',x:4,z:0,footprint:[0,2]}],[first,last,{type:'warp',x:4,z:0,footprint:null}],
  [first,last,{type:'warp',x:4,z:0,footprint:[3]}],[first,last,{type:'warp',x:4,z:0,footprint:[1,33]}]])
  assert.equal(guideReferenceWalk({...section,markers},1,first,last),null);
 // An ordinary one-tile warp or valid marker outside the section bounds
 // does not invalidate an otherwise exact, clear original corridor.
 assert.deepEqual(guideReferenceWalk({...section,markers:[first,last,{type:'warp',x:4,z:0},{type:'actor',x:100,z:100}]},1,first,last),[[1.5,1.5],[2.5,1.5],[3.5,1.5]]);

 assert.equal(guideReferenceWalk({...section,walkGrid:Buffer.from(bytes.map((b,i)=>i===7?2:b)).toString('base64')},1,first,last),null);
 assert.equal(guideReferenceWalk({...section,walkGrid:Buffer.from(bytes.map((b,i)=>i===0?1:b)).toString('base64')},1,first,last),null);
 const multi={...section,walkGrid:Buffer.from(bytes.map((b,i)=>i===0?1:b)).toString('base64')};
 const fixed={...first,nativeFacingMode:'fixed movement type',nativeInitialFacing:'east'};
 assert.deepEqual(guideReferenceWalk(multi,1,fixed,last),[[1.5,1.5],[2.5,1.5],[3.5,1.5]]);
 assert.equal(guideReferenceWalk(multi,1,{...fixed,nativeFacingMode:'moving'},last),null);

 assert.equal(guideReferenceWalk(section,32,first,last),null);
 assert.equal(guideReferenceWalk(section,1,first,first),null);
 assert.equal(guideReferenceWalk(section,1,first,null),null);
});

test('crossing guide verifies an exact reciprocal native door in the same release and treats entry as optional',async()=>{
 const {verifyGuideExitTargets}=require('../v5-incremental-map-viewer.js'),{guideWarpMarker}=require('../v5-map-npc-card.js');
 const portal=(key,x,z,target,arrival)=>({type:'warp',status:'linked',key,x,z,target,arrival});
 const goal={kind:'exits',section:'forest',target:'north',exitName:'Route 2',goal:portal('g',2,0,'north',[2,1]),reciprocal:portal('r',2,1,'forest',[2,0]),entry:portal('s',2,4,'south',[1,2]),entryReciprocal:portal('e',1,2,'forest',[2,4])};
 const directory={unit:1,names:{forest:'Forest',north:'Route 2 · North gate',south:'Route 2 · South gate'}};
 const s=markers=>({section:{bounds:[0,0,5,5],cells:[{x:0,z:0,w:5,h:5}],markers}});
 const snapshots={north:s([goal.reciprocal]),south:s([goal.entryReciprocal])};
 const calls=[],release='a'.repeat(64),client={async section(region,id,sha){assert.equal(region,'BPRE');assert.equal(sha,release);calls.push(id);return snapshots[id]}};
 const args={client,region:'BPRE',release,directory,targets:{goal},matcher:guideWarpMarker};
 const result=await verifyGuideExitTargets(args);assert.equal(result.exitRelease,release);assert.equal(result.entryVerified,true);assert.deepEqual(calls,['north','south']);
 snapshots.south=s([]);assert.equal((await verifyGuideExitTargets(args)).entryVerified,false);
 snapshots.north=s([{...goal.reciprocal,arrival:[1,0]}]);assert.equal(await verifyGuideExitTargets(args),null);
 snapshots.north=s([goal.reciprocal,goal.reciprocal]);assert.equal(await verifyGuideExitTargets(args),null);
 snapshots.north=s([goal.reciprocal]);assert.equal(await verifyGuideExitTargets({...args,directory:{...directory,names:{...directory.names,north:'Wrong'}}}),null);
});

test('direct cross-floor Guide reference requires a unique reciprocal door and supported local segment',async()=>{
 const {planGuidePortalConnection,guideReferenceWalk}=require('../v5-incremental-map-viewer.js');
 const {guideObjectiveMarker}=require('../v5-map-npc-card.js');
 const directory={unit:1,names:{lower:'House · 1F',upper:'House · 2F'},groups:{House:['lower','upper']}};
 const start={key:'start',type:'object',script:'unresolved',x:0,z:1,referenceCandidate:true,referenceKind:'item',referenceArea:'House',itemRefId:'prior',nativeItemName:'Potion'};
 const end={...start,key:'end',x:4,z:2,itemRefId:'goal'};
 const door={key:'up',type:'warp',status:'linked',x:4,z:2,target:'upper',arrival:[0,1]};
 const back={key:'down',type:'warp',status:'linked',x:0,z:1,target:'lower',arrival:[4,2]};
 const g=Buffer.from([0,0,0,0,0,0,1,1,0,0,0,0,1,1,0]).toString('base64');
 const room=markers=>({section:{bounds:[0,0,5,3],complete_terrain:true,cells:[{x:0,z:0,w:5,h:3}],walkGrid:g,markers}});
 const rooms={lower:room([start,door]),upper:room([back,end])},calls=[],release='a'.repeat(64),client={async section(region,id,sha){assert.equal(region,'BPRE');assert.equal(sha,release);calls.push(id);return rooms[id]}};
 const goal={section:'upper',key:'end',script:'unresolved',expected:'item',id:'goal',kind:'items',area:'House',region:'Kanto'},prior={...goal,section:'lower',key:'start',id:'prior'};
 const args={client,region:'BPRE',release,directory,targets:{goal,prior},matcher:guideObjectiveMarker};
 const result=await planGuidePortalConnection(args);assert.ok(result);assert.equal(result.release,release);assert.equal(result.from,'lower');assert.equal(result.to,'upper');assert.equal(result.door.key,'up');assert.equal(result.back.key,'down');assert.equal(result.partial,false);assert.deepEqual(calls,['lower','upper']);
 assert.deepEqual(guideReferenceWalk(rooms.lower.section,1,start,door,{portalEndpoints:true}),[[1.5,1.5],[2.5,1.5],[2.5,2.5],[3.5,2.5]]);
 rooms.upper=room([{...back,arrival:[3,2]},end]);assert.equal(await planGuidePortalConnection(args),null);
 rooms.upper=room([{...back,reciprocal:false},end]);assert.equal(await planGuidePortalConnection(args),null);
 rooms.upper=room([{...back,footprint:[2,1]},end]);assert.equal(await planGuidePortalConnection(args),null);
 for(const blocked of [{conditional:true},{oneWay:true},{requires:['Cut']},{requires:'unknown'},{requires:null}]){
  rooms.lower=room([start,{...door,...blocked}]);rooms.upper=room([back,end]);assert.equal(await planGuidePortalConnection(args),null);
  rooms.lower=room([start,door]);rooms.upper=room([{...back,...blocked},end]);assert.equal(await planGuidePortalConnection(args),null);
 }
 assert.equal(result.door.strictReciprocal,true);assert.equal(result.back.strictReciprocal,true);
 rooms.upper=room([back,end,{type:'object',x:2,z:2}]);
 const partial=await planGuidePortalConnection(args);assert.equal(partial.partial,true);assert.equal(partial.sourceLeg,true);assert.equal(partial.destinationLeg,false);
 rooms.lower=room([start,door,{type:'object',x:2,z:2}]);assert.equal(await planGuidePortalConnection(args),null);
 rooms.upper=room([back,end]);const destOnly=await planGuidePortalConnection(args);assert.equal(destOnly.sourceLeg,false);assert.equal(destOnly.destinationLeg,true);assert.equal(destOnly.partial,true);rooms.lower=room([start,door]);
 rooms.upper=room([back,end]);rooms.lower=room([start,door,{...door,key:'duplicate'}]);assert.equal(await planGuidePortalConnection(args),null);
 rooms.lower=room([start,door]);assert.equal(await planGuidePortalConnection({...args,directory:{...directory,groups:{House:['lower'],Other:['upper']}}}),null);
 assert.equal(await planGuidePortalConnection({...args,targets:{goal,prior:null}}),null);
 const named={...directory,names:{lower:'Old label · 1F',upper:'Old label · 2F'},groups:{'Old label':['lower','upper']}};
 assert.equal(await planGuidePortalConnection({...args,directory:named}),null);
 assert.ok(await planGuidePortalConnection({...args,directory:named,areaResolver:(region,name)=>name==='Old label'?'House':name}));
});
test('one exact reciprocal portal may use multiple original approaches without relaxing fixed NPC approach rules',()=>{
 const {guideReferenceWalk}=require('../v5-incremental-map-viewer.js');
 const a={key:'A',type:'warp',x:0,z:1},b={key:'B',type:'object',x:3,z:1};
 const s={bounds:[0,0,4,3],complete_terrain:true,walkGrid:Buffer.from([1,0,0,0,0,1,1,0,1,0,0,0]).toString('base64'),markers:[a,b]};
 assert.equal(guideReferenceWalk(s,1,a,b),null);
 assert.deepEqual(guideReferenceWalk(s,1,a,b,{portalEndpoints:true}),[[1.5,1.5],[2.5,1.5]]);
 assert.equal(guideReferenceWalk(s,1,{...a,type:'object'},b,{portalEndpoints:true}),null);
});

test('exact source pickup may use original adjacent approaches but unknown objects and NPCs may not',()=>{
 const {guideReferenceWalk}=require('../v5-incremental-map-viewer.js');
 const a={key:'A',type:'object',x:0,z:1,referenceCandidate:true,referenceKind:'item',itemRefId:'potion',nativeItemName:'Potion'};
 const b={key:'B',type:'background',x:4,z:1,referenceCandidate:true,referenceKind:'hidden',itemRefId:'ether',nativeItemName:'Ether'};
 const s={bounds:[0,0,5,3],complete_terrain:true,walkGrid:Buffer.from([1,0,0,0,1,0,1,1,1,0,0,0,0,0,0]).toString('base64'),markers:[a,b]};
 assert.deepEqual(guideReferenceWalk(s,1,a,b),[[1.5,1.5],[2.5,1.5],[3.5,1.5]]);
 for(const invalid of [{referenceCandidate:false},{itemRefId:undefined},{nativeItemName:undefined},{referenceKind:'interaction'},{nativeTrainerName:'Trainer'}]){
  assert.equal(guideReferenceWalk(s,1,{...a,...invalid},b),null);
  assert.equal(guideReferenceWalk(s,1,a,{...b,...invalid}),null);
 }
 assert.equal(guideReferenceWalk({...s,markers:[...s.markers,{type:'object',x:2,z:1}]},1,a,b),null);
 assert.equal(guideReferenceWalk({...s,walkGrid:Buffer.from([1,0,0,0,1,0,1,2,1,0,0,0,0,0,0]).toString('base64')},1,a,b),null);
});
test('first objective uses a uniquely connected original main-section entrance, not an assumed player position',async()=>{
 const {planGuideEntranceConnection}=require('../v5-incremental-map-viewer.js'),{guideObjectiveMarker}=require('../v5-map-npc-card.js');
 const directory={unit:1,names:{main:'House',room:'House · Room'},groups:{House:['main','room']}};
 const entry={key:'entry',type:'warp',status:'linked',x:0,z:1,target:'main',arrival:[4,2]};
 const exit={key:'exit',type:'warp',status:'linked',x:4,z:2,target:'room',arrival:[0,1]};
 const end={key:'end',type:'object',script:'unresolved',x:4,z:2,referenceCandidate:true,referenceKind:'item',referenceArea:'House',itemRefId:'goal',nativeItemName:'Potion'};
 const grid=Buffer.from([0,0,0,0,0,0,1,1,0,0,0,0,1,1,0]).toString('base64');
 const section=markers=>({section:{bounds:[0,0,5,3],complete_terrain:true,cells:[{x:0,z:0,w:5,h:3}],walkGrid:grid,markers}}),rooms={room:section([entry,end]),main:section([exit])};
 let calls=[];const client={async section(region,id){calls.push(id);return rooms[id]}},goal={section:'room',key:'end',script:'unresolved',expected:'item',id:'goal',kind:'items',area:'House',region:'Kanto'};
 const args={client,region:'BPRE',release:'a'.repeat(64),directory,targets:{goal,hasPrior:false},matcher:guideObjectiveMarker};
 const plan=await planGuideEntranceConnection(args);assert.equal(plan.to,'room');assert.equal(plan.back.key,'entry');assert.deepEqual(calls,['room','main']);
 calls=[];assert.equal(await planGuideEntranceConnection({...args,targets:{goal,hasPrior:true}}),null);assert.deepEqual(calls,[]);
 assert.equal(await planGuideEntranceConnection({...args,targets:{goal,prior:goal}}),null);
 rooms.main=section([{...exit,arrival:[1,1]}]);assert.equal(await planGuideEntranceConnection(args),null);
 rooms.main=section([exit,{...exit,key:'duplicate'}]);assert.equal(await planGuideEntranceConnection(args),null);
 for(const blocked of [{conditional:true},{oneWay:true},{requires:['Surf']},{requires:'unknown'},{requires:null}]){
  rooms.main=section([{...exit,...blocked}]);rooms.room=section([entry,end]);assert.equal(await planGuideEntranceConnection(args),null);
  rooms.main=section([exit]);rooms.room=section([{...entry,...blocked},end]);calls=[];assert.equal(await planGuideEntranceConnection(args),null);assert.deepEqual(calls,['room']);
 }
 assert.equal(plan.back.strictReciprocal,true);
 rooms.main=section([exit]);rooms.room=section([entry,end,{type:'object',x:2,z:2}]);calls=[];assert.equal(await planGuideEntranceConnection(args),null);assert.deepEqual(calls,['room']);
});
test('regional PokeMMO raid and past-event references use exact source area, never map coordinates',()=>{
 const {regionalFeatureReferences}=require('../v5-incremental-map-viewer.js'),source=require('../v5-raid-reference.js');
 const heatran=regionalFeatureReferences('Sinnoh','Stark Mountain',source);
 assert.equal(heatran.length,1);assert.match(heatran[0].name,/Heatran/);assert.equal(heatran[0].historical,false);assert.equal(heatran[0].x,undefined);
 assert.deepEqual(regionalFeatureReferences('Hoenn','Stark Mountain',source),[]);
 assert.deepEqual(regionalFeatureReferences('Sinnoh','Stark Mountain · unrelated',source),[]);
 assert.equal(regionalFeatureReferences('Sinnoh','Fullmoon Island',source)[0].name,'Cresselia permanent raid');
 assert.equal(regionalFeatureReferences('Sinnoh','Newmoon Island',source)[0].historical,true);
 assert.equal(regionalFeatureReferences('Kanto','Birth Island',source)[0].historical,true);
 assert.equal(regionalFeatureReferences('Johto','Bell Tower',source)[0].historical,false);
 assert.equal(regionalFeatureReferences('Kanto','Viridian Forest',source)[0].name,'Mossy Rock');
 assert.equal(regionalFeatureReferences('Johto','Team Rocket HQ',source)[0].name,'Magnetic evolution area');
 assert.match(regionalFeatureReferences('Hoenn','Shoal Cave',source)[0].note,/ice room at low tide/);
 assert.equal(regionalFeatureReferences('Sinnoh','Eterna City',source)[0].name,'Rotom room');
 assert.deepEqual(regionalFeatureReferences('Unova','Viridian Forest',source),[]);
});

test('historical den and hub references remain separated from current source leads',()=>{
 const {regionalFeatureReferences:refs}=require('../v5-incremental-map-viewer.js'),source=require('../v5-raid-reference.js');
 const forest=refs('Kanto','Viridian Forest',source);
 assert.equal(forest.find(r=>r.name==='Raid den').historical,false);
 assert.equal(forest.find(r=>r.name.includes('Galvantula')).historical,true);
 assert.equal(refs('Kanto','Water Path',source).find(r=>r.name.includes('Scolipede')).historical,true);
 assert.equal(refs('Hoenn','Petalburg Woods',source).find(r=>r.name.includes('Scolipede')).historical,true);
 assert(!refs('Hoenn','Petalburg City',source).some(r=>r.name.includes('Scolipede')));
 assert(!refs('Johto','Victory Road',source).some(r=>r.name.includes('Galvantula')));
 assert.equal(refs('Sinnoh','Solaceon Town',source).find(r=>r.name==='Halloween event hub').historical,true);
 assert.match(refs('Kanto','Cerulean Cave',source).find(r=>r.name.includes('Mewtwo')).note,/not a permanent Pokémon/);
 assert.equal(refs('Hoenn','Sky Pillar',source).find(r=>r.name.includes('Rayquaza')).historical,false);
 assert(!refs('Johto','Cerulean Cave',source).some(r=>r.name.includes('Mewtwo')));
 for(const r of forest)assert.equal(r.x,undefined);
});

test('exact named-area deep links open a unique reviewed directory group, not an inferred floor',()=>{
 const names={'1_0':'Viridian Forest · section 1_0','7':'Cave · 1F','8':'Cave · B1F'},target={name:'Viridian Forest'},good={'Viridian Forest':['1_0'],Cave:['7','8']};
 assert.equal(resolvePlace(names,target,release,'Kanto',good),'1_0');
 assert.equal(resolvePlace(names,{name:'Cave'},release,'Kanto',good),null);
 assert.equal(resolvePlace(names,target,release,'Kanto',{'Viridian Forest':['1_0','7']}),null);
 assert.equal(resolvePlace(names,target,release,'Kanto',{'Viridian Forest':['7']}),null);
 assert.equal(resolvePlace(names,target,release,'Kanto',{'Viridian Forest':['1_0'],Other:['1_0']}),null);
 assert.equal(resolvePlace(names,target,release,'Kanto',{'Viridian Forest':['missing']}),null);
 assert.equal(resolvePlace(names,{...target,id:'1_0',release:'wrong'},release,'Kanto',good),null);
});
test('ordinary handoff fails closed on stale group, invalid inverse or conditional reciprocal portal',async()=>{
 const V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js');
 const goal={kind:'exits',directHandoff:true,region:'Kanto',area:'Pokémon Tower',section:'1_88',target:'3_4',exitName:'Lavender Town',goal:{key:'w1',type:'warp',status:'linked',strictReciprocal:true,x:11,z:18,target:'3_4',arrival:[18,6]},reciprocal:{key:'w0',type:'warp',status:'linked',strictReciprocal:true,x:18,z:6,target:'1_88',arrival:[11,18]}};
 const directory={names:{'1_88':'Pokémon Tower','3_4':'Lavender Town'},groups:{'Pokémon Tower':['1_88'],'Lavender Town':['3_4']},unit:1};
 const run=(d,m)=>V.verifyGuideExitTargets({client:{section:async()=>({section:{bounds:[0,0,24,24],cells:[{x:0,z:0,w:24,h:24}],markers:[m]}})},region:'BPRE',release:'test',directory:d,targets:{goal},matcher:Q.guideWarpMarker});
 assert.equal((await run(directory,goal.reciprocal)).exitRelease,'test');
 for(const bad of [{conditional:true},{reciprocal:false},{oneWay:true},{arrival:[0,0]},{footprint:[2,1]}])assert.equal(await run(directory,{...goal.reciprocal,...bad}),null);
 assert.equal(await run({...directory,groups:{'Other':['1_88'],'Lavender Town':['3_4']}},goal.reciprocal),null);
 assert.equal(await run({...directory,groups:{'Pokémon Tower':['1_88','3_4'],'Lavender Town':['3_4']}},goal.reciprocal),null);
});

test('reviewed Pokémon Tower stair chain supports three and four floor reference walks, never the seventh-floor gate',async()=>{
 const {planGuidePortalConnection}=require('../v5-incremental-map-viewer.js'),{guideObjectiveMarker}=require('../v5-map-npc-card.js');
 const release='a'.repeat(64),area='Pokémon Tower',names={'1_90':area+' · 3F','1_91':area+' · 4F','1_92':area+' · 5F','1_93':area+' · 6F','1_94':area+' · 7F'},directory={unit:1,names,groups:{[area]:Object.keys(names)}};
 const item=(key,id,x,z)=>({key,type:'object',script:'unresolved',x,z,referenceCandidate:true,referenceKind:'item',referenceArea:area,itemRefId:id,nativeItemName:'Potion'});
 const door=(key,x,to)=>({key,type:'warp',status:'linked',x,z:10,target:to,arrival:[x,10]});
 const a=item('start','prior',0,6),b=item('finish','goal',23,14);
 const mid=()=>({section:{bounds:[0,0,24,20],complete_terrain:true,cells:[{x:0,z:0,w:24,h:20}],walkGrid:Buffer.alloc(24*20,3).toString('base64'),markers:[]}});
 const rooms=Object.fromEntries(Object.keys(names).map(id=>[id,mid()]));
 rooms['1_90'].section.markers=[a,door('w1',18,'1_91')];
 rooms['1_91'].section.markers=[door('w1',18,'1_90'),door('w0',4,'1_92')];
 rooms['1_92'].section.markers=[door('w0',4,'1_91'),door('w1',18,'1_93'),b];
 rooms['1_93'].section.markers=[door('w1',18,'1_92'),b];
 rooms['1_94'].section.markers=[b];
 const calls=[],client={async section(region,id,sha){assert.equal(region,'BPRE');assert.equal(sha,release);calls.push(id);return rooms[id]}};
 const descriptor=(key,id,section)=>({section,key,script:'unresolved',expected:'item',id,kind:'items',area,region:'Kanto'});
 const args={client,region:'BPRE',release,directory,targets:{goal:descriptor('finish','goal','1_92'),prior:descriptor('start','prior','1_90')},matcher:guideObjectiveMarker};
 const full=await planGuidePortalConnection(args);assert.deepEqual(full.rooms.map(r=>r.section),['1_90','1_91','1_92']);assert.equal(full.rooms[1].entry.key,'w1');assert.equal(full.rooms[1].exit.key,'w0');assert.equal(full.rooms[1].next,'1_92');assert.equal(full.partial,false);assert.deepEqual(calls,['1_90','1_92','1_91']);
 const four=await planGuidePortalConnection({...args,targets:{...args.targets,goal:descriptor('finish','goal','1_93')}});assert.deepEqual(four.rooms.map(r=>r.section),['1_90','1_91','1_92','1_93']);
 const reversed=await planGuidePortalConnection({...args,targets:{goal:args.targets.prior,prior:args.targets.goal}});assert.deepEqual(reversed.rooms.map(r=>r.section),['1_92','1_91','1_90']);
 // Stale inverse, a conditional stair, a blocked intermediate floor, or
 // changed directory grouping must fail closed rather than draw a segment.
 const midMarkers=rooms['1_91'].section.markers;
 rooms['1_91'].section.markers=[{...midMarkers[0],arrival:[17,10]},midMarkers[1]];
 assert.equal(await planGuidePortalConnection(args),null);
 rooms['1_91'].section.markers=[midMarkers[0],{...midMarkers[1],conditional:true}];
 assert.equal(await planGuidePortalConnection(args),null);
 rooms['1_91'].section.markers=midMarkers;const grid=rooms['1_91'].section.walkGrid;
 rooms['1_91'].section.walkGrid=Buffer.alloc(24*20).toString('base64');assert.equal(await planGuidePortalConnection(args),null);
 rooms['1_91'].section.walkGrid=grid;
 assert.equal(await planGuidePortalConnection({...args,directory:{...directory,names:{...names,'1_91':'Unreviewed floor'}}}),null);
 assert.equal(await planGuidePortalConnection({...args,targets:{...args.targets,goal:descriptor('finish','goal','1_94')}}),null);
});

test('reviewed regional corridors include exact Sinnoh pickup rooms and forward consecutive Hoenn League halls only',async()=>{
 const V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),release='f'.repeat(64);
 const fixture=(region,unit,area,ids,labels,doors,first,last)=>{
  const names=Object.fromEntries(ids.map((id,i)=>[id,labels[i]])),directory={names,groups:{[area]:ids},unit};
  const n=unit===32?1:24,bounds=unit===32?[0,0,1,1]:[0,0,24,24],rooms=Object.fromEntries(ids.map(id=>[id,{section:{bounds,complete_terrain:true,cells:[{x:0,z:0,w:n,h:n}],walkGridUnit:unit,walkGrid:Buffer.alloc((bounds[2]*unit)**2,3).toString('base64'),markers:[]}}]));
  for(let i=0;i<doors.length;i++){
   const [[key,x,z],[back,bx,bz]]=doors[i];
   rooms[ids[i]].section.markers.push({key,type:'warp',status:'linked',x,z,target:ids[i+1],arrival:[bx,bz]});
   rooms[ids[i+1]].section.markers.push({key:back,type:'warp',status:'linked',x:bx,z:bz,target:ids[i],arrival:[x,z]});
  }
  const descriptor=(spec,section)=>({id:spec.id,key:spec.key,script:spec.script,section,kind:spec.kind,expected:spec.expected,area,region:region==='CPUE'?'Sinnoh':region==='BPRE'?'Kanto':'Hoenn'});
  rooms[ids[0]].section.markers.push(first.marker);rooms[ids.at(-1)].section.markers.push(last.marker);
  const client={async section(code,id,sha){assert.equal(code,region);assert.equal(sha,release);return rooms[id]}};
  return {rooms,opts:{client,region,release,directory,targets:{prior:descriptor(first,ids[0]),goal:descriptor(last,ids.at(-1))},matcher:Q.guideObjectiveMarker}};
 };
 const item=(id,key,x,z)=>({id,key,script:'unresolved',kind:'items',expected:'item',marker:{key,type:'object',script:'unresolved',x,z,nativeItemName:id,referenceCandidate:true,referenceArea:'Old Chateau',referenceKind:'item',itemRefId:id}});
 const chateau=fixture('CPUE',32,'Old Chateau',['296','295','298','299'],['Old Chateau · Dining area','Old Chateau · section 295','Old Chateau · Corridor','Old Chateau · Back west room'],[[['w0',19,11],['w2',9,5]],[['w3',9,2],['w0',19,5]],[['w1',4,2],['w0',4,7]]],item('rare-candy','first',2,2),item('dread-plate','last',15,15));
 const {opts,rooms}=chateau;let q=await V.planGuidePortalConnection(opts);assert.deepEqual(q?.rooms.map(x=>x.section),['296','295','298','299']);
 q=await V.planGuidePortalConnection({...opts,targets:{goal:opts.targets.prior,prior:opts.targets.goal}});assert.deepEqual(q?.rooms.map(x=>x.section),['299','298','295','296']);
 const orig=rooms['295'].section.markers,grid=rooms['295'].section.walkGrid;
 rooms['295'].section.markers=orig.map(m=>m.key==='w3'?{...m,requires:['Cut']}:m);assert.equal(await V.planGuidePortalConnection(opts),null);
 rooms['295'].section.markers=orig.map(m=>m.key==='w3'?{...m,arrival:[19,4]}:m);assert.equal(await V.planGuidePortalConnection(opts),null);
 rooms['295'].section.markers=orig;rooms['295'].section.walkGrid=Buffer.alloc(1024).toString('base64');assert.equal(await V.planGuidePortalConnection(opts),null);
 rooms['295'].section.walkGrid=grid;assert.equal(await V.planGuidePortalConnection({...opts,directory:{...opts.directory,names:{...opts.directory.names,'295':'Wrong room'}}}),null);
 assert.equal(await V.planGuidePortalConnection({...opts,targets:{...opts.targets,prior:{...opts.targets.prior,id:'not-reviewed'}}}),null);
 const shipItem=(id,key,x,z)=>{const r=item(id,key,x,z);r.marker.referenceArea='S.S. Anne';return r;};
 const ship=fixture('BPRE',1,'S.S. Anne',['1_13','1_5','1_6','1_19'],['S.S. Anne · 1F room 2','S.S. Anne · 1F corridor','S.S. Anne · 2F corridor','S.S. Anne · 2F room 2'],[[['w0',2,1],['w7',8,10]],[['w0',3,8],['w0',2,2]],[['w4',10,10],['w0',4,7]]],shipItem('tm-submission-1','object3',5,7),shipItem('stardust-10','object2',3,3));
 const shipRoute=await V.planGuidePortalConnection(ship.opts);assert(shipRoute&&!shipRoute.partial);assert.deepEqual(shipRoute.rooms.map(x=>x.section),['1_13','1_5','1_6','1_19']);
 const reverseShip=await V.planGuidePortalConnection({...ship.opts,targets:{prior:ship.opts.targets.goal,goal:ship.opts.targets.prior}});assert(reverseShip&&!reverseShip.partial);assert.deepEqual(reverseShip.rooms.map(x=>x.section),['1_19','1_6','1_5','1_13']);
 const shipDoor=ship.rooms['1_5'].section.markers.find(m=>m.key==='w0');shipDoor.conditional=true;assert.equal(await V.planGuidePortalConnection(ship.opts),null);delete shipDoor.conditional;
 ship.rooms['1_6'].section.walkGrid=Buffer.alloc(24*24).toString('base64');assert.equal(await V.planGuidePortalConnection(ship.opts),null);
  const trainer=(id,x,z)=>({id:'npc:hoenn:ever-grande-city:'+id,key:'object0',script:'unresolved',kind:'trainers',expected:'interaction',marker:{type:'object',key:'object0',script:'unresolved',x,z,referenceCandidate:true,referenceArea:'Ever Grande City',referenceKind:'interaction',referenceTrainer:true,nativeFacingMode:'fixed movement type',nativeInitialFacing:'south'}});
 const hoenn=fixture('BPEE',1,'Ever Grande City',['16_0','16_5','16_1'],['Ever Grande City · section 16_0','Ever Grande City · section 16_5','Ever Grande City · section 16_1'],[[['w1',6,2],['w0',5,12]],[['w1',5,2],['w0',6,13]]],trainer('elite-four-sidney',8,8),trainer('elite-four-phoebe',8,8));
 q=await V.planGuidePortalConnection(hoenn.opts);assert.deepEqual(q?.rooms.map(x=>x.section),['16_0','16_5','16_1']);
 assert.equal(await V.planGuidePortalConnection({...hoenn.opts,targets:{goal:hoenn.opts.targets.prior,prior:hoenn.opts.targets.goal}}),null);
 assert.equal(await V.planGuidePortalConnection({...hoenn.opts,targets:{...hoenn.opts.targets,goal:{...hoenn.opts.targets.goal,id:'npc:hoenn:ever-grande-city:elite-four-glacia'}}}),null);
});

test('Hoenn Guide previous opponent comes only from the current replay-verified active attempt',()=>{
 const L=require('../v5-league-attempts.js'),route=require('../routes/hoenn-ever-grande-city.json'),run={id:'guide-test',startedAt:1000},d=L.definition(route);
 assert.equal(d.status,'reviewed-roster');const [sidney,phoebe,glacia]=d.elite;
 const key=id=>JSON.stringify([route.id,'trainers',id]),at=Date.now();
 let h=L.apply([],run,route,{kind:'start',eventId:'start-one',at:1001,note:'started',confirmed:true,rosterConfirmed:true},at);
 assert.equal(L.guideReferencePrior(h,run,route,sidney,at),null);
 h=L.apply(h,run,route,{kind:'victory',eventId:'win-one',at:1002,note:'won Sidney',confirmed:true,opponent:sidney},at);
 assert.equal(L.guideReferencePrior(h,run,route,phoebe,at),key(sidney));
 assert.equal(L.guideReferencePrior(h,run,route,glacia,at),null);
 assert.equal(L.guideReferencePrior(h,{...run,id:'other-run'},route,phoebe,at),null);
 assert.equal(L.guideReferencePrior([{...h[0],wins:[{id:phoebe,at:1002}]}],run,route,phoebe,at),null);
 h=L.apply(h,run,route,{kind:'loss',eventId:'loss-one',at:1003,note:'lost Phoebe',confirmed:true,opponent:phoebe},at);
 assert.equal(L.guideReferencePrior(h,run,route,phoebe,at),null);
 h=L.apply(h,run,route,{kind:'start',eventId:'start-two',at:1004,note:'new try',confirmed:true,rosterConfirmed:true},at);
 assert.equal(L.guideReferencePrior(h,run,route,phoebe,at),null);
 assert.equal(L.guideReferencePrior(h,run,route,sidney,at),null);
 h=L.apply(h,run,route,{kind:'victory',eventId:'win-two',at:1005,note:'won again',confirmed:true,opponent:sidney},at);
 assert.equal(L.guideReferencePrior(h,run,route,phoebe,at),key(sidney));
});

test('the Works Key gated Windworks door gets a reference pin only after its real inverse is verified',async()=>{
 const V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),fs=require('node:fs'),path=require('node:path');
 const ref=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'))('Valley Windworks','Sinnoh'),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'exits','sinnoh-windworks-door']));
 const release='b'.repeat(64),directory={names:{'200':'Valley Windworks','201':'Valley Windworks · Building'},groups:{'Valley Windworks':['200','201']},unit:32};
 let inverse={...goal.reciprocal,reciprocal:true};
 const client={section:async(region,id,sha)=>{assert.equal(region,'CPUE');assert.equal(id,'201');assert.equal(sha,release);return{section:{bounds:[0,0,1,1],cells:[{x:0,z:0}],markers:[inverse]}}}};
 const args={client,region:'CPUE',release,directory,targets:{goal},matcher:Q.guideWarpMarker};
 const ok=await V.verifyGuideExitTargets(args);assert.equal(ok.exitRelease,release);assert.equal(ok.entryVerified,false);
 inverse={...inverse,arrival:[243,655]};assert.equal(await V.verifyGuideExitTargets(args),null);
 const m=Q.guideObjectiveMarker(goal,'200',[goal.goal]);assert.equal(m.referenceMapOnly,true);
 assert.equal(V.guideReferenceWalk({complete_terrain:true,bounds:[7,20,8,21],walkGridUnit:32,walkGrid:Buffer.alloc(1024,3).toString('base64'),markers:[]},32,{type:'object',key:'start',x:240,z:650},m,{portalEndpoints:true}),null);
});

test('audited partial Violet City, Pokémon Tower and Sinnoh corridors keep intermediate legs and forbid invented endpoints',async()=>{
 const V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),release='a'.repeat(64);
 const fixture=(code,region,area,unit,ids,labels,bounds,doors,first,last,blocked)=>{
  const directory={unit,names:Object.fromEntries(ids.map((id,i)=>[id,labels[i]])),groups:{[area]:ids}};
  const grid=(b,ok)=>Buffer.alloc((b[2]-b[0])*(b[3]-b[1])*unit*unit,ok?3:0).toString('base64');
  const rooms=Object.fromEntries(ids.map((id,i)=>{const b=bounds[i];return [id,{section:{bounds:b,complete_terrain:true,walkGridUnit:unit,walkGrid:grid(b,i!==blocked),cells:[{x:b[0],z:b[1],w:b[2]-b[0],h:b[3]-b[1]}],markers:[]}}]}));
  const marker=(v)=>({key:v.key,type:'object',script:2,x:v.x,z:v.z,referenceCandidate:true,referenceArea:area,referenceKind:v.kind==='trainers'?'interaction':'item',referenceTrainer:v.kind==='trainers',itemRefId:v.id,nativeItemName:v.kind==='items'?'Potion':undefined,nativeFacingMode:'fixed movement type',nativeInitialFacing:'south'});
  const desc=(v,s)=>({section:s,key:v.key,script:2,expected:v.kind==='trainers'?'interaction':'item',kind:v.kind,id:v.id,area,region});
  rooms[ids[0]].section.markers.push(marker(first));rooms[ids.at(-1)].section.markers.push(marker(last));
  for(let i=0;i<doors.length;i++){const [[key,x,z],[back,bx,bz]]=doors[i];rooms[ids[i]].section.markers.push({key,type:'warp',status:'linked',x,z,target:ids[i+1],arrival:[bx,bz]});rooms[ids[i+1]].section.markers.push({key:back,type:'warp',status:'linked',x:bx,z:bz,target:ids[i],arrival:[x,z]});}
  const client={async section(c,id,sha){assert.equal(c,code);assert.equal(sha,release);return rooms[id]}};
  const prior=desc(first,ids[0]),goal=desc(last,ids.at(-1));return {opts:{client,region:code,release,directory,targets:{prior,goal},matcher:Q.guideObjectiveMarker,areaResolver:Q.regionalAreaName},rooms,grid};
 };
 const violet=fixture('IPKE','Johto','Violet City',32,['135','73','157'],['Violet City · Gym','Violet City','Violet City · Poké Mart'],[[0,0,1,1],[14,7,16,9],[0,0,1,1]],[[['w0',15,28],['w2',479,257]],[['w10',469,257],['w0',4,11]]],{key:'o0',id:'npc:johto:violet-city:gym-leader-falkner',kind:'trainers',x:15,z:4},{key:'o4',id:'mart-egg',kind:'items',x:6,z:8},0);
 const p=await V.planGuidePortalConnection(violet.opts);assert(p?.partial);assert.deepEqual(p.rooms.map(r=>r.walkSupported),[false,true,true]);
 assert.equal(await V.planGuidePortalConnection({...violet.opts,targets:{prior:violet.opts.targets.goal,goal:violet.opts.targets.prior}}),null);
 const mid=violet.rooms['73'].section,save=mid.walkGrid;mid.walkGrid=violet.grid(mid.bounds,false);assert.equal(await V.planGuidePortalConnection(violet.opts),null);mid.walkGrid=save;
 const dest=violet.rooms['157'].section,old=dest.walkGrid;dest.walkGrid=violet.grid(dest.bounds,false);assert.equal(await V.planGuidePortalConnection(violet.opts),null);dest.walkGrid=old;
 const m=dest.markers[0];m.referenceMapOnly=true;assert.equal(await V.planGuidePortalConnection(violet.opts),null);delete m.referenceMapOnly;
 const orig=mid.markers[1].arrival;mid.markers[1].arrival=[4,12];assert.equal(await V.planGuidePortalConnection(violet.opts),null);mid.markers[1].arrival=orig;
 const tower=fixture('BPRE','Kanto','Pokémon Tower',1,['1_90','1_91','1_92'],['Pokémon Tower · 3F','Pokémon Tower · 4F','Pokémon Tower · 5F'],[[0,0,24,20],[0,0,24,20],[0,0,24,20]],[[['w1',18,10],['w1',18,10]],[['w0',4,10],['w0',4,10]]],{key:'object3',id:'escape-rope-3f-ne-of-west-stairs',kind:'items',x:0,z:6},{key:'object5',id:'nugget-5f-south-side',kind:'items',x:23,z:14},2);
 const f=await V.planGuidePortalConnection(tower.opts);assert.deepEqual(f.rooms.map(r=>r.walkSupported),[true,true,false]);assert(f.partial);
 const reverse=await V.planGuidePortalConnection({...tower.opts,targets:{prior:tower.opts.targets.goal,goal:tower.opts.targets.prior}});assert.deepEqual(reverse.rooms.map(r=>r.walkSupported),[false,true,true]);
 tower.rooms['1_92'].section.markers[0].itemRefId='unknown';assert.equal(await V.planGuidePortalConnection({...tower.opts,targets:{...tower.opts.targets,goal:{...tower.opts.targets.goal,id:'unknown'}}}),null);
 const island=fixture('CPUE','Sinnoh','Iron Island',32,['288','289','290'],['Iron Island','Iron Island · 1F','Iron Island · B1F left room'],[[3,15,4,16],[0,0,1,1],[0,0,1,1]],[[['w1',117,489],['w0',6,8]],[['w1',4,3],['w0',15,3]]],{key:'b0',id:'star-piece-exterior',kind:'items',x:113,z:495},{key:'o2',id:'protector',kind:'items',x:12,z:7},0);
 const ip=await V.planGuidePortalConnection(island.opts);assert(ip?.partial);assert.deepEqual(ip.rooms.map(r=>r.walkSupported),[false,true,true]);
 const ir=await V.planGuidePortalConnection({...island.opts,targets:{prior:island.opts.targets.goal,goal:island.opts.targets.prior}});assert.deepEqual(ir.rooms.map(r=>r.walkSupported),[true,true,false]);
 const stair=island.rooms['289'].section.markers.find(m=>m.key==='w1');stair.conditional=true;assert.equal(await V.planGuidePortalConnection(island.opts),null);delete stair.conditional;
 const eterna=fixture('CPUE','Sinnoh','Eterna City',32,['65','76','77'],['Eterna City','Eterna City · section 76','Eterna City · section 77'],[[9,16,11,18],[0,0,1,1],[0,0,1,1]],[[['w4',315,548],['w0',11,12]],[['w1',15,3],['w0',8,3]]],{key:'b4',id:'moon',kind:'items',x:347,z:517},{key:'o0',id:'recycle',kind:'items',x:12,z:8},0);
 const ep=await V.planGuidePortalConnection(eterna.opts);assert.deepEqual(ep.rooms.map(r=>r.walkSupported),[false,true,true]);assert(ep.partial);
 eterna.rooms['65'].section.markers[0].itemRefId='unreviewed';assert.equal(await V.planGuidePortalConnection({...eterna.opts,targets:{...eterna.opts.targets,prior:{...eterna.opts.targets.prior,id:'unreviewed'}}}),null);
 const chateau=fixture('CPUE','Sinnoh','Old Chateau',32,['296','295','298','299'],['Old Chateau · Dining area','Old Chateau · section 295','Old Chateau · Corridor','Old Chateau · Back west room'],[[0,0,2,1],[0,0,1,1],[0,0,2,1],[0,0,1,1]],[[['w0',19,11],['w2',9,5]],[['w3',9,2],['w0',19,5]],[['w1',4,2],['w0',4,7]]],{key:'o2',id:'big-pearl',kind:'items',x:28,z:10},{key:'o0',id:'dread-plate',kind:'items',x:3,z:3},0);
 const cp=await V.planGuidePortalConnection(chateau.opts);assert.deepEqual(cp.rooms.map(r=>r.walkSupported),[false,true,true,true]);assert(cp.partial);
 chateau.opts.directory.names['298']='wrong corridor';assert.equal(await V.planGuidePortalConnection(chateau.opts),null);
});
test('reviewed named entry floors show an approach only for the exact objective and reciprocal tile',async()=>{
 const V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),release='a'.repeat(64);
 const directory={unit:32,names:{115:'Lighthouse · 1F',220:'Lighthouse · 2F'},groups:{Lighthouse:[115,220]}};
 const door={key:'w2',type:'warp',status:'linked',x:2,z:3,target:220,arrival:[5,3],reciprocal:true},back={key:'w0',type:'warp',status:'linked',x:5,z:3,target:115,arrival:[2,3],reciprocal:true};
 const marker={key:'o0',type:'object',script:2,x:9,z:8,referenceCandidate:true,referenceKind:'interaction',referenceArea:'Glitter Lighthouse',referenceTrainer:true,nativeFacingMode:'fixed movement type',nativeInitialFacing:'south'};
 const section=markers=>({section:{bounds:[0,0,1,1],complete_terrain:true,walkGridUnit:32,walkGrid:Buffer.alloc(1024,1).toString('base64'),cells:[{x:0,z:0,w:1,h:1}],markers}});
 const rooms={115:section([door]),220:section([back,marker])},calls=[];
 const client={async section(code,id,sha){assert.equal(code,'IPKE');assert.equal(sha,release);calls.push(id);return rooms[id]}};
 const goal={section:'220',key:'o0',script:2,expected:'interaction',id:'npc:johto:glitter-lighthouse:gentleman-alfred',kind:'trainers',area:'Glitter Lighthouse',region:'Johto'};
 const opts={client,region:'IPKE',release,directory,targets:{goal,hasPrior:false},matcher:Q.guideObjectiveMarker,areaResolver:Q.regionalAreaName};
 const result=await V.planGuideEntranceConnection(opts);assert.equal(result?.from,'115');assert.equal(result?.to,'220');assert.equal(result?.back.key,'w0');assert.deepEqual(calls,['220','115']);assert(result.back.strictReciprocal);
 for(const targets of [{goal,hasPrior:true},{goal,prior:goal},{goal:{...goal,id:'another-trainer'}},{goal:{...goal,kind:'npcs'}}]){calls.length=0;assert.equal(await V.planGuideEntranceConnection({...opts,targets}),null);assert.deepEqual(calls,[]);}
 for(const name of ['Lighthouse · wrong floor','Lighthouse'])assert.equal(await V.planGuideEntranceConnection({...opts,directory:{...directory,names:{...directory.names,115:name}}}),null);
 rooms[115]=section([{...door,x:3}]);rooms[220]=section([{...back,arrival:[3,3]},marker]);
 assert.equal(await V.planGuideEntranceConnection(opts),null,'reciprocal but changed coordinates');
 rooms[115]=section([door]);rooms[220]=section([{...back,requires:['Surf']},marker]);assert.equal(await V.planGuideEntranceConnection(opts),null);
 rooms[220]=section([back,{...marker,referenceMapOnly:true}]);assert.equal(await V.planGuideEntranceConnection(opts),null);
});

test('reviewed two-room departure chooses the last objective floor and verified exit, rejecting changed doors, gates and wrong progress',async()=>{
 const V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js');
 const release='a'.repeat(64),region='IPKE',name='Johto',area='Route 32';
 const directory={unit:32,names:{169:'Route 32 · Pokémon Center 1F',36:'Route 32',99:'Union Cave'},groups:{[area]:['169','36'],'Union Cave':['99']}};
 const door={key:'w0',type:'warp',status:'linked',x:8,z:19,target:'36',arrival:[468,418]};
 const back={key:'w3',type:'warp',status:'linked',x:468,z:418,target:'169',arrival:[8,19]};
 const goal={kind:'exits',id:'handoff:johto:union-cave',directHandoff:true,region:name,area,section:'36',target:'99',exitName:'Union Cave',goal:{key:'w2',type:'warp',status:'linked',x:462,z:430,target:99,arrival:[27,43],strictReciprocal:true},reciprocal:{key:'w0',type:'warp',status:'linked',x:27,z:43,target:36,arrival:[462,430],strictReciprocal:true}};
 const marker={type:'object',key:'lure',script:'unresolved',x:1,z:18,referenceCandidate:true,referenceKind:'item',referenceArea:area,itemRefId:'lure',nativeItemName:'Lure'};
 const prior={kind:'items',id:'lure',region:name,area,section:'169',key:'lure',script:'unresolved',expected:'item'};
 const room=(bounds,markers)=>{const [x,z,x1,z1]=bounds,w=x1-x,h=z1-z;return {section:{bounds,complete_terrain:true,walkGridUnit:32,walkGrid:Buffer.alloc(w*h*1024,3).toString('base64'),cells:[{x,z,w,h}],markers}}};
 const rooms={169:room([0,0,1,1],[marker,door]),36:room([14,13,15,14],[back,goal.goal]),99:room([0,1,1,2],[goal.reciprocal])};
 const client={async section(code,id,sha){assert.equal(code,region);assert.equal(sha,release);return rooms[id]}};
 const verified=await V.verifyGuideExitTargets({client,region,release,directory,targets:{goal,prior},matcher:Q.guideWarpMarker});assert.equal(verified.exitRelease,release);
 const args={client,region,release,directory,targets:verified,matcher:Q.guideObjectiveMarker,areaResolver:Q.regionalAreaName};
 const plan=await V.planGuidePortalConnection(args);assert.equal(plan.from,'169');assert.equal(plan.to,'36');assert.equal(plan.partial,false);
 for(const targets of [{goal,prior},{...verified,exitRelease:'stale'},{...verified,prior:{...prior,id:'unreviewed'}},{...verified,goal:{...goal,referenceMapOnly:true}}])assert.equal(await V.planGuidePortalConnection({...args,targets}),null);
 for(const bad of [{requires:['Cut']},{requires:null},{requires:'unknown'},{conditional:true},{oneWay:true},{footprint:[1,1,1]}]){
  rooms[99]=room([0,1,1,2],[{...goal.reciprocal,...bad}]);assert.equal(await V.verifyGuideExitTargets({client,region,release,directory,targets:{goal,prior},matcher:Q.guideWarpMarker}),null);
  rooms[36]=room([14,13,15,14],[back,{...goal.goal,...bad}]);assert.equal(await V.planGuidePortalConnection(args),null);
  rooms[36]=room([14,13,15,14],[{...back,...bad},goal.goal]);assert.equal(await V.planGuidePortalConnection(args),null);
 }
 rooms[36]=room([14,13,15,14],[{...back,x:467},goal.goal]);rooms[169]=room([0,0,1,1],[marker,{...door,arrival:[467,418]}]);assert.equal(await V.planGuidePortalConnection(args),null);
 rooms[36]=room([14,13,15,14],[back,goal.goal]);rooms[169]=room([0,0,1,1],[marker,door]);rooms[169].section.walkGrid=Buffer.alloc(1024).toString('base64');
 const partial=await V.planGuidePortalConnection(args);assert.equal(partial.partial,true);assert.equal(partial.sourceLeg,false);assert.equal(partial.destinationLeg,true);
 rooms[36].section.walkGrid=Buffer.alloc(1024).toString('base64');assert.equal(await V.planGuidePortalConnection(args),null);
});

test('exact documented arrival uses the previous-area door without asserting player travel, rejecting stale or competing exits',async()=>{
 const V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js');
 const release='a'.repeat(64),region='IPKE',name='Johto',area='Route 33';
 const directory={unit:32,names:{99:'Union Cave · 1F',37:'Route 33'},groups:{'Union Cave':['99'],'Route 33':['37']}};
 const arrival={kind:'exits',id:'handoff:johto:route-33',directHandoff:true,region:name,area:'Union Cave',section:'99',target:'37',exitName:area,goal:{key:'w2',type:'warp',status:'linked',x:27,z:93,target:37,arrival:[467,461],strictReciprocal:true},reciprocal:{key:'w0',type:'warp',status:'linked',x:467,z:461,target:99,arrival:[27,93],strictReciprocal:true}};
 const marker={type:'object',key:'o2',script:2800,x:472,z:474,referenceCandidate:true,referenceKind:'item',referenceArea:area,itemRefId:'black',nativeItemName:'Blk Apricorn'};
 const goal={kind:'items',id:'black',region:name,area,section:'37',key:'o2',script:2800,expected:'item'};
 const room=(bounds,markers)=>{const [x,z,x1,z1]=bounds,w=x1-x,h=z1-z;return {section:{bounds,complete_terrain:true,walkGridUnit:32,walkGrid:Buffer.alloc(w*h*1024,3).toString('base64'),cells:[{x,z,w,h}],markers}}};
 const rooms={99:room([0,0,1,3],[arrival.goal]),37:room([14,14,15,15],[arrival.reciprocal,marker])};
 const client={async section(code,id,sha){assert.equal(code,region);assert.equal(sha,release);return rooms[id]}};
 const args={client,region,release,directory,targets:{arrival,goal},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,areaResolver:Q.regionalAreaName};
 const plan=await V.planGuideArrivalConnection(args);assert.equal(plan.from,'99');assert.equal(plan.to,'37');assert.equal(plan.fromArea,'Union Cave');assert.equal(plan.back.key,'w0');
 for(const targets of [{arrival,goal,prior:goal},{arrival:{...arrival,referenceMapOnly:true},goal},{arrival,goal:{...goal,id:'wrong'}}])assert.equal(await V.planGuideArrivalConnection({...args,targets}),null);
 for(const bad of [{requires:['Surf']},{requires:null},{conditional:true},{oneWay:true},{arrival:[0,0]},{footprint:[2,1]}]){
  rooms[99]=room([0,0,1,3],[{...arrival.goal,...bad}]);assert.equal(await V.planGuideArrivalConnection(args),null);
  rooms[99]=room([0,0,1,3],[arrival.goal]);rooms[37]=room([14,14,15,15],[{...arrival.reciprocal,...bad},marker]);assert.equal(await V.planGuideArrivalConnection(args),null);
 }
 rooms[37]=room([14,14,15,15],[arrival.reciprocal,{...arrival.reciprocal,key:'other'},marker]);assert.equal(await V.planGuideArrivalConnection(args),null);
 rooms[37]=room([14,14,15,15],[arrival.reciprocal,marker]);rooms[37].section.walkGrid=Buffer.alloc(1024).toString('base64');assert.equal(await V.planGuideArrivalConnection(args),null);
});


test('reviewed map display defaults open exact original areas without guessing current floors',()=>{
 const examples=[
 ['Kanto','Mt. Moon','1_1','Mt. Moon','Mt. Moon · 1F'],
 ['Kanto',"Diglett's Cave",'1_37','Diglett’s Cave','Diglett’s Cave · B1F'],
 ['Kanto','Celadon Gym','10_16','Celadon City','Celadon City · Gym'],
 ['Johto','Union Cave','99','Union Cave','Union Cave · 1F'],
 ['Hoenn','Weather Institute','32_0','Route 119','Route 119 · Weather Institute 1F'],
 ['Hoenn','Altering Cave (Hoenn)','24_106','Altering Cave','Altering Cave · section 24_106'],
 ['Sinnoh','Lost Tower','357','Route 209','Route 209 · Lost Tower 1F'],
 ['Sinnoh','Galactic Warehouse','143','Veilstone City','Veilstone City · Galactic warehouse']
 ];
 for(const [region,name,id,group,label] of examples){
  const names={[id]:label,alternate:group+' · Other floor'},groups={[group]:[id,'alternate']},target={name};
  assert.equal(resolvePlace(names,target,release,region,groups),id,name);
  assert.equal(resolvePlace(names,target,release,region,{...groups,Other:[id]}),null);
  assert.equal(resolvePlace(names,target,release,region,{[group]:[id,id,'alternate']}),null);
  assert.equal(resolvePlace({...names,[id]:group+' · Stale'},target,release,region,groups),null);
  assert.equal(resolvePlace({...names,duplicate:label},target,release,region,groups),null);
  assert.equal(resolvePlace(names,target,release,region,{}),null);
  // Explicit search hits still choose the exact requested floor.
  assert.equal(resolvePlace(names,{name:names.alternate,id:'alternate',release},release,region,groups),'alternate');
 }
 const variantNames={a:'Shoal Cave · Low tide entrance',b:'Shoal Cave · High tide entrance'};
 assert.equal(resolvePlace(variantNames,{name:'Shoal Cave'},release,'Hoenn',{'Shoal Cave':['a','b']}),null);
 const rows=placeRows('Hoenn',{'24_106':'Altering Cave · section 24_106'});
 assert.equal(searchPlaces(rows,'Altering Cave Hoenn')[0].id,'24_106');
});


test('split reference surfaces have clear directional labels while only detailed Saffron defaults',()=>{
 const pairs=[
 ['Kanto','Route 21','3_39','3_40','Pallet side','Cinnabar side'],
 ['Kanto','Saffron City','3_10','3_11','Detailed city map','Regional outline'],
 ['Sinnoh','Route 204','345','346','South of Ravaged Path','North of Ravaged Path'],
 ['Sinnoh','Route 205','347','349','Floaroma side','Eterna side'],
 ['Sinnoh','Route 211','365','366','West of Mt. Coronet','East of Mt. Coronet'],
 ['Sinnoh','Route 210','362','363','South section','North section'],
 ['Sinnoh','Route 212','367','371','Hearthome side','Pastoria side']
 ];
 for(const [region,name,a,b,first,second] of pairs){
  const names={[a]:name,[b]:name},groups={[name]:[a,b]};
  assert.deepEqual(placeRows(region,names).map(r=>r.display).sort(),[name+' · '+first,name+' · '+second].sort());
  assert.equal(resolvePlace(names,{name},release,region,groups),name==='Saffron City'?a:null);
  assert.equal(resolvePlace(names,{name:name+' · '+first},release,region,groups),a);
  assert.equal(resolvePlace(names,{name:name+' · '+second},release,region,groups),b);
  assert.equal(resolvePlace({...names,extra:name},{name:name+' · '+first},release,region,groups),null);
  assert.equal(resolvePlace(names,{name:name+' · '+first},release,region,{...groups,Other:[a]}),null);
  assert.equal(placeRows(region,{[a]:name})[0].display,undefined);
 }
 const names={'345':'Route 204','346':'Route 204'};
 assert.equal(searchPlaces(placeRows('Sinnoh',names),'Route 204 north')[0].id,'346');
});


test('nine entrance display defaults keep original section identity and reject stale labels',()=>{
 const cases=[
 [
  "Kanto",
  "Mt. Ember",
  "1_97",
  "Mt. Ember",
  "Mt. Ember · section 1_97",
  "Mt. Ember · Exterior"
 ],
 [
  "Johto",
  "Frontier Access",
  "411",
  "Frontier Access",
  "Frontier Access · section 411",
  "Frontier Access · Main area"
 ],
 [
  "Johto",
  "Global Terminal",
  "207",
  "Global Terminal",
  "Global Terminal 1F",
  "Global Terminal · 1F"
 ],
 [
  "Johto",
  "Goldenrod Tunnel",
  "118",
  "Goldenrod Tunnel",
  "Goldenrod Tunnel 1F",
  "Goldenrod Tunnel · 1F"
 ],
 [
  "Johto",
  "Team Rocket HQ",
  "247",
  "Team Rocket HQ",
  "Team Rocket HQ · section 247",
  "Team Rocket HQ · Entrance floor"
 ],
 [
  "Johto",
  "Whirl Islands",
  "121",
  "Whirl Islands",
  "Whirl Islands · 1F",
  "Whirl Islands · 1F"
 ],
 [
  "Hoenn",
  "Trainer Hill",
  "26_60",
  "Trainer Hill",
  "Trainer Hill · section 26_60",
  "Trainer Hill · Lobby"
 ],
 [
  "Sinnoh",
  "Distortion World",
  "573",
  "Distortion World",
  "Distortion World · 1F",
  "Distortion World · 1F"
 ],
 [
  "Sinnoh",
  "Pokémon Mansion",
  "368",
  "Pokémon Mansion",
  "Pokémon Mansion · section 368",
  "Pokémon Mansion · Main floor"
 ]
];
 for(const [region,name,id,group,label,display] of cases){
  const names={[id]:label,other:group+' · Other room'},groups={[group]:[id,'other']};
  assert.equal(resolvePlace(names,{name},release,region,groups),id,name);
  assert.equal(resolvePlace(names,{name:display},release,region,groups),id,display);
  assert.equal(resolvePlace(names,{name:names.other,id:'other',release},release,region,groups),'other');
  assert.equal(resolvePlace({...names,[id]:'Stale room'},{name},release,region,groups),null);
  assert.equal(resolvePlace(names,{name},release,region,{...groups,Unexpected:[id]}),null);
  assert.equal(resolvePlace({...names,duplicate:label},{name},release,region,groups),null);
  const row=placeRows(region,names).find(r=>r.id===id);
  assert.equal(row.display||row.name,display);
  assert.equal(row.name,label);
  assert.equal(searchPlaces(placeRows(region,names),display)[0].id,id);
  if(display!==label){
   if(display.replace(' · ',' ')!==label)assert.equal(resolvePlace(names,{name:display},release,region,{...groups,Unexpected:[id]}),null);
   assert.equal(placeRows(region,{...names,duplicate:label}).find(r=>r.id===id).display,undefined);
  }
 }
});


test("five additional source-backed entry views select exact maps without inferring access",()=>{
 const cases=[["Hoenn", "Artisan Cave", "24_99", "Artisan Cave", "Artisan Cave · B1F", "Artisan Cave · B1F entrance"], ["Johto", "Mt. Mortar", "119", "Mt. Mortar", "Mt. Mortar · section 119", "Mt. Mortar · Entrance floor"], ["Johto", "Battle Frontier", "272", "Battle Frontier", "Battle Frontier · section 272", "Battle Frontier · Outdoor plaza"], ["Sinnoh", "Battle Frontier", "559", "Battle Frontier", "Battle Frontier · section 559", "Battle Frontier · Outdoor plaza"], ["Sinnoh", "Solaceon Ruins", "226", "Solaceon Ruins", "Solaceon Ruins · section 226", "Solaceon Ruins · Main entrance"]];
 for(const [region,name,id,group,label,display] of cases){
  const names={[id]:label,other:group+" · Other room"},groups={[group]:[id,"other"]};
  assert.equal(resolvePlace(names,{name},release,region,groups),id);
  assert.equal(resolvePlace(names,{name:display},release,region,groups),id);
  assert.equal(resolvePlace({...names,[id]:"Stale label"},{name},release,region,groups),null);
  assert.equal(resolvePlace({...names,duplicate:label},{name},release,region,groups),null);
  assert.equal(resolvePlace(names,{name},release,region,{...groups,Other:[id]}),null);
  assert.equal(resolvePlace(names,{name},release,region,{[group]:[id,id,"other"]}),null);
  assert.equal(resolvePlace(names,{name:names.other,id:"other",release},release,region,groups),"other");
  assert.equal(placeRows(region,names).find(r=>r.id===id).display,display);
  assert.equal(searchPlaces(placeRows(region,names),display)[0].id,id);
 }
});


test("reviewed normal maps, named story variants and reception views remain separate",()=>{
 const cases=[["Hoenn", "Battle Frontier", "26_4", "Battle Frontier", "Battle Frontier · section 26_4", "Battle Frontier · West plaza (entrance)"], ["Hoenn", "Battle Frontier East", "26_14", "Battle Frontier", "Battle Frontier · section 26_14", "Battle Frontier · East plaza"], ["Hoenn", "Safari Zone", "26_3", "Safari Zone", "Safari Zone · South", "Safari Zone · South entrance"], ["Hoenn", "Sealed Chamber", "24_71", "Sealed Chamber", "Sealed Chamber · section 24_71", "Sealed Chamber · Outer room"], ["Hoenn", "Sealed Chamber Inner", "24_72", "Sealed Chamber", "Sealed Chamber · section 24_72", "Sealed Chamber · Inner room"], ["Johto", "National Park", "96", "National Park", "National Park · section 96", "National Park · Regular park reference"], ["Johto", "National Park Contest", "487", "National Park", "National Park · section 487", "National Park · Contest reference"], ["Johto", "National Park Unused", "488", "National Park", "National Park · section 488", "National Park · Unused original variant"], ["Johto", "Pokéathlon Dome", "280", "Pokéathlon Dome", "Pokéathlon Dome · section 280", "Pokéathlon Dome · Exterior"], ["Johto", "Pokéathlon Dome 1F", "281", "Pokéathlon Dome", "Pokéathlon Dome · section 281", "Pokéathlon Dome · 1F"], ["Johto", "Pokéathlon Dome 2F", "282", "Pokéathlon Dome", "Pokéathlon Dome · section 282", "Pokéathlon Dome · 2F"], ["Sinnoh", "Lake Verity", "312", "Lake Verity", "Lake Verity · section 312", "Lake Verity · Regular reference"], ["Sinnoh", "Lake Verity Low Water", "311", "Lake Verity", "Lake Verity · section 311", "Lake Verity · Low-water reference"], ["Sinnoh", "Lake Valor", "315", "Lake Valor", "Lake Valor · section 315", "Lake Valor · Regular reference"], ["Sinnoh", "Lake Valor Drained", "314", "Lake Valor", "Lake Valor · section 314", "Lake Valor · Drained reference"], ["Sinnoh", "Lake Acuity", "318", "Lake Acuity", "Lake Acuity · section 318", "Lake Acuity · Regular reference"], ["Sinnoh", "Lake Acuity Low Water", "317", "Lake Acuity", "Lake Acuity · section 317", "Lake Acuity · Low-water reference"], ["Sinnoh", "Spear Pillar", "220", "Spear Pillar", "Spear Pillar · section 220", "Spear Pillar · Story reference"], ["Sinnoh", "Spear Pillar Distorted", "221", "Spear Pillar", "Spear Pillar · section 221", "Spear Pillar · Distorted reference"], ["Sinnoh", "Pal Park", "393", "Pal Park", "Pal Park · section 393", "Pal Park · Reception lobby"], ["Sinnoh", "Pal Park Field", "251", "Pal Park", "Pal Park · section 251", "Pal Park · Outdoor field"]];
 for(const [region,name,id,group,label,display] of cases){
  const names={[id]:label,other:group+" · Other reference"},groups={[group]:[id,"other"]};
  assert.equal(resolvePlace(names,{name},release,region,groups),id);
  assert.equal(resolvePlace(names,{name:display},release,region,groups),id);
  assert.equal(resolvePlace({...names,[id]:"Stale label"},{name},release,region,groups),null);
  assert.equal(resolvePlace({...names,duplicate:label},{name},release,region,groups),null);
  assert.equal(resolvePlace(names,{name},release,region,{...groups,Other:[id]}),null);
  assert.equal(resolvePlace(names,{name},release,region,{[group]:[id,id,"other"]}),null);
  assert.equal(placeRows(region,names).find(r=>r.id===id).display,display);
  assert.equal(searchPlaces(placeRows(region,names),display)[0].id,id);
 }
 const variants={"312":"Lake Verity · section 312","311":"Lake Verity · section 311"},g={"Lake Verity":[311,312]};
 assert.equal(resolvePlace(variants,{name:"Lake Verity"},release,"Sinnoh",g),"312");
 assert.equal(resolvePlace(variants,{name:"Lake Verity · Low-water reference"},release,"Sinnoh",g),"311");
 assert.equal(resolvePlace(variants,{name:variants[311],id:"311",release},release,"Sinnoh",g),"311");
 assert.equal(resolvePlace({"539":"Pokémon League · section 539"},{name:"Pokémon League Reception Gate"},release,"Johto",{"Pokémon League":[539]}),null);
});


test('source-backed fixed-facing actors and seven arrival targets use exact source context and local tile checks',async()=>{
 const fs=require('node:fs'),path=require('node:path'),V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs'),C=require('../v5-challenge.js');
 const read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 const all=fs.readdirSync(path.join(__dirname,'../routes')).filter(x=>x.endsWith('.json')).map(x=>require('../routes/'+x));
 const cases=[{"region":"Sinnoh","fromArea":"Route 203","area":"Oreburgh Gate","kind":"items","id":"rock-smash","exitId":"handoff:sinnoh:oreburgh-gate","from":"344","to":"258","fromLabel":"Route 203","toLabel":"Oreburgh Gate · 1F","aBounds":[6,23,8,24],"bBounds":[0,0,1,1],"key":"o10","movement":15,"facing":"south"},{"region":"Sinnoh","fromArea":"Oreburgh Gate","area":"Route 203","kind":"trainers","id":"npc:sinnoh:route-203:sebastian","exitId":"handoff:sinnoh:route-203","from":"258","to":"344","fromLabel":"Oreburgh Gate · 1F","toLabel":"Route 203","aBounds":[0,0,1,1],"bBounds":[6,23,8,24],"key":"o0","movement":16,"facing":"west"},{"region":"Sinnoh","fromArea":"Oreburgh Gate","area":"Route 203","kind":"trainers","id":"npc:sinnoh:route-203:madeline","exitId":"handoff:sinnoh:route-203","from":"258","to":"344","fromLabel":"Oreburgh Gate · 1F","toLabel":"Route 203","aBounds":[0,0,1,1],"bBounds":[6,23,8,24],"key":"o4","movement":15,"facing":"south"},{"region":"Sinnoh","fromArea":"Oreburgh City","area":"Oreburgh Gate","kind":"trainers","id":"npc:sinnoh:oreburgh-gate:curtis","exitId":"handoff:sinnoh:oreburgh-gate","from":"45","to":"258","fromLabel":"Oreburgh City","toLabel":"Oreburgh Gate · 1F","aBounds":[8,23,10,25],"bBounds":[0,0,1,1],"key":"o1","movement":14,"facing":"north"},{"region":"Sinnoh","fromArea":"Oreburgh City","area":"Oreburgh Gate","kind":"trainers","id":"npc:sinnoh:oreburgh-gate:diana","exitId":"handoff:sinnoh:oreburgh-gate","from":"45","to":"258","fromLabel":"Oreburgh City","toLabel":"Oreburgh Gate · 1F","aBounds":[8,23,10,25],"bBounds":[0,0,1,1],"key":"o0","movement":15,"facing":"south"},{"region":"Kanto","fromArea":"Cinnabar Island","area":"Pokémon Mansion","kind":"items","id":"escape-rope-1","exitId":"handoff:kanto:pokemon-mansion","from":"3_8","to":"1_59","fromLabel":"Cinnabar Island","toLabel":"Pokémon Mansion · 1F","aBounds":[0,0,24,20],"bBounds":[0,0,38,35],"key":"object2","movement":8},{"region":"Kanto","fromArea":"Cinnabar Island","area":"Pokémon Mansion","kind":"items","id":"moon-stone-3","exitId":"handoff:kanto:pokemon-mansion","from":"3_8","to":"1_59","fromLabel":"Cinnabar Island","toLabel":"Pokémon Mansion · 1F","aBounds":[0,0,24,20],"bBounds":[0,0,38,35],"key":"background1"}];
 for(const t of cases){
  const region=V.codes[t.region],unit=region==='BPRE'?1:32,source=read(t.fromArea,t.region),dest=read(t.area,t.region),arrival=Q.guideObjectiveDescriptor(source,JSON.stringify([source.routeId,'exits',t.exitId])),goal=Q.guideObjectiveDescriptor(dest,JSON.stringify([dest.routeId,t.kind,t.id]));
  const raw=(region==='CPUE'?R.regionalActorRecords:R.regionalRecords).find(r=>r.code===region&&r.section===t.to&&r.key===t.key);assert(raw&&goal&&arrival,t.id);
  const mark=(extra={})=>R.regionalMarkerAnnotation(region,t.to,{...raw,...(region==='CPUE'?{movement:t.movement,nativeRecordedFacing:t.facing}:{nativeItemName:raw.originalName||raw.name}),...extra});
  const marker=mark();if(region==='CPUE'){assert.equal(marker.nativeFacingMode,'fixed movement type');assert.equal(marker.nativeInitialFacing,t.facing);}
  const directory={unit,names:{[t.from]:t.fromLabel,[t.to]:t.toLabel},groups:{[t.fromArea]:[t.from],[t.area]:[t.to]}};
  const room=(bounds,markers)=>{const [x,z,x1,z1]=bounds,w=x1-x,h=z1-z;return {section:{bounds,complete_terrain:true,walkGridUnit:unit,walkGrid:Buffer.alloc(w*h*unit*unit,3).toString('base64'),cells:[{x,z,w,h}],markers}}};
  const rooms={[t.from]:room(t.aBounds,[arrival.goal]),[t.to]:room(t.bBounds,[arrival.reciprocal,marker])};
  const args={client:{async section(_,id){return rooms[id]}},region,release,directory,targets:{arrival,goal},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,areaResolver:Q.regionalAreaName};
  let plan=await V.planGuideArrivalConnection(args);assert.equal(plan?.to,t.to,t.id);assert.equal(plan?.from,t.from,t.id);
  const src=all.find(r=>r.id===source.routeId),dst=all.find(r=>r.id===dest.routeId),key=JSON.stringify([src.id,'exits',arrival.id]);
  assert.equal(C.guideMapArrivalHint({id:'test',startedAt:0},src,dst,key,1)?.key,key);
  rooms[t.to]=room(t.bBounds,[{...arrival.reciprocal,conditional:true},marker]);assert.equal(await V.planGuideArrivalConnection(args),null);
  if(region==='CPUE'){
   for(const extra of [{movement:3},{movement:String(t.movement)},{nativeRecordedFacing:'unknown'},{nativeInitialFacing:'north'},{nativeFacingMode:'moving'}]){
    const stale=mark(extra);
    assert.notEqual(stale.nativeFacingMode,'fixed movement type');
    rooms[t.to]=room(t.bBounds,[arrival.reciprocal,stale]);assert.equal(await V.planGuideArrivalConnection(args),null,t.id);
   }
   // A different original game must not inherit Platinum numeric semantics.
   assert.equal(R.regionalMarkerAnnotation('IPKE',t.to,{...raw,movement:t.movement,nativeRecordedFacing:t.facing}).nativeInitialFacing,undefined);
  }
 }
});

test('five Sinnoh opening and return objectives can show original-room entrance walks with exact fixed-facing NPCs',async()=>{
 const fs=require('node:fs'),path=require('node:path'),V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs');
 const read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 for(const [area,id,from,to,label,key,movement,facing,bounds,doorKey,doorX,doorZ,backX,backZ] of [
  ['Sandgem Town','rowan-dex','418','422','Sandgem Town · Pokémon Research Lab','o0',15,'south',[5,26,6,27],'w2',168,842,7,15],
  ['Sandgem Town','rowan-return','418','422','Sandgem Town · Pokémon Research Lab','o0',15,'south',[5,26,6,27],'w2',168,842,7,15],
  ['Sandgem Town','oak-national','418','422','Sandgem Town · Pokémon Research Lab','o4',14,'north',[5,26,6,27],'w2',168,842,7,15],
  ['Twinleaf Town','journal','411','414','Twinleaf Town · Player’s house 1F','o0',14,'north',[3,27,4,28],'w1',116,885,6,10],
  ['Twinleaf Town','running-shoes','411','414','Twinleaf Town · Player’s house 1F','o0',14,'north',[3,27,4,28],'w1',116,885,6,10]
 ]){
  const ref=read(area,'Sinnoh'),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',id])),raw=R.regionalActorRecords.find(r=>r.code==='CPUE'&&r.section===to&&r.key===key);assert(raw&&goal);
  const native={...raw,movement,nativeRecordedFacing:facing},marker=R.regionalMarkerAnnotation('CPUE',to,native);
  assert.equal(marker.nativeInitialFacing,facing);assert.equal(marker.nativeFacingMode,'fixed movement type');
  const door={type:'warp',key:doorKey,status:'linked',reciprocal:true,x:doorX,z:doorZ,target:Number(to),arrival:[backX,backZ]},back={type:'warp',key:'w0',status:'linked',reciprocal:true,x:backX,z:backZ,target:Number(from),arrival:[doorX,doorZ]};
  const room=(b,markers)=>{const [x,z,x1,z1]=b,w=x1-x,h=z1-z;return {section:{bounds:b,complete_terrain:true,walkGridUnit:32,walkGrid:Buffer.alloc(w*h*1024,3).toString('base64'),cells:[{x,z,w,h}],markers}}};
  const rooms={[from]:room(bounds,[door]),[to]:room([0,0,1,1],[back,marker])},directory={unit:32,names:{[from]:area,[to]:label},groups:{[area]:[from,to]}};
  const args={client:{async section(_,id){return rooms[id]}},region:'CPUE',release,directory,targets:{goal},matcher:Q.guideObjectiveMarker,areaResolver:Q.regionalAreaName};
  const plan=await V.planGuideEntranceConnection(args);assert.equal(plan?.to,to,id);assert.equal(plan?.back.key,'w0');
  assert.equal(await V.planGuideEntranceConnection({...args,targets:{goal,hasPrior:true}}),null);
  rooms[to]=room([0,0,1,1],[back,R.regionalMarkerAnnotation('CPUE',to,{...native,movement:3})]);assert.equal(await V.planGuideEntranceConnection(args),null,id);
  rooms[to]=room([0,0,1,1],[{...back,requires:['Surf']},marker]);assert.equal(await V.planGuideEntranceConnection(args),null,id);
 }
});

test('Johto and GBA fixed-look source evidence opens five room approaches and three arrival legs without guessing',async()=>{
 const fs=require('node:fs'),path=require('node:path'),V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs'),C=require('../v5-challenge.js');
 const read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 const routeRows=fs.readdirSync(path.join(__dirname,'../routes')).filter(x=>x.endsWith('.json')).map(x=>require('../routes/'+x));
 const room=(bounds,markers,unit)=>{const [x,z,x1,z1]=bounds,w=x1-x,h=z1-z;return {section:{bounds,complete_terrain:true,walkGridUnit:unit,walkGrid:Buffer.alloc(w*h*unit*unit,3).toString('base64'),cells:[{x,z,w,h}],markers}}};
 const cases=[
 ['Hoenn','Littleroot Town','rival-balls','0_9','1_4','Littleroot Town · Professor Birch’s lab',[0,0,20,20],[0,0,13,13],'object2',8,undefined,'south','w2',7,16,6,12],
 ['Johto','Azalea Town','fast-ball','74','164','Azalea Town · Kurt’s house',[12,14,14,15],[0,0,1,1],'o0',15,'south','south','w6',399,454,4,9],
 ['Johto','Ecruteak City','surf','78','86','Ecruteak City · section 86',[11,4,13,6],[0,0,1,1],'o2',14,'north','north','w4',397,173,7,17],
 ['Johto','Route 32','rod','36','169','Route 32 · Pokémon Center 1F',[14,9,15,14],[0,0,1,1],'o4',15,'south','south','w3',468,418,8,19],
 ['Johto','Route 39','natural','43','214','Route 39 · Moomoo Farm house',[8,5,9,7],[0,0,1,1],'o1',16,'west','west','w0',265,164,6,10]];
 for(const [region,area,id,from,to,label,aBounds,bBounds,key,movement,recorded,facing,doorKey,x,z,bx,bz] of cases){
  const code=V.codes[region],unit=region==='Hoenn'?1:32,ref=read(area,region),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',id]));
  const raw=R.regionalActorRecords.find(r=>r.code===code&&r.section===to&&r.key===key);assert(raw&&goal,id);
  const native={...raw,movement,...(recorded?{nativeRecordedFacing:recorded}:{})};
  const marker=R.regionalMarkerAnnotation(code,to,native);assert.equal(marker.nativeInitialFacing,facing,id);assert.equal(marker.nativeFacingMode,'fixed movement type');
  const door={type:'warp',key:doorKey,status:'linked',x,z,target:to,arrival:[bx,bz]},back={type:'warp',key:'w0',status:'linked',x:bx,z:bz,target:from,arrival:[x,z]};
  const rooms={[from]:room(aBounds,[door],unit),[to]:room(bBounds,[back,marker],unit)},directory={unit,names:{[from]:area,[to]:label},groups:{[area]:[from,to]}};
  const args={client:{async section(_,id){return rooms[id]}},region:code,release,directory,targets:{goal},matcher:Q.guideObjectiveMarker,areaResolver:Q.regionalAreaName};
  assert.equal((await V.planGuideEntranceConnection(args))?.to,to,id);
  for(const stale of [{movement:3},{movement:String(movement)},{nativeRecordedFacing:'unreviewed'},{nativeInitialFacing:'west'},{nativeFacingMode:'moving'}]){
   const m=R.regionalMarkerAnnotation(code,to,{...native,...stale});assert.notEqual(m.nativeFacingMode,'fixed movement type');
   rooms[to]=room(bBounds,[back,m],unit);if(stale.nativeInitialFacing===undefined)assert.equal(await V.planGuideEntranceConnection(args),null,id);
  }
 }
 const arrivals=[
 ['Route 33','Union Cave','trainers','npc:johto:union-cave:bill','handoff:johto:union-cave','37','99','Route 33','Union Cave · 1F',[14,14,15,15],[0,0,1,3],'o2',17,'east'],
 ['Route 32','Union Cave','trainers','npc:johto:union-cave:daniel','handoff:johto:union-cave','36','99','Route 32','Union Cave · 1F',[14,9,15,14],[0,0,1,3],'o0',17,'east'],
 ['Azalea Town','Ilex Forest','items','cut','handoff:johto:ilex-forest','100','117','Azalea Town · Ilex Forest gatehouse','Ilex Forest · section 117',[0,0,1,1],[0,0,2,3],'o4',14,'north']];
 for(const [fromArea,area,kind,id,exitId,from,to,fromLabel,toLabel,aBounds,bBounds,key,movement,facing] of arrivals){
  const source=read(fromArea,'Johto'),dest=read(area,'Johto'),arrival=Q.guideObjectiveDescriptor(source,JSON.stringify([source.routeId,'exits',exitId])),goal=Q.guideObjectiveDescriptor(dest,JSON.stringify([dest.routeId,kind,id]));
  const raw=R.regionalActorRecords.find(r=>r.code==='IPKE'&&r.section===to&&r.key===key);assert(raw&&arrival&&goal,id);
  const marker=R.regionalMarkerAnnotation('IPKE',to,{...raw,movement,nativeRecordedFacing:facing});
  // Ilex is the post-puzzle reward. Its exact source entrance supplies
  // a map cue, never an inferred walking path to moving birds or reward.
  const door=id==='cut'?{...arrival.goal,reciprocal:true,target_warp:0}:arrival.goal,back=id==='cut'?{...arrival.reciprocal,reciprocal:true,target_warp:1}:arrival.reciprocal;
  const directory={unit:32,names:{[from]:fromLabel,[to]:toLabel},groups:{[fromArea]:[from],[area]:[to]}},rooms={[from]:room(aBounds,[door],32),[to]:room(bBounds,[back,marker],32)};
  const args={client:{async section(_,id){return rooms[id]}},region:'IPKE',release,directory,targets:{arrival,goal},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,areaResolver:Q.regionalAreaName};
  const journey=await V.planGuideArrivalConnection(args);assert.equal(journey?.to,to,id);
  if(id==='cut'){assert.equal(journey.johtoIlexPuzzle,true);assert.equal(journey.destinationLeg,false);}
  const src=routeRows.find(r=>r.id===source.routeId),dst=routeRows.find(r=>r.id===dest.routeId),hint=JSON.stringify([src.id,'exits',arrival.id]);assert.equal(C.guideMapArrivalHint({id:'test',startedAt:0},src,dst,hint,1)?.key,hint);
  rooms[to]=room(bBounds,[back,R.regionalMarkerAnnotation('IPKE',to,{...raw,movement,nativeRecordedFacing:'unknown'})],32);assert.equal(await V.planGuideArrivalConnection(args),null,id);
  rooms[to]=room(bBounds,[{...back,conditional:true},marker],32);assert.equal(await V.planGuideArrivalConnection(args),null,id);
 }
});

test('Kanto and Sinnoh consecutive League paths preserve exact doors and leave scripted lifts unpainted',async()=>{
 const V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs'),fs=require('node:fs'),path=require('node:path');
 const lookup=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 for(const [region,code,area,group,unit,sections,labels,opponents,doors,liftZ] of [
  ['Kanto','BPRE','Indigo Plateau','Pokémon League',1,['1_75','1_76','1_77','1_78','1_79'],['Lorelei’s room','Bruno’s room','Agatha’s room','Lance’s room','Champion’s room'],['elite-four-lorelei-area','elite-four-bruno-area','elite-four-agatha-area','elite-four-lance-area','champion-gary-area'],[[[6,2],[6,12]],[[6,2],[6,12]],[[6,2],[23,13]],[[6,5],[6,19]]],null],
  ['Sinnoh','CPUE','Pokémon League','Pokémon League',32,['177','178','179','180','181','182','183','184','185'],['Aaron room','Elevator to Bertha','Bertha room','Elevator to Flint','Flint room','Elevator to Lucian','Lucian room','Elevator to Champion','Champion room'],['elite-four-aaron','elite-four-bertha','elite-four-flint','elite-four-lucian','champion-cynthia'],[[[8,2],[4,15]],[[4,2],[8,11]],[[8,2],[4,15]],[[4,2],[8,11]],[[8,2],[4,15]],[[4,2],[8,11]],[[8,2],[4,23]],[[4,2],[8,18]]],[11,11,11,19]]
 ]){
  const ref=lookup(area,region),ids=opponents.map(x=>'npc:'+ref.routeId+':'+x),descriptors=ids.map(id=>Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'trainers',id])));
  assert(descriptors.every(Boolean));
  const directory={unit,names:Object.fromEntries(sections.map((s,i)=>[s,'Pokémon League · '+labels[i]])),groups:{[group]:sections}};
  const edgeKey=unit===1?'w1':'w0',backKey=unit===1?'w0':'w1',size=unit===1?32:1;
  const make=()=>Object.fromEntries(sections.map((s,i)=>{
   const markers=[],prev=doors[i-1],next=doors[i];
   if(prev)markers.push({type:'warp',status:'linked',key:backKey,x:prev[1][0],z:prev[1][1],target:sections[i-1],arrival:prev[0]});
   if(next)markers.push({type:'warp',status:'linked',key:edgeKey,x:next[0][0],z:next[0][1],target:sections[i+1],arrival:next[1]});
   const d=descriptors.find(d=>d.section===s);
   if(d){const row=R.regionalActorRecords.find(x=>x.code===code&&x.section===s&&x.key===d.key&&x.trainerId===d.id);assert(row);markers.push(R.regionalMarkerAnnotation(code,s,{...row,nativeFacingMode:'fixed movement type',nativeInitialFacing:'south'}))}
   if(liftZ&&i%2===1)markers.push({type:'coordinate',key:'c0',x:4,z:liftZ[(i-1)/2],width:1,length:1,script:3,variable:16384,value:0});
   return [s,{bounds:[0,0,size,size],complete_terrain:true,cells:[{x:0,z:0,w:size,h:size}],walkGridUnit:unit,walkGrid:Buffer.alloc(1024,liftZ&&i%2===1?0:3).toString('base64'),markers}];
  }));
  for(let i=1;i<descriptors.length;i++){
   const prior=descriptors[i-1],goal=descriptors[i],rooms=make(),opts={client:{async section(_,s){return{section:rooms[s]}}},region:code,release,directory,targets:{prior,goal},matcher:Q.guideObjectiveMarker,areaResolver:Q.regionalAreaName};
   const plan=await V.planGuidePortalConnection(opts);assert(plan,prior.id);assert(plan.sourceLeg&&plan.destinationLeg);
   if(liftZ){assert.equal(plan.partial,true);assert.deepEqual(plan.rooms.map(r=>[r.section,r.walkSupported,!!r.lift]),[[prior.section,true,false],[sections[i*2-1],false,true],[goal.section,true,false]])}
   else assert.equal(plan.partial,false);
   assert.equal(await V.planGuidePortalConnection({...opts,targets:{prior:goal,goal:prior}}),null);
   if(liftZ){const lift=rooms[sections[i*2-1]],trigger=lift.markers.find(m=>m.key==='c0');trigger.script=4;assert.equal(await V.planGuidePortalConnection(opts),null);trigger.script=3;lift.markers.push({...trigger});assert.equal(await V.planGuidePortalConnection(opts),null);lift.markers.pop()}
   const door=rooms[prior.section].markers.find(m=>m.key===edgeKey);door.conditional=true;assert.equal(await V.planGuidePortalConnection(opts),null);delete door.conditional;
   const back=rooms[goal.section].markers.find(m=>m.key===backKey);back.x++;assert.equal(await V.planGuidePortalConnection(opts),null);back.x--;
   rooms[goal.section].walkGrid=Buffer.alloc(1024).toString('base64');
   const partial=await V.planGuidePortalConnection(opts);
   if(liftZ)assert.equal(partial,null);else {assert.equal(partial?.partial,true);assert.equal(partial.destinationLeg,false)}
  }
 }
});

test('Kanto and Sinnoh League map prior uses only a replay-validated current attempt, never a previous loss',()=>{
 const L=require('../v5-league-attempts.js');
 for(const file of ['kanto-indigo-plateau','sinnoh-pokemon-league']){
  const route=require('../routes/'+file+'.json'),d=L.definition(route),run={id:'league-reference-test',startedAt:1000},now=2000,key=id=>JSON.stringify([route.id,'trainers',id]);
  let h=L.apply([],run,route,{kind:'start',eventId:'start',at:1001,note:'started',confirmed:true,rosterConfirmed:true},now);
  const ordered=[...d.elite,d.champion];assert.equal(L.guideReferencePrior(h,run,route,ordered[0],now),null);
  h=L.apply(h,run,route,{kind:'victory',eventId:'win',opponent:ordered[0],at:1002,note:'won',confirmed:true},now);
  assert.equal(L.guideReferencePrior(h,run,route,ordered[1],now),key(ordered[0]));
  assert.equal(L.guideReferencePrior(h,run,route,ordered[2],now),null);
  assert.equal(L.guideReferencePrior(h,{...run,id:'other'},route,ordered[1],now),null);
  h=L.apply(h,run,route,{kind:'loss',eventId:'loss',opponent:ordered[1],at:1003,note:'lost',confirmed:true},now);
  assert.equal(L.guideReferencePrior(h,run,route,ordered[1],now),null);
  h=L.apply(h,run,route,{kind:'start',eventId:'restart',at:1004,note:'restarted',confirmed:true,rosterConfirmed:true},now);
  for(let i=0;i<ordered.length;i++){
   assert.equal(L.guideReferencePrior(h,run,route,ordered[i],now),i?key(ordered[i-1]):null);
   h=L.apply(h,run,route,{kind:'victory',eventId:'win-'+i,opponent:ordered[i],at:1005+i,note:'won',confirmed:true},now);
  }
  assert.equal(L.guideReferencePrior(h,run,route,ordered.at(-1),now),null);
 }
});


test('Sinnoh first League entry is an explicit active attempt, not a prior loss or guessed current position',async()=>{
 const V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs'),L=require('../v5-league-attempts.js'),fs=require('node:fs'),path=require('node:path');
 const route=require('../routes/sinnoh-pokemon-league.json'),d=L.definition(route),run={id:'aaron-entry',startedAt:1000},now=2000,aaron=d.elite[0];
 assert.equal(L.guideReferenceEntry([],run,route,aaron,now),false);
 let h=L.apply([],run,route,{kind:'start',eventId:'start',at:1001,note:'started',confirmed:true,rosterConfirmed:true},now);
 assert.equal(L.guideReferenceEntry(h,run,route,aaron,now),true);assert.equal(L.guideReferenceEntry(h,run,route,d.elite[1],now),false);assert.equal(L.guideReferenceEntry(h,{...run,id:'other'},route,aaron,now),false);
 const lost=L.apply(h,run,route,{kind:'loss',eventId:'loss',opponent:aaron,at:1002,note:'lost',confirmed:true},now);assert.equal(L.guideReferenceEntry(lost,run,route,aaron,now),false);
 const restarted=L.apply(lost,run,route,{kind:'start',eventId:'restart',at:1003,note:'restart',confirmed:true,rosterConfirmed:true},now);assert.equal(L.guideReferenceEntry(restarted,run,route,aaron,now),true);
 h=L.apply(h,run,route,{kind:'victory',eventId:'win',opponent:aaron,at:1002,note:'won',confirmed:true},now);assert.equal(L.guideReferenceEntry(h,run,route,aaron,now),false);
 const ref=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'))('Pokémon League','Sinnoh');
 const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([route.id,'trainers',aaron])),row=R.regionalActorRecords.find(x=>x.code==='CPUE'&&x.section==='177'&&x.key===goal.key&&x.trainerId===goal.id);assert(row);
 const marker=R.regionalMarkerAnnotation('CPUE','177',{...row,nativeFacingMode:'fixed movement type',nativeInitialFacing:'south'});
 const w=(key,x,z,target,arrival)=>({type:'warp',key,x,z,target,arrival,status:'linked'}),room=markers=>({bounds:[0,0,1,1],complete_terrain:true,cells:[{x:0,z:0}],walkGridUnit:32,walkGrid:Buffer.alloc(1024,3).toString('base64'),markers});
 const sections={'175':room([w('w0',11,2,'176',[4,15])]),'176':room([w('w1',4,15,'175',[11,2]),w('w0',4,2,'177',[8,11]),{type:'coordinate',key:'c0',x:4,z:11,width:1,length:1,script:3,variable:16384,value:0}]),'177':room([w('w1',8,11,'176',[4,2]),marker])};
 const directory={unit:32,names:{175:'Pokémon League · North Pokémon Center 1F',176:'Pokémon League · Elevator to Aaron',177:'Pokémon League · Aaron room'},groups:{'Pokémon League':['175','176','177']}},targets={goal,hasPrior:true,leagueEntry:true},opts={client:{async section(_,s){return {section:sections[s]}}},region:'CPUE',release,directory,targets,matcher:Q.guideObjectiveMarker,areaResolver:Q.regionalAreaName};
 const plan=await V.planGuideEntranceConnection(opts);assert.equal(plan?.leagueEntry,true);assert.equal(plan?.to,'177');assert.equal(plan?.back?.key,'w1');
 assert.equal(await V.planGuideEntranceConnection({...opts,targets:{goal,hasPrior:true}}),null);
 assert.equal(await V.planGuideEntranceConnection({...opts,targets:{...targets,prior:goal}}),null);
 for(const [obj,prop,value] of [[sections['175'].markers[0],'conditional',true],[sections['176'].markers[2],'script',4],[sections['177'].markers[0],'x',9],[sections['177'],'complete_terrain',false]]){const before=obj[prop];obj[prop]=value;assert.equal(await V.planGuideEntranceConnection(opts),null);obj[prop]=before;}
 sections['176'].markers.push({...sections['176'].markers[2],key:'c9'});assert.equal(await V.planGuideEntranceConnection(opts),null);sections['176'].markers.pop();
 sections['177'].walkGrid=Buffer.alloc(1024).toString('base64');assert.equal(await V.planGuideEntranceConnection(opts),null);
});

test('three documented city handoffs show isolated supported legs without guessing missing walking segments',async()=>{
 const V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs'),fs=require('node:fs'),path=require('node:path');
 const read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 for(const [region,code,area,unit,sections,labels,doors,bounds,fromKey,toKey,supported] of [
  ['Johto','IPKE','Cianwood City',32,['233','75','139'],['Cianwood City · section 233','Cianwood City','Cianwood City · Gym'],[[['w0',5,9],['w2',179,370]],[['w0',172,357],['w0',13,19]]],[[0,0,1,1],[5,10,6,12],[0,0,1,1]],['items','secret'],['trainers','npc:johto:cianwood-city:gym-leader-conditional'],[false,true,false]],
  ['Hoenn','BPEE','Rustboro City',1,['11_11','0_3','11_3'],['Rustboro City · Cutter’s house','Rustboro City','Rustboro City · Gym'],[[['w0',5,8],['w8',9,38]],[['w0',27,19],['w0',5,19]]],[[0,0,11,9],[0,0,40,60],[0,0,11,20]],['items','cutter-cut'],['trainers','npc:hoenn:rustboro-city:gym-leader-roxanne'],[false,false,true]],
  ['Hoenn','BPEE','Petalburg City',1,['8_1','0_0','8_0'],['Petalburg City · Gym','Petalburg City','Petalburg City · Wally’s house'],[[['w0',4,111],['w2',15,8]],[['w1',7,5],['w0',3,7]]],[[0,0,9,112],[0,0,30,30],[0,0,11,8]],['items','norman-facade'],['items','wally-surf'],[false,false,true]]
 ]){
  const ref=read(area,region),prior=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,...fromKey])),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,...toKey]));assert(prior&&goal);
  const directory={unit,names:Object.fromEntries(sections.map((s,i)=>[s,labels[i]])),groups:{[area]:sections}};
  const marker=d=>{const row=R.regionalActorRecords.find(x=>x.code===code&&x.section===d.section&&x.key===d.key);assert(row);return R.regionalMarkerAnnotation(code,d.section,{...row,nativeFacingMode:'fixed movement type',nativeInitialFacing:d===goal?'south':'north'});};
  const make=()=>Object.fromEntries(sections.map((id,i)=>{const [x,z,x1,z1]=bounds[i],w=x1-x,h=z1-z,markers=[];if(i){const [key,a,b]=doors[i-1][1],other=doors[i-1][0];markers.push({type:'warp',key,x:a,z:b,target:sections[i-1],arrival:other.slice(1),status:'linked',...(code==='IPKE'?{reciprocal:true,target_warp:parseInt(other[0].slice(1),10)}:{})})}if(i<2){const [key,a,b]=doors[i][0],other=doors[i][1];markers.push({type:'warp',key,x:a,z:b,target:sections[i+1],arrival:other.slice(1),status:'linked',...(code==='IPKE'?{reciprocal:true,target_warp:parseInt(other[0].slice(1),10)}:{})})}if(i===0)markers.push(marker(prior));if(i===2)markers.push(marker(goal));return [id,{bounds:bounds[i],complete_terrain:true,cells:[{x,z,w,h}],walkGridUnit:unit,walkGrid:Buffer.alloc(w*h*unit*unit,supported[i]?3:0).toString('base64'),markers}]}));
  const rooms=make(),opts={client:{async section(_,id){return {section:rooms[id]}}},region:code,release,directory,targets:{prior,goal,...(code==='IPKE'?{hasPrior:true}:{})},matcher:Q.guideObjectiveMarker,areaResolver:Q.regionalAreaName};
  const plan=await V.planGuidePortalConnection(opts);assert.equal(plan?.partial,true,area);assert.deepEqual(plan.rooms.map(r=>r.walkSupported),supported);assert.equal(await V.planGuidePortalConnection({...opts,targets:{prior:goal,goal:prior}}),null);
  const mid=rooms[sections[1]],door=mid.markers[0];door.conditional=true;const bad=await V.planGuidePortalConnection(opts);if(code==='IPKE'){assert.equal(bad.rooms.length,1);assert.equal(bad.rooms[0].exit,null)}else assert.equal(bad,null);delete door.conditional;
  mid.complete_terrain=false;const missing=await V.planGuidePortalConnection(opts);if(code==='IPKE'){assert.equal(missing.rooms.length,1);assert.equal(missing.rooms[0].exit,null)}else assert.equal(missing,null);mid.complete_terrain=true;
  const supportedRoom=rooms[sections[supported.indexOf(true)]],old=supportedRoom.walkGrid;supportedRoom.walkGrid=Buffer.alloc(Buffer.from(old,'base64').length).toString('base64');const blocked=await V.planGuidePortalConnection(opts);if(code==='IPKE'){assert.equal(blocked.rooms.some(r=>r.walkSupported),false);assert.equal(blocked.rooms.length,3)}else assert.equal(blocked,null);supportedRoom.walkGrid=old;
 }
});

test('Solaceon entrance corridor uses all six reviewed stairways and never guesses a player position',async()=>{
 const V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs');
 const ref=require('../beta-npc-references.cjs').createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'))('Solaceon Ruins','Sinnoh');
 const ids=['433','226','229','231','237','239','238','240'],doors=[[['w8',595,655],['w0',5,11]],[['w1',6,3],['w0',4,3]],[['w1',4,10],['w0',6,10]],[['w1',6,3],['w1',4,10]],[['w0',4,3],['w1',6,3]],[['w0',2,3],['w1',6,3]],[['w2',4,10],['w0',8,3]]];
 const directory={unit:32,names:Object.fromEntries(ids.map((id,i)=>[id,i?'Solaceon Ruins · section '+id:'Solaceon Town'])),groups:{'Solaceon Town':['433'],'Solaceon Ruins':ids.slice(1)}},release='a'.repeat(64);
 const room=(id,index)=>{const bounds=index?[0,0,1,1]:[17,20,19,21],[x,z,x1,z1]=bounds,w=x1-x,h=z1-z;return {bounds,complete_terrain:true,walkGridUnit:32,walkGrid:Buffer.alloc(w*h*1024,3).toString('base64'),cells:[{x,z,w,h}],markers:[]}};
 const rooms=Object.fromEntries(ids.map((id,i)=>[id,room(id,i)]));
 for(let i=0;i<doors.length;i++){const [[key,x,z],[back,bx,bz]]=doors[i];rooms[ids[i]].markers.push({key,type:'warp',status:'linked',x,z,target:ids[i+1],arrival:[bx,bz]});rooms[ids[i+1]].markers.push({key:back,type:'warp',status:'linked',x:bx,z:bz,target:ids[i],arrival:[x,z]});}
 for(const id of ['hm-defog','mind-plate','nugget','potion']){const r=R.regionalRecords.find(x=>x.code==='CPUE'&&x.section==='240'&&x.id===id);rooms['240'].markers.push(R.regionalMarkerAnnotation('CPUE','240',r));}
 let calls=[];const client={async section(region,id,sha){assert.equal(region,'CPUE');assert.equal(sha,release);calls.push(id);return {section:rooms[id]}}};
 const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items','hm-defog'])),args={client,region:'CPUE',release,directory,targets:{goal},matcher:Q.guideObjectiveMarker};
 for(const id of ['hm-defog','mind-plate','nugget','potion']){
  calls=[];const g=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',id])),plan=await V.planGuideEntranceConnection({...args,targets:{goal:g}});
  assert(plan);assert.equal(plan.entranceCorridor,true);assert.equal(plan.partial,false);assert.equal(plan.from,'226');assert.equal(plan.to,'240');
  assert.deepEqual(plan.rooms.map(x=>x.section),ids.slice(1));assert.deepEqual(calls,ids);assert(plan.rooms.every(x=>x.walkSupported));
  assert.equal(plan.rooms[0].entry.key,'w0');assert.equal(plan.rooms[0].exit.key,'w1');assert.equal(plan.rooms.at(-1).entry.key,'w0');assert.equal(plan.rooms.at(-1).exit,null);
 }
 for(const patch of [{hasPrior:true},{prior:goal},{arrival:{}},{leagueEntry:true},{goal:{...goal,script:7097}},{goal:{...goal,id:'rare-candy'}}])assert.equal(await V.planGuideEntranceConnection({...args,targets:{goal,...patch}}),null);
 const wrong={...directory,names:{...directory.names,'237':'Incorrect room'}};
 assert.equal(await V.planGuideEntranceConnection({...args,directory:wrong}),null);
 for(const [section,key,change] of [['433','w8',{arrival:[5,10]}],['229','w1',{conditional:true}],['231','w1',{oneWay:true}],['237','w0',{requires:['Surf']}],['238','w2',{x:5}],['240','o3',{graphics:88}]]){
  const m=rooms[section].markers.find(m=>m.key===key),before={...m};Object.assign(m,change);
  assert.equal(await V.planGuideEntranceConnection(args),null);Object.assign(m,before);for(const k of Object.keys(change))if(!(k in before))delete m[k];
 }
 const old=rooms['237'].walkGrid;rooms['237'].walkGrid=Buffer.alloc(1024).toString('base64');assert.equal(await V.planGuideEntranceConnection(args),null);rooms['237'].walkGrid=old;
 rooms['229'].markers.push({...rooms['229'].markers[0]});assert.equal(await V.planGuideEntranceConnection(args),null);rooms['229'].markers.pop();
 const ctrl=new AbortController();ctrl.abort();assert.equal(await V.planGuideEntranceConnection({...args,signal:ctrl.signal}),null);
});

test('Rock Tunnel crossing distinguishes repeated floors by exact clicked reciprocal ladders',async()=>{
 const V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js');
 const ref=require('../beta-npc-references.cjs').createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'))('Rock Tunnel','Kanto');
 const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'exits','kanto-rock-tunnel-cross'])),ids=['3_28','1_81','1_82','1_81','1_82','1_81','3_28'];
 const doors=[[['w0',8,19],['w0',17,2]],[['w1',45,2],['w0',38,28]],[['w1',33,3],['w2',4,2]],[['w3',20,13],['w2',27,12]],[['w3',2,3],['w4',45,21]],[['w5',18,37],['w1',8,57]]];
 const directory={unit:1,names:{'3_28':'Route 10','1_81':'Rock Tunnel · 1F','1_82':'Rock Tunnel · B1F'},groups:{'Rock Tunnel':['1_81','1_82'],'Route 10':['3_28']}},release='a'.repeat(64);
 const rooms=Object.fromEntries([...new Set(ids)].map(id=>[id,{bounds:[0,0,64,64],cells:[{x:0,z:0,w:64,h:64}],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(4096,3).toString('base64'),markers:[]}]));
 for(let i=0;i<doors.length;i++){const [[key,x,z],[back,bx,bz]]=doors[i];rooms[ids[i]].markers.push({key,type:'warp',status:'linked',x,z,target:ids[i+1],arrival:[bx,bz]});rooms[ids[i+1]].markers.push({key:back,type:'warp',status:'linked',x:bx,z:bz,target:ids[i],arrival:[x,z]});}
 const client={async section(region,id,sha){assert.equal(region,'BPRE');assert.equal(sha,release);return {section:rooms[id]}}},args={client,region:'BPRE',release,directory,targets:{goal},matcher:Q.guideWarpMarker};
 const v=await V.verifyGuideExitTargets(args),j=v.portalJourney;assert(j);assert.equal(v.exitRelease,release);assert(j.ordered&&!j.partial);assert.deepEqual(j.rooms.map(r=>r.section),ids.slice(1,-1));assert.deepEqual(j.rooms.map(r=>r.entry.key),['w0','w0','w2','w2','w4']);assert.deepEqual(j.rooms.map(r=>r.exit?.key||goal.goal.key),['w1','w1','w3','w3','w5']);
 assert.equal(V.guideJourneyRoom(j,'1_81',null,true,Q.guideWarpMarker),j.rooms[0]);assert.equal(V.guideJourneyRoom(j,'1_81',null,false,Q.guideWarpMarker),null);assert.equal(V.guideJourneyRoom(j,'1_82',null,true,Q.guideWarpMarker),null);
 for(const room of j.rooms){const clicked=Q.guideWarpMarker(room.incomingPortal,rooms[room.incomingSection].markers);assert.equal(V.guideJourneyRoom(j,room.section,{from:room.incomingSection,marker:clicked},false,Q.guideWarpMarker),room);assert.equal(V.guideJourneyRoom(j,room.section,{from:room.incomingSection,marker:{...clicked,arrival:[0,0]}},false,Q.guideWarpMarker),null);}
 // Clicking a return ladder leads to a different passage than the forward
 // arrival. It cannot select a route based on a repeated floor ID.
 assert.equal(V.guideJourneyRoom(j,'1_81',{from:'1_82',marker:rooms['1_82'].markers.find(m=>m.key==='w0')},false,Q.guideWarpMarker),null);
 for(const patch of [{hasPrior:true},{prior:goal},{arrival:{}}])assert.equal((await V.verifyGuideExitTargets({...args,targets:{goal,...patch}})).portalJourney,undefined);
 for(const [section,key,patch] of [['3_28','w0',{arrival:[17,3]}],['1_81','w1',{conditional:true}],['1_82','w1',{oneWay:true}],['1_81','w3',{requires:['Surf']}],['1_82','w3',{x:3}]]){
  const m=rooms[section].markers.find(m=>m.key===key),before={...m};Object.assign(m,patch);
  assert.equal((await V.verifyGuideExitTargets(args)).portalJourney,undefined);Object.assign(m,before);for(const k of Object.keys(patch))if(!(k in before))delete m[k];
 }
 const old=rooms['1_82'].walkGrid;rooms['1_82'].walkGrid=Buffer.alloc(4096).toString('base64');const partial=(await V.verifyGuideExitTargets(args)).portalJourney;assert(partial?.partial);assert.deepEqual(partial.rooms.map(r=>r.walkSupported),[true,false,true,false,true]);assert.equal(partial.rooms[1].storyPortalCue,true);assert.equal(partial.rooms[3].storyPortalCue,true);delete rooms['1_82'].walkGrid;assert.deepEqual((await V.verifyGuideExitTargets(args)).portalJourney.rooms.map(r=>r.walkSupported),[true,false,true,false,true]);rooms['1_82'].walkGrid=old;
 rooms['1_81'].markers.push({...rooms['1_81'].markers[0]});assert.equal((await V.verifyGuideExitTargets(args)).portalJourney,undefined);rooms['1_81'].markers.pop();
});

test('Solaceon collection corridors use only reviewed branches, with adjacent stones and moving gift endpoint',async()=>{
 const V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs');
 const ref=require('../beta-npc-references.cjs').createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'))('Solaceon Ruins','Sinnoh');
 const ids=['433','226','229','231','237','239','238','240','228','236','515'],edges=[['433','226',['w8',595,655],['w0',5,11]],['226','229',['w1',6,3],['w0',4,3]],['229','231',['w1',4,10],['w0',6,10]],['231','237',['w1',6,3],['w1',4,10]],['237','239',['w0',4,3],['w1',6,3]],['239','238',['w0',2,3],['w1',6,3]],['238','240',['w2',4,10],['w0',8,3]],['226','228',['w3',4,3],['w0',5,3]],['231','236',['w3',4,10],['w0',5,3]],['239','515',['w3',6,10],['w0',2,3]]];
 const directory={unit:32,names:Object.fromEntries(ids.map((id,i)=>[id,i?'Solaceon Ruins · section '+id:'Solaceon Town'])),groups:{'Solaceon Town':['433'],'Solaceon Ruins':ids.slice(1)}},release='b'.repeat(64);
 const rooms=Object.fromEntries(ids.map((id,index)=>{const bounds=index?[0,0,1,1]:[17,20,19,21],[x,z,x1,z1]=bounds,w=x1-x,h=z1-z;return [id,{bounds,complete_terrain:true,walkGridUnit:32,walkGrid:Buffer.alloc(w*h*1024,3).toString('base64'),cells:[{x,z,w,h}],markers:[]}]}));
 for(const [a,b,[key,x,z],[back,bx,bz]] of edges){rooms[a].markers.push({key,type:'warp',status:'linked',x,z,target:b,arrival:[bx,bz]});rooms[b].markers.push({key:back,type:'warp',status:'linked',x:bx,z:bz,target:a,arrival:[x,z]});}
 const items=['hm-defog','mind-plate','nugget','potion','fire-stone','water-stone','thunder-stone','green-shard'],goals=Object.fromEntries(items.map(id=>[id,Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',id]))]));
 for(const id of items){const g=goals[id],rows=id==='green-shard'?R.regionalActorRecords:R.regionalRecords,r=rows.find(x=>x.code==='CPUE'&&x.section===g.section&&x.key===g.key);assert(r);rooms[g.section].markers.push(R.regionalMarkerAnnotation('CPUE',g.section,r));}
 const client={async section(region,id,sha){assert.equal(region,'CPUE');assert.equal(sha,release);return {section:rooms[id]}}},args={client,region:'CPUE',release,directory,matcher:Q.guideObjectiveMarker};
 const fire=await V.planGuideEntranceConnection({...args,targets:{goal:goals['fire-stone']}});
 assert.deepEqual(fire.rooms.map(r=>r.section),['226','228']);assert(fire.rooms[0].walkSupported);assert.equal(fire.rooms[1].adjacentInteraction,true);assert.equal(fire.rooms[1].walkSupported,false);assert.equal(fire.partial,false);
 const fromFire=await V.planGuidePortalConnection({...args,targets:{prior:goals['fire-stone'],goal:goals['hm-defog']}});
 assert.equal(fromFire.rooms[0].adjacentInteraction,true);assert.equal(fromFire.rooms[1].adjacentStairs,true);assert.equal(fromFire.rooms[1].walkSupported,false);assert.deepEqual(fromFire.rooms.map(r=>r.section),['228','226','229','231','237','239','238','240']);assert.equal(fromFire.partial,false);
 const water=await V.planGuideEntranceConnection({...args,targets:{goal:goals['water-stone']}});assert.equal(water.rooms.find(r=>r.section==='231').adjacentStairs,true);assert.equal(water.partial,false);
 for(const [prior,goal,path] of [['water-stone','thunder-stone',['236','231','237','239','515']],['hm-defog','water-stone',['240','238','239','237','231','236']]]){
  const route=await V.planGuidePortalConnection({...args,targets:{prior:goals[prior],goal:goals[goal]}});
  assert.deepEqual(route.rooms.map(r=>r.section),path);assert.equal(route.rooms.at(-1).adjacentInteraction,true);
 }
 const green=await V.planGuidePortalConnection({...args,targets:{prior:goals['hm-defog'],goal:goals['green-shard']}});
 assert.equal(green.partial,true);assert.equal(green.destinationLeg,false);assert.deepEqual(green.rooms.map(r=>r.section),['240','238','239','237','231','229']);assert(green.rooms.slice(0,-1).every(r=>r.walkSupported));assert.equal(green.rooms.at(-1).movingLast,true);assert.equal(green.rooms.at(-1).walkSupported,false);
 assert.equal(await V.planGuideEntranceConnection({...args,targets:{goal:goals['green-shard']}}),null);
 assert.equal(await V.planGuidePortalConnection({...args,targets:{prior:goals['fire-stone'],goal:goals['green-shard']}}),null);
 const giver=rooms['229'].markers.find(m=>m.key==='o0'&&m.type==='object');giver.referenceMapOnly=false;assert.equal(await V.planGuidePortalConnection({...args,targets:{prior:goals['hm-defog'],goal:goals['green-shard']}}),null);giver.referenceMapOnly=true;
 const edge=rooms['226'].markers.find(m=>m.key==='w3');edge.conditional=true;assert.equal(await V.planGuideEntranceConnection({...args,targets:{goal:goals['fire-stone']}}),null);delete edge.conditional;
 const old=rooms['237'].walkGrid;rooms['237'].walkGrid=Buffer.alloc(1024).toString('base64');assert.equal(await V.planGuidePortalConnection({...args,targets:{prior:goals['hm-defog'],goal:goals['green-shard']}}),null);rooms['237'].walkGrid=old;
});

test('both Kanto underground tunnels map four crossings and each scoped pickup-to-exit route',async()=>{
 const V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs');
 const index=require('../beta-npc-references.cjs').createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const specs=[
  ['Underground Route 5-6',['3_23','1_30','1_31','1_32','3_24'],['Route 5','Underground Path · North entrance','Underground Path · North–south tunnel','Underground Path · South entrance','Route 6'],[[['w0',31,31],['w1',6,8]],[['w3',7,4],['w0',4,3]],[['w1',3,60],['w3',7,4]],[['w1',6,8],['w0',19,13]]]],
  ['Underground Route 7-8',['3_25','1_33','1_34','1_35','3_26'],['Route 7','Underground Path · West entrance','Underground Path · East–west tunnel','Underground Path · East entrance','Route 8'],[[['w0',7,14],['w1',6,8]],[['w3',7,4],['w1',3,4]],[['w0',76,3],['w3',7,4]],[['w1',6,8],['w0',13,4]]]]
 ];
 for(const [name,ids,labels,doors] of specs){
  const ref=index(name,'Kanto'),release='c'.repeat(64),directory={unit:1,names:Object.fromEntries(ids.map((id,i)=>[id,labels[i]])),groups:{'Underground Path':ids.slice(1,-1),[labels[0]]:[ids[0]],[labels[4]]:[ids[4]]}};
  const rooms=Object.fromEntries(ids.map(id=>[id,{bounds:[0,0,96,96],cells:[{x:0,z:0,w:96,h:96}],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(9216,3).toString('base64'),markers:[]}]));
  for(let i=0;i<doors.length;i++){const [[key,x,z],[back,bx,bz]]=doors[i];rooms[ids[i]].markers.push({key,type:'warp',status:'linked',x,z,target:ids[i+1],arrival:[bx,bz]});rooms[ids[i+1]].markers.push({key:back,type:'warp',status:'linked',x:bx,z:bz,target:ids[i],arrival:[x,z]});}
  // The native triple doorway shares a destination but only its center is reciprocal.
  for(const i of [1,3])for(const [key,x] of [['w0',5],['w2',7]])rooms[ids[i]].markers.push({...rooms[ids[i]].markers.find(m=>m.key==='w1'),key,x});
  const priors=ref.collectibles.map(x=>Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',x.id])));
  assert.equal(priors.length,7);
  for(const g of priors){const r=R.regionalRecords.find(x=>x.code==='BPRE'&&x.section===g.section&&x.key===g.key&&x.id===g.id);assert(r);rooms[g.section].markers.push(R.regionalMarkerAnnotation('BPRE',g.section,{...r,nativeItemName:r.originalName}));}
  const client={async section(region,id,sha){assert.equal(region,'BPRE');assert.equal(sha,release);return {section:rooms[id]}}};
  for(const reverse of [false,true]){
   const path=reverse?[...ids].reverse():ids,exit=reverse?labels[0]:labels[4],goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'exits','handoff:kanto:'+exit.toLowerCase().replace(' ','-')]));
   const challenge=require('../v5-challenge.js'),route=require('../routes/'+ref.routeId.replace(':','-')+'.json'),dest=require('../routes/kanto-'+exit.toLowerCase().replace(' ','-')+'.json');
   assert.equal(challenge.guideMapStepKey(route,{handoff:dest}),JSON.stringify([ref.routeId,'exits',goal.id]));
   assert.equal(goal.target,path[4]);const args={client,region:'BPRE',release,directory,targets:{goal},matcher:Q.guideWarpMarker,objectiveMatcher:Q.guideObjectiveMarker};
   const j=(await V.verifyGuideExitTargets(args)).portalJourney;
   assert(j.ordered&&!j.partial);assert.deepEqual(j.rooms.map(r=>r.section),path.slice(1,-1));
   for(const prior of priors){
    const from=(await V.verifyGuideExitTargets({...args,targets:{goal,prior,hasPrior:true}})).portalJourney;
    assert(from.ordered&&!from.partial);assert.deepEqual(from.rooms.map(r=>r.section),path.slice(2,-1));assert.equal(from.rooms[0].sourceObjective,true);assert.equal(V.guideJourneyRoom(from,from.from,null,true,Q.guideWarpMarker),from.rooms[0]);
   }
   for(const patch of [{hasPrior:true},{prior:{...priors[0],area:'Wrong tunnel'}},{prior:{...priors[0],key:'wrong'}},{arrival:{}}])assert.equal((await V.verifyGuideExitTargets({...args,targets:{goal,...patch}})).portalJourney,undefined);
   // One corridor floor can lose its local grid without erasing the
   // exact reciprocal portals or independent walking references.
   const grid=rooms[path[2]].walkGrid;delete rooms[path[2]].walkGrid;
   const partial=(await V.verifyGuideExitTargets(args)).portalJourney;
   assert(partial.ordered&&partial.partial&&partial.sourceLeg&&partial.destinationLeg);
   assert.deepEqual(partial.rooms.map(r=>r.walkSupported),[true,false,true]);assert.equal(partial.rooms[1].storyPortalCue,true);
   assert.equal((await V.verifyGuideExitTargets({...args,targets:{goal,prior:priors[0],hasPrior:true}})).portalJourney,undefined);
   rooms[path[2]].walkGrid=grid;
   rooms[path[2]].complete_terrain=false;assert.equal((await V.verifyGuideExitTargets(args)).portalJourney,undefined);rooms[path[2]].complete_terrain=true;
   const m=rooms[path[2]].markers.find(m=>m.target===path[3]);m.conditional=true;assert.equal((await V.verifyGuideExitTargets(args)).portalJourney,undefined);delete m.conditional;
   const p=rooms[path[2]].markers.find(m=>m.key===priors[0].key);p.x++;assert.equal((await V.verifyGuideExitTargets({...args,targets:{goal,prior:priors[0]}})).portalJourney,undefined);p.x--;
   const bad={...directory,names:{...directory.names,[path[2]]:'Underground Path · Wrong tunnel'}};
   assert.equal((await V.verifyGuideExitTargets({...args,directory:bad})).portalJourney,undefined);
  }
 }
});

test('Granite Cave letter journey distinguishes each revisited floor and leaves unverified actors unpainted',async()=>{
 const V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs');
 const ref=require('../beta-npc-references.cjs').createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'))('Granite Cave','Hoenn');
 const desc=id=>Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',id])),goal=desc('steel-wing'),ids=['0_21','24_7','24_8','24_9','24_8','24_7','24_10'];
 const doors=[[['w0',48,16],['w0',37,12]],[['w2',17,11],['w1',4,21]],[['w3',28,21],['w1',28,21]],[['w0',29,13],['w2',29,13]],[['w0',25,13],['w1',35,3]],[['w3',5,10],['w0',7,3]]];
 const directory={unit:1,names:{'0_21':'Route 106','24_7':'Granite Cave · 1F','24_8':'Granite Cave · B1F','24_9':'Granite Cave · B2F','24_10':'Granite Cave · Steven’s room'},groups:{'Route 106':['0_21'],'Granite Cave':['24_7','24_8','24_9','24_10']}},release='d'.repeat(64);
 const rooms=Object.fromEntries([...new Set(ids)].map(id=>[id,{bounds:[0,0,64,64],cells:[{x:0,z:0,w:64,h:64}],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(4096,3).toString('base64'),markers:[]}]));
 for(let i=0;i<doors.length;i++){const [[key,x,z],[back,bx,bz]]=doors[i];rooms[ids[i]].markers.push({key,type:'warp',status:'linked',x,z,target:ids[i+1],arrival:[bx,bz]});rooms[ids[i+1]].markers.push({key:back,type:'warp',status:'linked',x:bx,z:bz,target:ids[i],arrival:[x,z]});}
 for(const id of ['flash','steel-wing','escape-rope','poke-ball','everstone-b1f']){
  const g=desc(id),r=(g.expected==='interaction'?R.regionalActorRecords:R.regionalRecords).find(x=>x.code==='BPEE'&&x.section===g.section&&x.key===g.key&&(g.expected==='interaction'?x.giftIds.includes(id):x.id===id));assert(r);
  rooms[g.section].markers.push(R.regionalMarkerAnnotation('BPEE',g.section,{...r,...(g.expected==='interaction'?{}:{nativeItemName:r.originalName})}));
 }
 const client={async section(region,id,sha){assert.equal(region,'BPEE');assert.equal(sha,release);return{section:rooms[id]}}},args={client,region:'BPEE',release,directory,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker};
 for(const [id,start,firstLine] of [[null,1,true],['flash',1,false],['escape-rope',1,true],['poke-ball',2,true],['everstone-b1f',3,true]]){
  const prior=id?desc(id):null,targets={goal,prior,hasPrior:!!prior},j=await (prior?V.planGuidePortalConnection({...args,targets}):V.planGuideEntranceConnection({...args,targets}));
  assert(j.ordered&&j.partial&&!j.destinationLeg);assert.deepEqual(j.rooms.map(r=>r.section),ids.slice(start));assert.equal(j.rooms[0].walkSupported,firstLine);assert(j.rooms.slice(1,-1).every(r=>r.walkSupported));assert.equal(j.rooms.at(-1).destinationUnverified,true);assert.equal(j.rooms.at(-1).walkSupported,false);
  for(const r of j.rooms.slice(1)){const m=Q.guideWarpMarker(r.incomingPortal,rooms[r.incomingSection].markers);assert.equal(V.guideJourneyRoom(j,r.section,{from:r.incomingSection,marker:m},false,Q.guideWarpMarker),r);}
  assert.equal(V.guideJourneyRoom(j,'24_8',null,false,Q.guideWarpMarker),null);
 }
 const prior=desc('flash'),targets={goal,prior,hasPrior:true};
 for(const patch of [{arrival:{}},{prior:{...prior,key:'other'}},{goal:{...goal,id:'flash'}},{prior:desc('repel')}])assert.equal(await V.planGuidePortalConnection({...args,targets:{...targets,...patch}}),null);
 const steven=rooms['24_10'].markers.find(m=>m.key==='object0');steven.x++;assert.equal(await V.planGuidePortalConnection({...args,targets}),null);steven.x--;
 const up=rooms['24_9'].markers.find(m=>m.key==='w0');up.requires=['Mach Bike'];assert.equal(await V.planGuidePortalConnection({...args,targets}),null);delete up.requires;
 const old=rooms['24_8'].walkGrid;rooms['24_8'].walkGrid=Buffer.alloc(4096).toString('base64');assert.equal(await V.planGuidePortalConnection({...args,targets}),null);rooms['24_8'].walkGrid=old;
});

test('reviewed story stairs reach Sprout Tower, Cave of Origin and Canalave Library without invented final approaches',async()=>{
 const V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs');
 const lookup=require('../beta-npc-references.cjs').createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const specs=[
  {name:'Slowpoke Well',region:'Johto',code:'IPKE',unit:32,ids:['74','114','177'],labels:{'74':'Azalea Town','114':'Slowpoke Well · Entrance','177':'Slowpoke Well · B1F'},groups:{'Azalea Town':['74'],'Slowpoke Well':['114','177']},doors:[[['w7',433,454],['w0',17,5]],[['w1',11,6],['w0',42,27]]],goal:['trainers','npc:johto:slowpoke-well:proton'],priors:[['items','ball']],arrival:true},
  {name:'S.S. Anne',region:'Kanto',code:'BPRE',unit:1,ids:['1_4','1_5','1_6'],labels:{'1_4':'S.S. Anne · Exterior','1_5':'S.S. Anne · 1F corridor','1_6':'S.S. Anne · 2F corridor'},groups:{'S.S. Anne':['1_4','1_5','1_6']},doors:[[['w2',32,14],['w2',19,1]],[['w0',3,8],['w0',2,2]]],goal:['trainers','npc:kanto:s-s-anne:rival-gary-17'],priors:[]},
  {name:'Sprout Tower',region:'Johto',code:'IPKE',unit:32,ids:['73','110','155','110','155','156'],labels:{'73':'Violet City','110':'Sprout Tower · 1F','155':'Sprout Tower · 2F','156':'Sprout Tower · 3F'},groups:{'Violet City':['73'],'Sprout Tower':['110','155','156']},doors:[[['w5',487,228],['w0',15,28]],[['w1',10,15],['w0',11,14]],[['w1',24,9],['w2',24,9]],[['w3',6,16],['w2',6,16]],[['w3',15,27],['w0',15,27]]],goal:['trainers','npc:johto:sprout-tower:elder-li'],priors:[['items','parlyz-heal'],['items','x-accuracy']]},
  {name:'Cave of Origin',region:'Hoenn',code:'BPEE',unit:1,ids:['0_7','24_37','24_38','24_42'],labels:{'0_7':'Sootopolis City','24_37':'Cave of Origin · Entrance','24_38':'Cave of Origin · 1F','24_42':'Cave of Origin · B1F'},groups:{'Sootopolis City':['0_7'],'Cave of Origin':['24_37','24_38','24_42']},doors:[[['w3',31,16],['w0',9,20]],[['w1',9,5],['w0',11,17]],[['w1',14,5],['w0',9,3]]],goal:['npcs','interaction:hoenn:cave-of-origin:wallace-sky-pillar'],priors:[]},
  {name:'Canalave City',region:'Sinnoh',code:'CPUE',unit:32,ids:['35','33','38','39','40'],labels:{'35':'Canalave City · Gym','33':'Canalave City','38':'Canalave Library · 1F','39':'Canalave Library · 2F','40':'Canalave Library · 3F'},groups:{'Canalave City':['33','35'],'Canalave Library':['38','39','40']},doors:[[['w0',16,27],['w0',39,731]],[['w3',37,718],['w0',11,11]],[['w1',11,4],['w0',4,4]],[['w1',11,4],['w0',4,3]]],goal:['npcs','interaction:sinnoh:canalave-city:rowan'],priors:[['trainers','npc:sinnoh:canalave-city:gym-leader-byron']]}
 ];
 for(const q of specs){
  const {name,region,code,unit,ids,labels,groups,doors}=q,ref=lookup(name,region),desc=pair=>Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,...pair])),goal=desc(q.goal),priors=q.priors.map(desc),release='e'.repeat(64),directory={unit,names:labels,groups};
  const rooms=Object.fromEntries([...new Set(ids)].map(id=>[id,{markers:[]}]));
  for(let i=0;i<doors.length;i++){const [[key,x,z],[back,bx,bz]]=doors[i];rooms[ids[i]].markers.push({key,type:'warp',status:'linked',x,z,target:ids[i+1],arrival:[bx,bz]});rooms[ids[i+1]].markers.push({key:back,type:'warp',status:'linked',x:bx,z:bz,target:ids[i],arrival:[x,z]});}
  for(const g of [goal,...priors]){
   const r=(g.expected==='interaction'?R.regionalActorRecords:R.regionalRecords).find(x=>x.code===code&&x.section===g.section&&x.key===g.key&&(g.expected==='interaction'?x.trainerId===g.id||x.npcId===g.id:x.id===g.id));assert(r,g.id);
   rooms[g.section].markers.push(R.regionalMarkerAnnotation(code,g.section,{...r,...(g.expected==='interaction'?{}:{nativeItemName:r.originalName})}));
  }
  for(const r of Object.values(rooms)){
   const xs=r.markers.map(m=>m.x),zs=r.markers.map(m=>m.z),x=Math.max(0,Math.floor(Math.min(...xs)/unit)-1),z=Math.max(0,Math.floor(Math.min(...zs)/unit)-1),w=Math.max(1,Math.ceil((Math.max(...xs)+2)/unit)+1-x),h=Math.max(1,Math.ceil((Math.max(...zs)+2)/unit)+1-z);
   Object.assign(r,{bounds:[x,z,x+w,z+h],cells:[{x,z,w,h}],complete_terrain:true,walkGridUnit:unit,walkGrid:Buffer.alloc(w*h*unit*unit,3).toString('base64')});
  }
  const client={async section(c,id,sha){assert.equal(c,code);assert.equal(sha,release);return {section:rooms[id]}}},args={client,region:code,release,directory,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker};
  for(const prior of [null,...priors]){
   const targets={goal,prior,hasPrior:!!prior},j=await (prior?V.planGuidePortalConnection({...args,targets}):V.planGuideEntranceConnection({...args,targets}));
   assert(j?.ordered&&j.partial&&!j.destinationLeg,goal.id);assert.equal(j.rooms.at(-1).walkSupported,false);assert.equal(j.rooms.at(-1).destinationUnverified,true);
   const from=prior?.section||ids[name==='Canalave City'?2:1];assert.equal(j.from,from);
   if(prior?.kind==='trainers'){assert(j.rooms[0].storySourceCue&&j.rooms[1].storyPortalCue);assert.equal(j.rooms[0].walkSupported,false);assert.equal(j.rooms[1].walkSupported,false);assert(j.rooms.slice(2,-1).every(r=>r.walkSupported));}
   else assert(j.rooms.slice(0,-1).every(r=>r.walkSupported));
   for(const r of j.rooms.slice(1)){const m=Q.guideWarpMarker(r.incomingPortal,rooms[r.incomingSection].markers);assert.equal(V.guideJourneyRoom(j,r.section,{from:r.incomingSection,marker:m},false,Q.guideWarpMarker),r);}
  }
  if(q.arrival){
   const arrival=Q.guideObjectiveDescriptor(lookup('Azalea Town','Johto'),JSON.stringify(['johto:azalea-town','exits','handoff:johto:slowpoke-well']));
   assert((await V.planGuideEntranceConnection({...args,targets:{goal,arrival}}))?.rooms[0].walkSupported);
   for(const invalid of [{...arrival,id:'bogus'},{...arrival,region:'Sinnoh'},{...arrival,target:'181'},{...arrival,goal:{...arrival.goal,x:432}}])assert.equal(await V.planGuideEntranceConnection({...args,targets:{goal,arrival:invalid}}),null);
  }
  const targets={goal};assert.equal(await V.planGuideEntranceConnection({...args,targets:{goal,hasPrior:true}}),null);
  const target=rooms[goal.section].markers.find(m=>m.key===goal.key);target.x++;assert.equal(await V.planGuideEntranceConnection({...args,targets}),null);target.x--;
  const m=rooms[ids.at(-2)].markers.find(x=>String(x.target)===ids.at(-1));m.conditional=true;assert.equal(await V.planGuideEntranceConnection({...args,targets}),null);delete m.conditional;
 }
});

test('Bell Tower verifies twelve specific source-facing portals and only four immediate-prior walking legs',async()=>{
 const V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),fs=require('node:fs'),ref=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'))('Bell Tower','Johto');
 const region='IPKE',directory={unit:32,names:{111:'Bell Tower · 1F',332:'Bell Tower · 2F',333:'Bell Tower · 3F',334:'Bell Tower · 4F',335:'Bell Tower · 5F',336:'Bell Tower · 6F',337:'Bell Tower · 7F',338:'Bell Tower · 8F',339:'Bell Tower · 9F',341:'Bell Tower · 10F',340:'Bell Tower · Roof'},groups:{'Bell Tower':['111','332','333','334','335','336','337','338','339','341','340']}};
 const rows=[
 ['bell-tower-up-1f','111','w1',9,8,'332','w0',9,8,false],
 ['bell-tower-up-2f','332','w1',15,25,'333','w0',15,25,true],
 ['bell-tower-up-3f','333','w1',24,8,'334','w0',24,8,false],
 ['bell-tower-up-4f','334','w1',6,8,'335','w0',6,8,false],
 ['bell-tower-up-5f','335','w3',13,25,'336','w0',13,25,false],
 ['bell-tower-up-6f','336','w1',6,19,'337','w0',6,19,false],
 ['bell-tower-up-7f','337','w1',15,26,'338','w0',7,12,false],
 ['bell-tower-8f-south-panel','338','w1',7,20,'339','w1',20,7,false],
 ['bell-tower-9f-west-panel','339','w0',6,12,'338','w4',23,17,true],
 ['bell-tower-8f-central-panel','338','w2',16,9,'339','w2',18,15,false],
 ['bell-tower-up-9f','339','w6',12,17,'341','w0',11,17,true],
 ['bell-tower-up-10f','341','w1',15,25,'340','w0',15,24,true]];
 const rooms=Object.fromEntries(Object.keys(directory.names).map(id=>[id,{bounds:[0,0,1,1],cells:[{x:0,z:0}],complete_terrain:true,walkGridUnit:32,walkGrid:Buffer.alloc(1024,3).toString('base64'),markers:[]}]));
 const door=(key,x,z,target,arrival,rev)=>({key,type:'warp',status:'linked',x,z,target:Number(target),arrival,target_warp:Number(rev.slice(1)),reciprocal:true});
 for(const [id,from,key,x,z,to,rev,xx,zz] of rows){rooms[from].markers.push(door(key,x,z,to,[xx,zz],rev));rooms[to].markers.push(door(rev,xx,zz,from,[x,z],key));}
 const client={async section(code,id,sha){assert.equal(code,region);assert.equal(sha,release);return {section:rooms[id]}}};
 let prior=null;
 for(const [id,from,key,x,z,to,rev,xx,zz,walk] of rows){
  const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'exits',id]));
  assert.equal(goal.section,from);assert.equal(goal.target,to);assert.equal(goal.key,key);assert.equal(goal.routeId,ref.routeId);
  const args={client,region,release,directory,targets:{goal,prior,hasPrior:!!prior},matcher:Q.guideWarpMarker,objectiveMatcher:Q.guideObjectiveMarker},result=await V.verifyGuideExitTargets(args);assert.equal(result.exitRelease,release);assert.equal(!!result.priorExitEntry,walk);
  const end=Q.guideObjectiveMarker(goal,from,rooms[from].markers);assert.equal(end.x,x);assert.equal(end.z,z);
  assert.equal(!!end.referenceMapOnly,!walk);
  if(walk){
   const start=Q.guideWarpMarker(result.priorExitEntry.entry,rooms[from].markers);assert(start);assert(V.guideReferenceWalk(rooms[from],32,start,end,{portalEndpoints:true})?.length>1);
   const unchanged=rooms[from].walkGrid;rooms[from].walkGrid=Buffer.alloc(1024).toString('base64');assert.equal(V.guideReferenceWalk(rooms[from],32,start,end,{portalEndpoints:true}),null);rooms[from].walkGrid=unchanged;
   for(const targets of [{goal,hasPrior:true},{goal,prior,hasPrior:false},{goal,prior,hasPrior:true,arrival:{}},{goal,prior:{...prior,id:'wrong'},hasPrior:true},{goal,prior:{...prior,goal:{...prior.goal,target_warp:999}},hasPrior:true}])assert.equal((await V.verifyGuideExitTargets({...args,targets})).priorExitEntry,undefined);
   const source=rooms[prior.section].markers.find(m=>m.key===prior.key);source.target_warp++;assert.equal((await V.verifyGuideExitTargets(args)).priorExitEntry,undefined);source.target_warp--;
   start.conditional=true;assert.equal((await V.verifyGuideExitTargets(args)).priorExitEntry,undefined);delete start.conditional;
  }
  const stale=rooms[to].markers.find(m=>m.key===rev);stale.target_warp++;assert.equal(await V.verifyGuideExitTargets(args),null);stale.target_warp--;
  prior=goal;
 }
});

test('Seafloor Cavern ordered portals keep five puzzle sections pin-only and allow only the reviewed Room 3 corridor',async()=>{
 const V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),fs=require('node:fs'),ref=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'))('Seafloor Cavern','Hoenn');
 const region='BPEE',names={'24_27':'Seafloor Cavern · Entrance','24_28':'Seafloor Cavern · Room 1','24_29':'Seafloor Cavern · Room 2','24_33':'Seafloor Cavern · Room 6','24_30':'Seafloor Cavern · Room 3','24_35':'Seafloor Cavern · Room 8','24_36':'Seafloor Cavern · Room 9'},directory={unit:1,names,groups:{'Seafloor Cavern':Object.keys(names)}};
 const rows=[['seafloor-enter-room1','24_27','w1',10,1,'24_28','w0',5,18],['seafloor-rock-smash-room1','24_28','w2',6,2,'24_29','w0',10,7],['seafloor-strength-room2','24_29','w2',6,1,'24_33','w0',11,21],['seafloor-current-room6','24_33','w1',4,1,'24_30','w2',4,15],['seafloor-north-room3','24_30','w0',8,1,'24_35','w1',5,12],['hoenn-seafloor-approach','24_35','w0',5,2,'24_36','w0',5,4]];
 const rooms=Object.fromEntries(Object.keys(names).map(id=>[id,{bounds:[0,0,30,30],cells:[{x:0,z:0,w:30,h:30}],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(900,3).toString('base64'),markers:[]}]));
 const door=(key,x,z,target,arrival)=>({key,type:'warp',status:'linked',x,z,target,arrival,reciprocal:true});
 for(const [id,a,key,x,z,b,rev,xx,zz] of rows){rooms[a].markers.push(door(key,x,z,b,[xx,zz]));rooms[b].markers.push(door(rev,xx,zz,a,[x,z]));}
 const client={async section(code,id,sha){assert.equal(code,region);assert.equal(sha,release);return {section:rooms[id]}}};let prior=null;
 for(const [id,a,key,x,z,b,rev,xx,zz] of rows){
  const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'exits',id])),walk=id==='seafloor-north-room3';
  assert.equal(goal.section,a);assert.equal(goal.target,b);assert.equal(goal.key,key);assert.equal(goal.referenceMapOnly,!walk);
  const args={client,region,release,directory,targets:{goal,prior,hasPrior:!!prior},matcher:Q.guideWarpMarker,objectiveMatcher:Q.guideObjectiveMarker},result=await V.verifyGuideExitTargets(args);assert.equal(result.exitRelease,release);assert.equal(!!result.priorExitEntry,walk);
  assert.equal(await V.verifyGuideExitTargets({...args,directory:{...directory,names:{...names,[a]:'wrong'}}}),null);
  const end=Q.guideObjectiveMarker(goal,a,rooms[a].markers);assert(end);
  if(walk){
   for(const targets of [{goal,hasPrior:true},{goal,prior,hasPrior:false},{goal,prior,hasPrior:true,arrival:{}},{goal,prior:{...prior,id:'wrong'},hasPrior:true}])assert.equal((await V.verifyGuideExitTargets({...args,targets})).priorExitEntry,undefined);
   const entry=Q.guideWarpMarker(result.priorExitEntry.entry,rooms[a].markers);assert(entry);entry.conditional=true;assert.equal((await V.verifyGuideExitTargets(args)).priorExitEntry,undefined);delete entry.conditional;
  }
  const back=rooms[b].markers.find(m=>m.key===rev);back.x++;assert.equal(await V.verifyGuideExitTargets(args),null);back.x--;prior=goal;
 }
});

test('Sky Pillar independently verifies eight stair/door pairs and one room-only drop, then resumes reviewed original corridors',async()=>{
 const Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),fs=require('node:fs'),ref=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'))('Sky Pillar','Hoenn');
 const region='BPEE',names={'24_77':'Sky Pillar · Entrance','24_78':'Sky Pillar · Outside','24_79':'Sky Pillar · 1F','24_80':'Sky Pillar · 2F','24_81':'Sky Pillar · 3F','24_82':'Sky Pillar · 4F','24_84':'Sky Pillar · 5F','24_85':'Sky Pillar · Top'},directory={unit:1,names,groups:{'Sky Pillar':Object.keys(names)}};
 const rows=[['sky-pillar-exit-cave','24_77','w1',14,4,'24_78','w0',17,13,false],['sky-pillar-enter-tower','24_78','w1',14,5,'24_79','w0',6,13,true],['sky-pillar-up-1f','24_79','w2',10,1,'24_80','w0',10,1,true],['sky-pillar-up-2f','24_80','w1',3,1,'24_81','w0',3,1,false],['sky-pillar-first-up-3f','24_81','w1',11,1,'24_82','w0',11,1,true],['sky-pillar-drop-4f'],['sky-pillar-second-up-3f','24_81','w2',7,1,'24_82','w1',7,1,false],['sky-pillar-up-4f','24_82','w2',3,1,'24_84','w0',3,1,true],['sky-pillar-up-5f','24_84','w1',10,1,'24_85','w0',16,14,true]];
 const rooms=Object.fromEntries(Object.keys(names).map(id=>[id,{bounds:[0,0,30,30],cells:[{x:0,z:0,w:30,h:30}],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(900,3).toString('base64'),markers:[]}]));
 const door=(key,x,z,target,arrival)=>({key,type:'warp',status:'linked',x,z,target,arrival,reciprocal:true});
 for(const [id,a,key,x,z,b,rev,xx,zz] of rows){if(!a)continue;rooms[a].markers.push(door(key,x,z,b,[xx,zz]));rooms[b].markers.push(door(rev,xx,zz,a,[x,z]));}
 const client={async section(code,id,sha){assert.equal(code,region);assert.equal(sha,release);return {section:rooms[id]}}};let prior=null;
 for(const [id,a,key,x,z,b,rev,xx,zz,walk] of rows){
  const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,a?'exits':'rooms',id]));assert(goal);
  if(!a){assert.equal(goal.section,'24_82');assert(Q.guideRoomMatch(goal));assert.equal(Q.guideObjectiveMarker(goal,goal.section,rooms[goal.section].markers),null);prior=goal;continue;}
  assert.equal(goal.section,a);assert.equal(goal.target,b);assert.equal(goal.key,key);assert.equal(goal.referenceMapOnly,!walk);
  const args={client,region,release,directory,targets:{goal,prior,hasPrior:!!prior},matcher:Q.guideWarpMarker,objectiveMatcher:Q.guideObjectiveMarker},result=await V.verifyGuideExitTargets(args);assert.equal(result.exitRelease,release);assert.equal(!!result.priorExitEntry,walk);
  assert.equal(await V.verifyGuideExitTargets({...args,directory:{...directory,names:{...names,[a]:'wrong'}}}),null);
  const end=Q.guideObjectiveMarker(goal,a,rooms[a].markers);assert(end);
  if(walk){for(const targets of [{goal,hasPrior:true},{goal,prior,hasPrior:false},{goal,prior,hasPrior:true,arrival:{}},{goal,prior:{...prior,id:'wrong'},hasPrior:true}])assert.equal((await V.verifyGuideExitTargets({...args,targets})).priorExitEntry,undefined);}
  const back=rooms[b].markers.find(m=>m.key===rev);back.x++;assert.equal(await V.verifyGuideExitTargets(args),null);back.x--;prior=goal;
 }
});

test('Aqua Hideout verifies the real ordered panel/stair pairs including same-floor teleports, never the optional Master Ball detour',async()=>{
 const Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),fs=require('node:fs'),ref=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'))('Aqua Hideout','Hoenn');
 const region='BPEE',names={'24_23':'Aqua Hideout · 1F','24_24':'Aqua Hideout · B1F','24_25':'Aqua Hideout · B2F'},directory={unit:1,names,groups:{'Aqua Hideout':Object.keys(names)}};
 const rows=[['aqua-hideout-down-1f','24_23','w2',22,1,'24_24','w0',29,1],['aqua-hideout-left-panel','24_24','w5',27,4,'24_24','w8',3,15],['aqua-hideout-southeast-panel','24_24','w10',32,19,'24_24','w6',20,4],['aqua-hideout-down-central','24_24','w1',18,1,'24_25','w0',18,1],['aqua-hideout-northeast-panel','24_25','w3',31,8,'24_25','w5',5,8],['aqua-hideout-up-west','24_25','w2',3,3,'24_24','w3',3,3],['aqua-hideout-down-west','24_24','w2',12,1,'24_25','w1',12,1],['aqua-hideout-dock-panel','24_25','w4',8,8,'24_25','w8',31,17]];
 const rooms=Object.fromEntries(Object.keys(names).map(id=>[id,{bounds:[0,0,51,30],cells:[{x:0,z:0,w:51,h:30}],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(1530,3).toString('base64'),markers:[]}]));
 const door=(key,x,z,target,arrival)=>({key,type:'warp',status:'linked',x,z,target,arrival,reciprocal:true});
 for(const [id,a,key,x,z,b,rev,xx,zz] of rows){rooms[a].markers.push(door(key,x,z,b,[xx,zz]));rooms[b].markers.push(door(rev,xx,zz,a,[x,z]));}
 rooms['24_24'].markers.push(door('w9',3,20,'24_24',[45,3]),door('w12',45,3,'24_24',[3,20]));
 const client={async section(code,id,sha){assert.equal(code,region);assert.equal(sha,release);return {section:rooms[id]}}};let prior=null;
 for(const [id,a,key,x,z,b,rev,xx,zz] of rows){
  const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'exits',id])),walk=!!prior;assert(goal);assert.equal(goal.section,a);assert.equal(goal.target,b);assert.equal(goal.key,key);assert.equal(goal.referenceMapOnly,!walk);
  const args={client,region,release,directory,targets:{goal,prior,hasPrior:!!prior},matcher:Q.guideWarpMarker,objectiveMatcher:Q.guideObjectiveMarker},result=await V.verifyGuideExitTargets(args);assert.equal(result.exitRelease,release);assert.equal(!!result.priorExitEntry,walk);
  if(walk){for(const targets of [{goal,hasPrior:true},{goal,prior,hasPrior:false},{goal,prior,hasPrior:true,arrival:{}},{goal,prior:{...prior,id:'wrong'},hasPrior:true},{goal,prior:{...prior,goal:{...prior.goal,key:'w9'}},hasPrior:true}])assert.equal((await V.verifyGuideExitTargets({...args,targets})).priorExitEntry,undefined);}
  const back=rooms[b].markers.find(m=>m.key===rev);back.x++;assert.equal(await V.verifyGuideExitTargets(args),null);back.x--;prior=goal;
 }
});

test('Galactic warehouse and HQ distinct Guide routes validate all sixteen exact portal transitions and nine preceding-room approaches',async()=>{
 const Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),fs=require('node:fs'),lookup=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const region='CPUE',names={"310":"Galactic HQ · B2F","309":"Galactic HQ · B1F","305":"Galactic HQ · 1F","306":"Galactic HQ · 2F","569":"Galactic HQ · Hall","307":"Galactic HQ · 3F","308":"Galactic HQ · 4F","497":"Galactic HQ · laboratory","494":"Galactic HQ · Control room"},directory={unit:32,names,groups:{'Galactic HQ':Object.keys(names)}};
 const rows=[["warehouse-east-stairs","Galactic Warehouse","310","w1",81,3,"309","w1",3,7,false],["warehouse-up-b1f","Galactic Warehouse","309","w0",11,3,"305","w7",46,3,true],["warehouse-west-panel","Galactic Warehouse","305","w10",39,3,"305","w11",32,3,true],["warehouse-next-panel","Galactic Warehouse","305","w12",36,8,"305","w13",1,8,true],["warehouse-up-1f","Galactic Warehouse","305","w3",4,3,"306","w0",7,3,true],["warehouse-2f-west-panel","Galactic Warehouse","306","w5",1,3,"306","w6",17,5,true],["warehouse-down-2f","Galactic Warehouse","306","w1",24,3,"305","w5",27,3,true],["warehouse-down-to-key","Galactic Warehouse","305","w6",11,3,"310","w0",50,3,true],["hq-enter-2f","Team Galactic HQ","305","w4",19,14,"306","w2",10,11,false],["hq-meeting-panel","Team Galactic HQ","306","w10",29,13,"569","w0",24,6,false],["hq-hall-west-panel","Team Galactic HQ","569","w1",1,12,"306","w9",52,6,false],["hq-rest-room-stairs","Team Galactic HQ","306","w4",50,3,"307","w1",47,3,true],["hq-3f-west-panel","Team Galactic HQ","307","w4",15,13,"307","w3",6,14,false],["hq-cyrus-stairs","Team Galactic HQ","307","w2",10,11,"308","w0",3,15,true],["hq-lab-panel","Team Galactic HQ","308","w1",22,3,"497","w0",1,11,false],["hq-control-room-door","Team Galactic HQ","497","w1",36,2,"494","w0",8,13,false]];
 const rooms=Object.fromEntries(Object.keys(names).map(id=>[id,{bounds:[0,0,3,1],cells:[{x:0,z:0},{x:1,z:0},{x:2,z:0}],complete_terrain:true,walkGridUnit:32,walkGrid:Buffer.alloc(3072,3).toString('base64'),markers:[]}]));
 const door=(key,x,z,target,arrival)=>({key,type:'warp',status:'linked',x,z,target,arrival,reciprocal:true});
 const add=(id,m)=>{const old=rooms[id].markers.find(x=>x.key===m.key);if(old)assert.deepEqual(old,m);else rooms[id].markers.push(m)};
 for(const [id,area,a,key,x,z,b,rev,xx,zz] of rows){add(a,door(key,x,z,b,[xx,zz]));add(b,door(rev,xx,zz,a,[x,z]));}
 const client={async section(code,id,sha){assert.equal(code,region);assert.equal(sha,release);return {section:rooms[id]}}};let prior=null;
 for(const [id,area,a,key,x,z,b,rev,xx,zz,walk] of rows){
  const ref=lookup(area,'Sinnoh'),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'exits',id]));assert(goal);assert.equal(goal.section,a);assert.equal(goal.target,b);assert.equal(goal.key,key);assert.equal(goal.referenceMapOnly,!walk);
  const args={client,region,release,directory,targets:{goal,prior,hasPrior:!!prior},matcher:Q.guideWarpMarker,objectiveMatcher:Q.guideObjectiveMarker},result=await V.verifyGuideExitTargets(args);assert.equal(result.exitRelease,release);assert.equal(!!result.priorExitEntry,walk,id);
  if(walk){for(const targets of [{goal,hasPrior:true},{goal,prior,hasPrior:false},{goal,prior,hasPrior:true,arrival:{}},{goal,prior:{...prior,id:'wrong'},hasPrior:true},{goal,prior:{...prior,area:'Wrong room'},hasPrior:true}])assert.equal((await V.verifyGuideExitTargets({...args,targets})).priorExitEntry,undefined);}
  assert.equal(await V.verifyGuideExitTargets({...args,targets:{goal:{...goal,area:'Wrong area'}}}),null);
  const back=rooms[b].markers.find(m=>m.key===rev);back.x++;assert.equal(await V.verifyGuideExitTargets(args),null);back.x--;prior=goal;
 }
});

test('Silph Co. Card Key follows the exact return panel and Magma Hideout keeps unsafe chamber walks unpainted',async()=>{
 const Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),L=require('../beta-map-content-links.cjs'),fs=require('node:fs'),lookup=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const rows=[["silph-card-panel-out","Kanto","Silph Co.","1_51","w3",10,20,"1_55","w1",22,18],["silph-card-panel-back","Kanto","Silph Co.","1_55","w1",22,18,"1_51","w3",10,20],["silph-card-exit-panel","Kanto","Silph Co.","1_51","w3",10,20,"1_55","w1",22,18],["silph-card-return-panel","Kanto","Silph Co.","1_55","w1",22,18,"1_51","w3",10,20],["silph-rival-panel","Kanto","Silph Co.","1_49","w2",13,14,"1_53","w4",5,4],["silph-boardroom-panel","Kanto","Silph Co.","1_53","w1",5,8,"1_57","w1",2,5],["magma-hideout-first-door","Hoenn","Magma Hideout","24_86","w1",25,34,"24_87","w1",8,2],["magma-hideout-second-door","Hoenn","Magma Hideout","24_87","w2",17,33,"24_89","w2",23,3],["magma-hideout-maxie-door","Hoenn","Magma Hideout","24_89","w0",7,21,"24_91","w0",46,7]],names={"1_51":"Silph Co. · 5F","1_55":"Silph Co. · 9F","1_49":"Silph Co. · 3F","1_53":"Silph Co. · 7F","24_86":"Magma Hideout · 1F","24_87":"Magma Hideout · 2F room 1","24_89":"Magma Hideout · 3F room 1","1_57":"Silph Co. · 11F","24_91":"Magma Hideout · 4F"},groups={'Silph Co.':[],'Magma Hideout':[]},rooms={};
 const mkRoom=id=>rooms[id]??={bounds:[0,0,60,40],complete_terrain:true,cells:[{x:0,z:0,w:60,h:40}],walkGridUnit:1,walkGrid:Buffer.alloc(2400,3).toString('base64'),markers:[]};
 const door=(key,x,z,target,arrival)=>({key,type:'warp',status:'linked',x,z,target,arrival,reciprocal:true});
 const add=(id,m)=>{const r=mkRoom(id),old=r.markers.find(x=>x.key===m.key);if(old)assert.deepEqual(old,m);else r.markers.push(m)};
 for(const [id,region,area,a,key,x,z,b,rev,xx,zz] of rows){for(const k of [a,b])if(!groups[area].includes(k))groups[area].push(k);add(a,door(key,x,z,b,[xx,zz]));add(b,door(rev,xx,zz,a,[x,z]));}
 const p=L.regionalRecords.find(r=>r.code==='BPRE'&&r.id==='5f-card-key'&&r.area==='Silph Co.');assert(p);const item=L.regionalMarkerAnnotation(p.code,p.section,{key:p.key,type:p.type,role:p.role,script:p.script,graphics:p.graphics,x:p.x,z:p.z,nativeItemName:p.originalName});rooms['1_51'].markers.push(item);
 const client={async section(code,id,sha){assert.equal(sha,release);return {section:rooms[id]}}},directory={unit:1,names,groups};
 for(const [id,region,area,a,key,x,z,b,rev] of rows){const ref=lookup(area,region),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'exits',id]));assert(goal&&goal.key===key&&goal.section===a&&goal.target===b);const code=region==='Kanto'?'BPRE':'BPEE',args={client,region:code,release,directory,targets:{goal},matcher:Q.guideWarpMarker,objectiveMatcher:Q.guideObjectiveMarker};assert.equal((await V.verifyGuideExitTargets(args)).exitRelease,release);const back=rooms[b].markers.find(r=>r.key===rev);back.x++;assert.equal(await V.verifyGuideExitTargets(args),null);back.x--;}
 const ref=lookup('Silph Co.','Kanto'),desc=(k,id)=>Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,k,id])),goal=desc('items','5f-card-key'),prior=desc('exits','silph-card-panel-back'),args={client,region:'BPRE',release,directory,targets:{goal,prior,hasPrior:true},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker};
 const j=await V.planGuidePortalConnection(args);assert(j?.priorPassageArrival&&j.from==='1_51'&&j.to==='1_51'&&j.destinationLeg);
 for(const targets of [{goal,prior,hasPrior:false},{goal,prior:desc('exits','silph-card-panel-out'),hasPrior:true},{goal,prior,hasPrior:true,arrival:{}},{goal,prior:{...prior,reciprocal:{...prior.reciprocal,x:0}},hasPrior:true}])assert.equal(await V.planGuidePortalConnection({...args,targets}),null);
 const back=rooms['1_51'].markers.find(m=>m.key==='w3');back.conditional=true;assert.equal(await V.planGuidePortalConnection(args),null);delete back.conditional;item.referenceMapOnly=true;assert.equal(await V.planGuidePortalConnection(args),null);
});

test('Mansion and Victory Road verify seven staircase pairs, two room-only puzzles and the north exit with an exact preceding approach',async()=>{
 const Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),fs=require('node:fs'),lookup=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const rows=[["mansion-main-stairs","Pokémon Mansion","exits","1_59","w3",10,13,"1_60","w2",6,14],["mansion-north-stairs","Pokémon Mansion","exits","1_60","w0",9,3,"1_61","w0",8,3],["mansion-west-drop","Pokémon Mansion","rooms","1_61",null,null,null,null,null,null,null],["mansion-basement-stairs","Pokémon Mansion","exits","1_59","w4",25,27,"1_62","w0",34,29],["victory-road-first-ladder","Victory Road","exits","1_39","w0",3,2,"1_40","w0",1,9],["victory-road-second-ladder","Victory Road","exits","1_40","w1",3,3,"1_41","w0",5,2],["victory-road-boulder-drop","Victory Road","rooms","1_41",null,null,null,null,null,null,null],["victory-road-return-ladder","Victory Road","exits","1_40","w2",34,9,"1_41","w1",34,9],["victory-road-final-ladder","Victory Road","exits","1_41","w2",37,10,"1_40","w3",38,9],["kanto-victory-road-cross","Victory Road","exits","1_40","w6",48,12,"3_42","w1",18,28]],names={"1_59":"Pokémon Mansion · 1F","1_60":"Pokémon Mansion · 2F","1_61":"Pokémon Mansion · 3F","1_39":"Victory Road · 1F","1_40":"Victory Road · 2F","1_41":"Victory Road · 3F","1_62":"Pokémon Mansion · B1F","3_42":"Route 23","3_8":"Cinnabar Island"},groups={'Pokémon Mansion':['1_59','1_60','1_61','1_62'],'Victory Road':['1_39','1_40','1_41'],'Cinnabar Island':['3_8'],'Route 23':['3_42']},rooms={};
 const mkRoom=id=>rooms[id]??={bounds:[0,0,60,50],complete_terrain:true,cells:[{x:0,z:0,w:60,h:50}],walkGridUnit:1,walkGrid:Buffer.alloc(3000,3).toString('base64'),markers:[]};
 const door=(key,x,z,target,arrival)=>({key,type:'warp',status:'linked',x,z,target,arrival,reciprocal:true});
 const add=(id,m)=>{const r=mkRoom(id),old=r.markers.find(x=>x.key===m.key);if(old)assert.deepEqual(old,m);else r.markers.push(m)};
 for(const [id,area,kind,a,key,x,z,b,rev,xx,zz] of rows){mkRoom(a);if(kind==='rooms')continue;add(a,door(key,x,z,b,[xx,zz]));add(b,door(rev,xx,zz,a,[x,z]));}
 add('1_59',door('w1',8,33,'3_8',[8,3]));add('3_8',door('w0',8,3,'1_59',[8,33]));
 const client={async section(code,id,sha){assert.equal(code,'BPRE');assert.equal(sha,release);return {section:rooms[id]}}},directory={unit:1,names,groups};let prior=null;
 for(const [id,area,kind,a,key,x,z,b,rev] of rows){const ref=lookup(area,'Kanto'),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,kind,id]));assert(goal);if(kind==='rooms'){assert.equal(V.guideRoomSection(directory,goal,Q.guideRoomMatch),a);assert.equal(Q.guideObjectiveMarker(goal,a,rooms[a].markers),null);prior=goal;continue;}
  assert.equal(goal.key,key);assert.equal(goal.section,a);assert.equal(goal.target,b);
  const prev=prior?.area===area?prior:null,args={client,region:'BPRE',release,directory,targets:{goal,prior:prev,hasPrior:!!prev},matcher:Q.guideWarpMarker,objectiveMatcher:Q.guideObjectiveMarker},result=await V.verifyGuideExitTargets(args);assert.equal(result.exitRelease,release,id);
  const expectPrior=['mansion-north-stairs','kanto-victory-road-cross'].includes(id);assert.equal(!!result.priorExitEntry,expectPrior,id);
  if(id==='mansion-main-stairs')assert.equal(result.entryVerified,true);
  if(expectPrior){for(const targets of [{goal,hasPrior:true},{goal,prior:prev,hasPrior:false},{goal,prior:{...prev,id:'wrong'},hasPrior:true},{goal,prior:prev,hasPrior:true,arrival:{}}])assert.equal((await V.verifyGuideExitTargets({...args,targets})).priorExitEntry,undefined);}
  const back=rooms[b].markers.find(r=>r.key===rev);back.x++;assert.equal(await V.verifyGuideExitTargets(args),null);back.x--;prior=goal;
 }
});

test('Anonymous rescue and forest chase battle cards select the reviewed room without assigning a trainer tile',()=>{
 const Q=require('../v5-map-npc-card.js'),L=require('../beta-map-content-links.cjs'),fs=require('node:fs'),lookup=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 for(const spec of [{"area":"Wellspring Cave","zone":324,"floor":"1F","room":"plasma-wellspring-room","groupId":"interaction:unova:wellspring-cave:plasma-rescue","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","trainerSource":"https://www.youtube.com/watch?v=FQnWFZ_UYdY&t=1720s","trainerIds":["npc:unova:team-plasma-grunt-1","npc:unova:team-plasma-grunt-2","npc:unova:team-plasma-grunt-3"],"actorKeys":["324:actor:2","324:actor:3","324:actor:4","324:actor:5"],"viewWidth":1,"viewHeight":1,"requireActors":true},{"area":"Pinwheel Forest","zone":155,"floor":"Inner","room":"plasma-pinwheel-room","groupId":"interaction:unova:pinwheel-forest:plasma-chase","kind":"Story encounter","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","trainerSource":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","trainerIds":["npc:unova:pinwheel-forest:grunt1","npc:unova:pinwheel-forest:grunt2","npc:unova:pinwheel-forest:grunt3","npc:unova:pinwheel-forest:grunt4"],"actorKeys":["155:actor:5","155:actor:24","155:actor:25"],"viewWidth":4,"viewHeight":3,"requireActors":true}]){
  const ref=lookup(spec.area,'Unova'),views=[{kind:'native',zone:spec.zone,label:'Section '+spec.zone,w:spec.viewWidth,h:spec.viewHeight,cells:Array.from({length:spec.viewWidth*spec.viewHeight},(_,i)=>({x:i%spec.viewWidth,y:Math.floor(i/spec.viewWidth),size:1})),markers:spec.actorKeys.map(k=>{const r=L.records.find(r=>r.area===spec.area&&r.key===k);assert(r);return {key:k,type:r.type,script:r.script,...L.markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})}})}];
  const goal=id=>JSON.stringify([ref.routeId,'trainers',id]);
  for(const id of spec.trainerIds){const d=Q.guideObjectiveDescriptor(ref,goal(id));assert.equal(d.kind,'rooms');assert.equal(d.section,String(spec.zone));assert.equal(Q.unovaGuideRoomIndex(d,views,'v122'),0);assert.equal(Q.guideObjectiveMarker(d,d.section,views[0].markers),null);}
  const d=Q.guideObjectiveDescriptor(ref,goal(spec.trainerIds[0]));assert.equal(Q.unovaGuideRoomIndex(d,[{...views[0],markers:views[0].markers.slice(1)}],'v122'),null);assert.equal(Q.unovaGuideRoomIndex(d,[{...views[0],markers:[...views[0].markers,{...views[0].markers[0],referenceMapOnly:false}]}],'v122'),null);assert.equal(Q.unovaGuideRoomIndex(d,[{...views[0],cells:views[0].cells.slice(1)}],'v122'),null);
  const bad=structuredClone(ref);bad.trainers.find(t=>t.id===spec.trainerIds[0]).floor='Wrong floor';assert.equal(Q.guideObjectiveDescriptor(bad,goal(spec.trainerIds[0])),null);
 }
});
test('Original Rocket group floors retain distinct completion IDs and reject mismatched role links',()=>{
 const Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),fs=require('node:fs'),lookup=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 for(const spec of [{"region":"Kanto","area":"Mt. Moon","room":"rocket-moon-b2f-room","floor":"B2F","trainerIds":["npc:kanto:mt-moon:grunt-3","npc:kanto:mt-moon:grunt-4"],"roleKeys":["1_3:object3","1_3:object4"],"roleIds":["map-battle-role:bpre:1_3:object3","map-battle-role:bpre:1_3:object4"],"roleSource":"https://pokemmo.shoutwiki.com/w/index.php?title=Mt._Moon&oldid=66620"},{"region":"Johto","area":"Slowpoke Well","room":"rocket-well-b1f-room","trainerSource":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","trainerIds":["npc:johto:slowpoke-well:grunt-1","npc:johto:slowpoke-well:grunt-2","npc:johto:slowpoke-well:grunt-3"],"roleKeys":["177:o1","177:o2","177:o3"],"roleIds":["map-battle-role:ipke:177:o1","map-battle-role:ipke:177:o2","map-battle-role:ipke:177:o3"],"roleSource":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/"}]){
  const ref=lookup(spec.area,spec.region),id=spec.region==='Kanto'?'1_3':'177',label=spec.region==='Kanto'?'Mt. Moon · B2F':'Slowpoke Well · B1F',directory={names:{[id]:label},groups:{[spec.area]:[id]},unit:spec.region==='Kanto'?1:32},goal=id=>JSON.stringify([ref.routeId,'trainers',id]);
  for(const t of spec.trainerIds){const d=Q.guideObjectiveDescriptor(ref,goal(t));assert.equal(d.kind,'rooms');assert.equal(V.guideRoomSection(directory,d,Q.guideRoomMatch),id);assert.equal(Q.guideObjectiveMarker(d,id,[]),null);}
  const bad=structuredClone(ref);bad.mapInteractionLinks[spec.roleKeys[0]].npcId='wrong';assert.equal(Q.guideObjectiveDescriptor(bad,goal(spec.trainerIds[0])),null);
 }
});

test('Guidance Chamber exact completion targets open only the separate original chamber map',()=>{
 const fs=require('node:fs'),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js');
 const route=require('../routes/unova-mistralton-cave.json'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')),ref=read('Guidance Chamber'),parent=read('Mistralton Cave');
 const records=require('../beta-map-content-links.cjs').records.filter(r=>r.area==='Guidance Chamber'),ids=records.map(r=>r.id);
 assert.equal(records.length,5);
 assert.deepEqual(ref.mapObjectiveItemLinks.map(r=>r.id),ids);
 assert.ok(parent.mapObjectiveItemLinks.every(r=>!ids.includes(r.id)));
 for(const r of records){
  const key=JSON.stringify([route.id,'items',r.id]),target={keys:[key],action:{kind:'items',key}};
  assert.deepEqual(C.guideMapStepLocation(route,target),{area:'Guidance Chamber',goal:key,crossArea:true});
  assert.equal(C.guideMapStepLocation(route,{...target,done:true}),null);
  assert.notEqual(C.guideMapStepLocation(route,{keys:[key],action:null})?.area,'Guidance Chamber');
  for(const patch of [{floor:'1F'},{identityUnknown:true},{stageUnresolved:true},{reportedUnavailable:true},{name:'Wrong item'}]){
   assert.equal(C.guideMapStepLocation({...route,items:route.items.map(i=>i.id===r.id?{...i,...patch}:i)},target),null);
  }
  assert.equal(C.guideMapStepLocation({...route,items:[...route.items,route.items.find(i=>i.id===r.id)]},target),null);
  const d=Q.guideObjectiveDescriptor(ref,key);
  assert.equal(d.key,r.key);assert.equal(d.section,'335');assert.equal(d.script,r.script);
  assert.equal(Q.guideObjectiveDescriptor(parent,key),null);
  assert.equal(Q.guideObjectiveDescriptor({...ref,requestedArea:'Mistralton Cave'},key),null);
  assert.equal(Q.guideObjectiveDescriptor({...ref,mapObjectiveItemLinks:[...ref.mapObjectiveItemLinks,ref.mapObjectiveItemLinks.find(x=>x.id===r.id)]},key),null);
  assert.equal(Q.guideObjectiveDescriptor({...ref,mapObjectiveItemLinks:ref.mapObjectiveItemLinks.map(x=>x.id===r.id?{...x,script:0}:x)},key),null);
  const marker={key:r.key,type:r.type,script:r.script,x:(r.anchor[2]+.5)/32,y:(r.anchor[3]+.5)/32,...require('../beta-map-content-links.cjs').markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})};
  assert.equal(Q.guideObjectiveMarker(d,335,[marker]),marker);
  assert.equal(Q.guideObjectiveMarker(d,334,[marker]),null);
  assert.equal(Q.guideObjectiveMarker(d,335,[marker,marker]),null);
 }
 assert.equal(Q.guideObjectiveDescriptor(ref,JSON.stringify([route.id,'items','repel'])),null);
});

test('Held trade and loan rewards show exact original houses without separate pickup or inferred access',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 for(const [area,item,section,label,actor] of [['Violet City','trade-persim','162','Violet City · Bellsprout–Onix trade house','162:o1'],['Olivine City','cheri','228','Olivine City · North house','228:o0'],['Blackthorn City','smoke-ball','290','Blackthorn City · East house','290:o0'],['Cianwood City','berry-juice','232','Cianwood City · Kirk’s house','232:o0']]){
  const ref=read(area,'Johto'),key=JSON.stringify([ref.routeId,'items',item]),d=Q.guideObjectiveDescriptor(ref,key),directory={names:{[section]:label},groups:{[area]:[section]},unit:32};
  assert.equal(d.kind,'rooms');assert.equal(d.section,section);assert.equal(V.guideRoomSection(directory,d,Q.guideRoomMatch),section);assert.equal(Q.guideObjectiveMarker(d,section,[]),null);
  assert.equal(V.guideRoomSection({...directory,names:{[section]:'Unreviewed house'}},d,Q.guideRoomMatch),null);
  const bad=structuredClone(ref);bad.mapInteractionLinks[actor].giftIds=[item];assert.equal(Q.guideObjectiveDescriptor(bad,key),null);
  const wrong=structuredClone(ref);
  if(item==='berry-juice')wrong.npcs.find(n=>n.id===wrong.mapInteractionLinks[actor].npcId).kind='Gift / reward reference';else wrong.trades.find(t=>t.itemKey===key).gender='male';
  assert.equal(Q.guideObjectiveDescriptor(wrong,key),null);
 }
});
test('Three canonical Shadow Triad rewards select the same reviewed original bridge scene only',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),L=require('../beta-map-content-links.cjs'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')),ref=read('Marvelous Bridge');
 const records=L.records.filter(r=>r.area==='Marvelous Bridge'&&r.id==='interaction:unova:marvelous-bridge:shadow-triad');
 const cells=Array.from({length:12},(_,i)=>({x:i%6,y:Math.floor(i/6),size:1}));
 const v={kind:'native',zone:263,label:'Section 263',w:6,h:2,cells,markers:records.map(r=>({key:r.key,type:r.type,script:r.script,conditional:true,...L.markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})}))};
 const wrong={...v,zone:303,label:'Section 303',markers:[]};
 assert.equal(records.length,3);
 for(const id of ['adamant-orb','lustrous-orb','griseous-orb']){
  const key=JSON.stringify([ref.routeId,'items',id]),d=Q.guideObjectiveDescriptor(ref,key);assert.equal(d.kind,'rooms');assert.equal(d.section,'263');
  assert.equal(Q.unovaGuideRoomIndex(d,[wrong,v],'v122'),1);assert.equal(Q.guideObjectiveMarker(d,'263',v.markers),null);
  assert.equal(Q.unovaGuideRoomIndex(d,[{...v,cells:cells.slice(1)}],'v122'),null);
  assert.equal(Q.unovaGuideRoomIndex(d,[{...v,markers:v.markers.slice(1)}],'v122'),null);
  assert.equal(Q.unovaGuideRoomIndex(d,[v,v],'v122'),null);
  assert.equal(Q.unovaGuideRoomIndex(d,[v],'v121'),null);
  const bad=structuredClone(ref);delete bad.mapInteractionLinks['263:actor:0'];assert.equal(Q.guideObjectiveDescriptor(bad,key),null);
 }
});

test('Chamber pickup pages use confirmed field access and independent run-scoped completion',()=>{
 const C=require('../v5-challenge.js'),R=require('../v5-route-tools.js'),A=require('../v5-story-evidence.js'),r=require('../routes/unova-mistralton-cave.json');
 const ids=['revive','great-guidance','dusk','rare','carbos'],keys=ids.map(id=>JSON.stringify([r.id,'items',id]));
 const run=C.newRun({id:'chamber-completion',name:'Chamber completion',at:Date.now()-10000,mode:'completion'}),access=['Surf','Strength','Rock Smash'];
 const steps=(h,abilities=access,mode=run)=>C.guideCompletionSteps(mode,r,C.areaObjectives(mode,r,A.checks(h,mode),R,abilities),R).filter(x=>keys.includes(x.keys[0]));
 assert.equal(steps([],[]).length,0);assert.equal(steps([],['Surf','Strength']).length,0);
 assert.equal(steps([],access,{...run,rules:C.rules({mode:'story'})}).length,0);
 assert.deepEqual(steps([]).map(x=>x.keys[0]),keys);
 let h=[];
 for(const key of keys){
  const step=steps(h).find(s=>s.keys[0]===key);assert.deepEqual(step.action,{kind:'items',key});assert.deepEqual(C.guideMapStepLocation(r,step),{area:'Guidance Chamber',goal:key,crossArea:true});
  h=A.record(h,run,r,R,C,{objective:key,at:run.startedAt+h.length+1,confirmed:true,evidence:'Synthetic reviewed collection',kind:'item-collected',actionCompleted:true});
  assert.equal(steps(h).find(s=>s.keys[0]===key).done,true);
 }
 assert.equal(h.length,5);assert.ok(steps(h).every(s=>s.done&&!s.action));
 const another={...run,id:'different-run'};assert.ok(steps(h,access,another).every(s=>!s.done&&s.action));
});


test('74 unresolved story battle cards retain independent identities and open 27 source-reviewed floors',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 const specs=[["Kanto","Silph Co.","1_51","Silph Co.","Silph Co. · 5F",["npc:kanto:silph-co:5f-team-rocket-grunt-a","npc:kanto:silph-co:5f-team-rocket-grunt-b"],["1_51:object0","1_51:object4"],[]],["Kanto","Silph Co.","1_53","Silph Co.","Silph Co. · 7F",["npc:kanto:silph-co:7f-team-rocket-grunt-a","npc:kanto:silph-co:7f-team-rocket-grunt-c"],["1_53:object2","1_53:object3"],[]],["Kanto","Silph Co.","1_55","Silph Co.","Silph Co. · 9F",["npc:kanto:silph-co:9f-team-rocket-grunt-a","npc:kanto:silph-co:9f-team-rocket-grunt-b"],["1_55:object1","1_55:object3"],[]],["Kanto","Rocket Game Corner","1_42","Rocket Hideout","Rocket Hideout · B1F",["npc:kanto:rocket-game-corner:team-rocket-grunt-2","npc:kanto:rocket-game-corner:team-rocket-grunt-3"],["1_42:object0","1_42:object1"],[]],["Kanto","Rocket Game Corner","1_45","Rocket Hideout","Rocket Hideout · B4F",["npc:kanto:rocket-game-corner:team-rocket-grunt-12","npc:kanto:rocket-game-corner:team-rocket-grunt-13"],["1_45:object4","1_45:object5"],[]],["Johto","Goldenrod Radio Tower","186","Radio Tower","Radio Tower · 2F",["npc:johto:goldenrod-radio-tower:team-rocket-grunt-3-2f","npc:johto:goldenrod-radio-tower:team-rocket-grunt-4-2f"],["186:o5","186:o7"],[]],["Johto","Goldenrod Radio Tower","187","Radio Tower","Radio Tower · 3F",["npc:johto:goldenrod-radio-tower:team-rocket-grunt-2-3f"],["187:o1"],[]],["Johto","Goldenrod Radio Tower","188","Radio Tower","Radio Tower · 4F",["npc:johto:goldenrod-radio-tower:team-rocket-grunt-1-4f","npc:johto:goldenrod-radio-tower:team-rocket-grunt-2-4f"],["188:o1"],[]],["Sinnoh","Mt. Coronet","209","Mt. Coronet","Mt. Coronet · 3F",["npc:sinnoh:mt-coronet:galactic-grunt-3f-a","npc:sinnoh:mt-coronet:galactic-grunt-3f-b"],["209:o0","209:o1"],[]],["Sinnoh","Mt. Coronet","216","Mt. Coronet","Mt. Coronet · 1F tunnel room",["npc:sinnoh:mt-coronet:galactic-grunt-1f-summit-tunnel-a","npc:sinnoh:mt-coronet:galactic-grunt-1f-summit-tunnel-b","npc:sinnoh:mt-coronet:galactic-grunt-1f-summit-tunnel-c"],["216:o13","216:o14","216:o15"],[]],["Johto","Team Rocket HQ","247","Team Rocket HQ","Team Rocket HQ · section 247",["npc:johto:team-rocket-hq:b1f-team-rocket-grunt-a","npc:johto:team-rocket-hq:b1f-team-rocket-grunt-b","npc:johto:team-rocket-hq:b1f-team-rocket-grunt-c","npc:johto:team-rocket-hq:b1f-team-rocket-grunt-d","npc:johto:team-rocket-hq:b1f-team-rocket-grunt-e","npc:johto:team-rocket-hq:b1f-team-rocket-grunt-f","npc:johto:team-rocket-hq:b1f-team-rocket-grunt-g","npc:johto:team-rocket-hq:b1f-team-rocket-grunt-h","npc:johto:team-rocket-hq:b1f-team-rocket-grunt-i","npc:johto:team-rocket-hq:b1f-team-rocket-grunt-j"],["247:o6"],["b1f-up-grade","b1f-nugget"]],["Johto","Team Rocket HQ","248","Team Rocket HQ","Team Rocket HQ · section 248",["npc:johto:team-rocket-hq:b2f-team-rocket-grunt-a","npc:johto:team-rocket-hq:b2f-team-rocket-grunt-b","npc:johto:team-rocket-hq:b2f-team-rocket-grunt-c"],["248:o2","248:o3","248:o4"],["b2f-full-heal","b2f-tm-gunk-shot"]],["Johto","Team Rocket HQ","249","Team Rocket HQ","Team Rocket HQ · section 249",["npc:johto:team-rocket-hq:b3f-team-rocket-grunt-a","npc:johto:team-rocket-hq:b3f-team-rocket-grunt-b"],["249:o3","249:o4"],["b3f-x-special","b3f-full-heal"]],["Hoenn","Aqua Hideout","24_23","Aqua Hideout","Aqua Hideout · 1F",["npc:hoenn:aqua-hideout:team-aqua-grunt-1"],["24_23:object2"],[]],["Hoenn","Aqua Hideout","24_24","Aqua Hideout","Aqua Hideout · B1F",["npc:hoenn:aqua-hideout:team-aqua-grunt-2","npc:hoenn:aqua-hideout:team-aqua-grunt-3","npc:hoenn:aqua-hideout:team-aqua-grunt-4","npc:hoenn:aqua-hideout:team-aqua-grunt-6"],["24_24:object0","24_24:object1","24_24:object3","24_24:object8"],["master-ball-1","muscle-band-2"]],["Hoenn","Aqua Hideout","24_25","Aqua Hideout","Aqua Hideout · B2F",["npc:hoenn:aqua-hideout:team-aqua-grunt-5","npc:hoenn:aqua-hideout:team-aqua-grunt-7","npc:hoenn:aqua-hideout:team-aqua-grunt-8"],["24_25:object1","24_25:object4","24_25:object5"],["nest-ball-3"]],["Hoenn","Magma Hideout","24_86","Magma Hideout","Magma Hideout · 1F",["npc:hoenn:magma-hideout:team-magma-grunt-1","npc:hoenn:magma-hideout:team-magma-grunt-6"],["24_86:object0","24_86:object2"],["rare-candy-6"]],["Hoenn","Magma Hideout","24_88","Magma Hideout","Magma Hideout · 2F room 2",["npc:hoenn:magma-hideout:team-magma-grunt-7","npc:hoenn:magma-hideout:team-magma-grunt-8","npc:hoenn:magma-hideout:team-magma-grunt-9","npc:hoenn:magma-hideout:team-magma-grunt-10"],["24_88:object0","24_88:object1","24_88:object3","24_88:object4"],["elixir-1","full-restore-3"]],["Hoenn","Magma Hideout","24_89","Magma Hideout","Magma Hideout · 3F room 1",["npc:hoenn:magma-hideout:team-magma-grunt-11","npc:hoenn:magma-hideout:team-magma-grunt-12"],["24_89:object0","24_89:object1"],["nugget-4"]],["Hoenn","Magma Hideout","24_90","Magma Hideout","Magma Hideout · 3F room 2",["npc:hoenn:magma-hideout:team-magma-grunt-13"],["24_90:object0"],["pp-max-5"]],["Hoenn","Magma Hideout","24_91","Magma Hideout","Magma Hideout · 4F",["npc:hoenn:magma-hideout:team-magma-grunt-14","npc:hoenn:magma-hideout:team-magma-grunt-15","npc:hoenn:magma-hideout:team-magma-grunt-16"],["24_91:object1","24_91:object2","24_91:object3"],["revive-7"]],["Hoenn","Seafloor Cavern","24_28","Seafloor Cavern","Seafloor Cavern · Room 1",["npc:hoenn:seafloor-cavern:team-aqua-grunt-1","npc:hoenn:seafloor-cavern:team-aqua-grunt-2"],["24_28:object3","24_28:object4"],[]],["Johto","Goldenrod Tunnel","201","Goldenrod City","Goldenrod City · section 201",["npc:johto:goldenrod-tunnel:team-rocket-grunt-5","npc:johto:goldenrod-tunnel:team-rocket-grunt-6","npc:johto:goldenrod-tunnel:team-rocket-grunt-9","npc:johto:goldenrod-tunnel:team-rocket-grunt-10"],["201:o0","201:o1","201:o2","201:o3"],["full-heal-1","smoke-ball-2"]],["Johto","Goldenrod Tunnel","202","Goldenrod City","Goldenrod City · Tunnel warehouse",["npc:johto:goldenrod-tunnel:team-rocket-grunt-11","npc:johto:goldenrod-tunnel:team-rocket-grunt-12","npc:johto:goldenrod-tunnel:team-rocket-grunt-13"],["202:o0","202:o1","202:o2"],["ultra-ball-3","max-ether-4","card-key-8"]],["Hoenn","Mt. Pyre","24_22","Mt. Pyre","Mt. Pyre · Summit",["npc:hoenn:mt-pyre:team-aqua-grunt-a","npc:hoenn:mt-pyre:team-aqua-grunt-b","npc:hoenn:mt-pyre:team-aqua-grunt-c","npc:hoenn:mt-pyre:team-aqua-grunt-d"],["24_22:object4","24_22:object3","24_22:object5","24_22:object6"],["summit-rare-candy-4","summit-super-potion-5"]],["Kanto","Rocket Warehouse","1_114","Rocket Warehouse","Rocket Warehouse · Rocket Warehouse",["npc:kanto:rocket-warehouse:team-rocket-grunt-1","npc:kanto:rocket-warehouse:team-rocket-grunt-3","npc:kanto:rocket-warehouse:team-rocket-admin-4","npc:kanto:rocket-warehouse:team-rocket-admin-5"],["1_114:object1","1_114:object4","1_114:object2","1_114:object3"],["hyper-potion-3","tm-toxic-spikes-5"]],["Sinnoh","Lake Verity","312","Lake Verity","Lake Verity · section 312",["npc:sinnoh:lake-verity:galactic-grunt-1-area","npc:sinnoh:lake-verity:galactic-grunt-4-area"],["312:o2","312:o3"],[]]];
 assert.equal(specs.length,27);assert.equal(new Set(specs.flatMap(s=>s[5])).size,74);
 for(const [region,area,section,group,label,ids,roles,anchors] of specs){
  const ref=read(area,region),directory={names:{[section]:label},groups:{[group]:[section]},unit:['Kanto','Hoenn'].includes(region)?1:32};
  for(const id of ids){
   const key=JSON.stringify([ref.routeId,'trainers',id]),d=Q.guideObjectiveDescriptor(ref,key);
   assert.equal(d?.kind,'rooms',id);assert.equal(d.section,section,id);assert.equal(d.roomOnly,true);assert.equal(V.guideRoomSection(directory,d,Q.guideRoomMatch),section);
   assert.equal(Q.guideObjectiveMarker(d,section,[]),null);
   assert.equal(V.guideRoomSection({...directory,names:{[section]:'Unreviewed floor'}},d,Q.guideRoomMatch),null);
   assert.equal(Q.guideObjectiveDescriptor({...ref,source:{...ref.source,url:'wrong'}},key),null);
   const bad=structuredClone(ref);bad.trainers.find(t=>t.id===id).floor='wrong';assert.equal(Q.guideObjectiveDescriptor(bad,key),null);
   const duplicate=structuredClone(ref);duplicate.trainers.push(duplicate.trainers.find(t=>t.id===id));assert.equal(Q.guideObjectiveDescriptor(duplicate,key),null);
   const link=structuredClone(ref);delete link.mapInteractionLinks[roles[0]];assert.equal(Q.guideObjectiveDescriptor(link,key),null);
   if(anchors.length){const a=structuredClone(ref),item=[...a.collectibles,...a.gifts].find(i=>i.id===anchors[0]);item.floor='wrong';assert.equal(Q.guideObjectiveDescriptor(a,key),null);}
  }
 }
});


test('Unova Victory Road marks eight exact reciprocal interior stairs without guessing cliffside access',()=>{
 const fs=require('node:fs'),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js'),R=require('../v5-route-tools.js'),A=require('../v5-story-evidence.js'),route=require('../routes/unova-victory-road.json'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')),ref=read('Victory Road'),pack=require('../reference/challenge-reference.json');
 const specs={"unova:victory-road|unova-vr-first-stair":{"routeId":"unova:victory-road","area":"Victory Road","name":"Climb the first cave staircase","kind":"exits","type":"door","view":{"zone":215,"matrix":null,"w":1,"h":2,"kind":"native"},"reverseView":{"zone":216,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"215:1","x":0.515625,"y":0.765625,"arrivalKey":"216:0","footprint":[1,1],"destination":{"name":"Victory Road","zone":216,"arrival":[0.390625,0.328125],"matrix":null}},"back":{"key":"216:0","x":0.390625,"y":0.328125,"arrivalKey":"215:1","footprint":[1,1],"destination":{"name":"Victory Road","zone":215,"arrival":[0.515625,0.765625],"matrix":null}},"note":"Original-map staircase reference. After passing the eight badge gates, enter the first cave and walk around the pool to the east-side stairs. Confirm after arriving in the room with Ace Trainer Shanta. The Surf pickup is separate. Exact path and current access remain unverified."},"unova:victory-road|unova-vr-east-cave-stair":{"routeId":"unova:victory-road","area":"Victory Road","name":"Climb the staircase in the eastern cave","kind":"exits","type":"door","view":{"zone":220,"matrix":null,"w":1,"h":1,"kind":"native"},"reverseView":{"zone":219,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"220:1","x":0.109375,"y":0.515625,"arrivalKey":"219:0","footprint":[1,1],"destination":{"name":"Victory Road","zone":219,"arrival":[0.359375,0.453125],"matrix":null}},"back":{"key":"219:0","x":0.359375,"y":0.453125,"arrivalKey":"220:1","footprint":[1,1],"destination":{"name":"Victory Road","zone":220,"arrival":[0.109375,0.515625],"matrix":null}},"note":"Original-map staircase reference. Pass Shanta and exit south. Slide through the first fence gap, stay on the right at the bottom and enter the eastern cave; walk around its pool to the western staircase. The outdoor slide and re-entry are text references only; confirm the staircase after arriving upstairs. Exact path and current access remain unverified."},"unova:victory-road|unova-vr-dwayne-stair":{"routeId":"unova:victory-road","area":"Victory Road","name":"Climb toward Ace Trainer Dwayne","kind":"exits","type":"door","view":{"zone":219,"matrix":null,"w":1,"h":1,"kind":"native"},"reverseView":{"zone":221,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"219:2","x":0.234375,"y":0.140625,"arrivalKey":"221:1","footprint":[1,1],"destination":{"name":"Victory Road","zone":221,"arrival":[0.234375,0.140625],"matrix":null}},"back":{"key":"221:1","x":0.234375,"y":0.140625,"arrivalKey":"219:2","footprint":[1,1],"destination":{"name":"Victory Road","zone":219,"arrival":[0.234375,0.140625],"matrix":null}},"note":"Original-map staircase reference. From the upstairs eastern-side chamber, take the north staircase toward Ace Trainer Dwayne. The hidden Ultra Ball is optional. Confirm after reaching his room. Exact path and current access remain unverified."},"unova:victory-road|unova-vr-west-cave-stair":{"routeId":"unova:victory-road","area":"Victory Road","name":"Climb the far-west cave staircase","kind":"exits","type":"door","view":{"zone":222,"matrix":null,"w":1,"h":1,"kind":"native"},"reverseView":{"zone":223,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"222:1","x":0.359375,"y":0.109375,"arrivalKey":"223:2","footprint":[1,1],"destination":{"name":"Victory Road","zone":223,"arrival":[0.171875,0.140625],"matrix":null}},"back":{"key":"223:2","x":0.171875,"y":0.140625,"arrivalKey":"222:1","footprint":[1,1],"destination":{"name":"Victory Road","zone":222,"arrival":[0.359375,0.109375],"matrix":null}},"note":"Original-map staircase reference. Leave Dwayne’s chamber to the south, then use the far-left cave at the higher ledge. Take the staircase to Black Belt Tyrone. The cliffside entrance is written guidance only; the marked original indoor staircase is the reference. Exact path and current access remain unverified."},"unova:victory-road|unova-vr-doctor-stair":{"routeId":"unova:victory-road","area":"Victory Road","name":"Climb to Doctor Logan’s room","kind":"exits","type":"door","view":{"zone":223,"matrix":null,"w":1,"h":1,"kind":"native"},"reverseView":{"zone":224,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"223:1","x":0.359375,"y":0.421875,"arrivalKey":"224:2","footprint":[1,1],"destination":{"name":"Victory Road","zone":224,"arrival":[0.265625,0.578125],"matrix":null}},"back":{"key":"224:2","x":0.265625,"y":0.578125,"arrivalKey":"223:1","footprint":[1,1],"destination":{"name":"Victory Road","zone":223,"arrival":[0.359375,0.421875],"matrix":null}},"note":"Original-map staircase reference. Pass Tyrone and take the staircase toward Doctor Logan. His battle and healing stop are separate optional interactions. Confirm after reaching the doctor’s room. Exact path and current access remain unverified."},"unova:victory-road|unova-vr-fifth-floor":{"routeId":"unova:victory-road","area":"Victory Road","name":"Climb above Doctor Logan","kind":"exits","type":"door","view":{"zone":224,"matrix":null,"w":1,"h":1,"kind":"native"},"reverseView":{"zone":225,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"224:1","x":0.421875,"y":0.203125,"arrivalKey":"225:1","footprint":[1,1],"destination":{"name":"Victory Road","zone":225,"arrival":[0.171875,0.390625],"matrix":null}},"back":{"key":"225:1","x":0.171875,"y":0.390625,"arrivalKey":"224:1","footprint":[1,1],"destination":{"name":"Victory Road","zone":224,"arrival":[0.421875,0.203125],"matrix":null}},"note":"Original-map staircase reference. Follow the upper path around the doctor’s room to the staircase to 5F; the Strength shortcut and Calcium detour are optional. Confirm after reaching 5F. Exact path and current access remain unverified."},"unova:victory-road|unova-vr-sixth-floor":{"routeId":"unova:victory-road","area":"Victory Road","name":"Climb to Ace Trainer David’s room","kind":"exits","type":"door","view":{"zone":225,"matrix":null,"w":1,"h":1,"kind":"native"},"reverseView":{"zone":226,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"225:2","x":0.234375,"y":0.140625,"arrivalKey":"226:2","footprint":[1,1],"destination":{"name":"Victory Road","zone":226,"arrival":[0.578125,0.515625],"matrix":null}},"back":{"key":"226:2","x":0.578125,"y":0.515625,"arrivalKey":"225:2","footprint":[1,1],"destination":{"name":"Victory Road","zone":225,"arrival":[0.234375,0.140625],"matrix":null}},"note":"Original-map staircase reference. Stay inside on 5F rather than dropping for optional items. Climb the next staircase to David’s room on 6F. Confirm after reaching 6F. Exact path and current access remain unverified."},"unova:victory-road|unova-vr-final-stair":{"routeId":"unova:victory-road","area":"Victory Road","name":"Climb the last staircase to 7F","kind":"exits","type":"door","view":{"zone":227,"matrix":null,"w":1,"h":2,"kind":"native"},"reverseView":{"zone":228,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"227:1","x":0.390625,"y":0.390625,"arrivalKey":"228:2","footprint":[1,1],"destination":{"name":"Victory Road","zone":228,"arrival":[0.421875,0.140625],"matrix":null}},"back":{"key":"228:2","x":0.421875,"y":0.140625,"arrivalKey":"227:1","footprint":[1,1],"destination":{"name":"Victory Road","zone":227,"arrival":[0.390625,0.390625],"matrix":null}},"note":"Original-map staircase reference. Use the eastern exit from David’s room and slide through the right-hand fence gap. Enter the cave and proceed north past Veteran Martell to the final upstairs passage. The outdoor slide is not pinned. Confirm after reaching 7F. Exact path and current access remain unverified."}},ids=Object.keys(specs).map(k=>k.split('|')[1]);
 assert.equal(ids.length,8);
 const run=C.newRun({id:'unova-victory-reference',name:'Victory Road reference',mode:'story',at:Date.now()-100000}),key=id=>JSON.stringify([route.id,'guide-action',id]),mark=(h,id)=>A.record(h,run,route,R,C,{objective:key(id),at:run.startedAt+h.length+1,confirmed:true,evidence:'Synthetic observed staircase',kind:'story-action',result:'sequence-completed',actionCompleted:true});
 let history=[];
 for(const [compound,s] of Object.entries(specs)){
  const id=compound.split('|')[1],goal=JSON.stringify([route.id,'exits',id]),d=Q.guideObjectiveDescriptor(ref,goal),action=C.guideActionTarget(route,key(id));
  assert.equal(action.result,'sequence-completed');assert.equal(C.guideMapObjectiveKey(route,key(id)),goal);assert.equal(d.section,String(s.view.zone));assert.equal(d.key,s.door.key);
  assert.equal(Q.guideObjectiveDescriptor({...ref,source:{url:'wrong'}},goal),null);
  const view=q=>({...q,cells:Array.from({length:q.w*q.h},(_,i)=>({x:i%q.w,y:Math.floor(i/q.w),size:1}))});
  const v=view(s.view),w=view(s.reverseView),door={...s.door,type:'warp',conditional:false},back={...s.back,type:'warp',conditional:false};
  assert(Q.guideStoryLandmarkView(d,v));assert(Q.guideStoryLandmarkView(d,w,true));assert.equal(Q.guideStoryLandmarkView(d,{...v,cells:v.cells.slice(1)}),false);assert.equal(Q.guideStoryLandmarkView(d,{...v,zone:214}),false);
  const marker=Q.guideObjectiveMarker(d,d.section,[door]);assert(marker.guideStoryLandmarkDoor&&marker.referenceMapOnly);assert.equal(marker.key,door.key);assert.equal(Q.guideStoryLandmarkBack(d,s.reverseView.zone,[back]),back);
  assert.equal(Q.guideObjectiveMarker(d,d.section,[door,door]),null);assert.equal(Q.guideObjectiveMarker(d,d.section,[{...door,conditional:true}]),null);assert.equal(Q.guideObjectiveMarker(d,d.section,[{...door,arrivalKey:'wrong'}]),null);
  assert.equal(Q.guideStoryLandmarkBack(d,s.reverseView.zone,[{...back,destination:{...back.destination,arrival:[0,0]}}]),null);
  assert.equal(Q.guideObjectiveMarker(d,'214',[door]),null);
  history=mark(history,id);
 }
 assert.deepEqual(history.map(h=>h.objective),ids.map(key));
 const all=[...fs.readdirSync(require('node:path').join(__dirname,'../routes')).filter(x=>x.endsWith('.json')).map(x=>require('../routes/'+x))];
 const plan=C.storySequenceEvidence(run,'Unova',all,history,null,null),ordered=plan.filter(x=>ids.includes(x.id)).map(x=>x.id);
 assert.deepEqual(ordered,ids);assert.ok(plan.filter(x=>ids.includes(x.id)).every(x=>x.evidenceState==='observed'&&x.sequenceStatus==='guide-order'));
 assert.equal(plan.find(x=>x.id==='victory-road-ascent').evidenceState,'awaiting-observation');
 history=mark(history,'victory-road-ascent');assert.equal(history.length,9);
 assert.equal(C.storySequenceEvidence(run,'Unova',all,history,null,null).find(x=>x.id==='victory-road-ascent').evidenceState,'observed');
 // Existing runs can retain their actually observed final crossing without
 // fabricating any intervening staircase records.
 const historical=mark([],'victory-road-ascent');assert.equal(historical.length,1);assert.equal(C.storySequenceEvidence(run,'Unova',all,historical,null,null).find(x=>x.id==='victory-road-ascent').evidenceState,'observed');
 assert.equal(Q.guideObjectiveDescriptor(ref,JSON.stringify([route.id,'exits','unreviewed-outdoor-slide'])),null);
});


test('Hoenn and Sinnoh Victory Road use six exact reciprocal stair pairs and two reference-only puzzle rooms',async()=>{
 const fs=require('node:fs'),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 const rows=[["hoenn-vr-first-ladder",{"section":"24_43","target":"24_44","area":"Victory Road","region":"Hoenn","exitName":"Victory Road · B1F","goal":{"key":"w4","type":"warp","status":"linked","x":9,"z":14,"target":"24_44","arrival":[8,3],"strictReciprocal":true},"reciprocal":{"key":"w4","type":"warp","status":"linked","x":8,"z":3,"target":"24_43","arrival":[9,14],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"hoenn:victory-road","hoennVictoryPassage":true,"sourceName":"Victory Road · 1F"},"Descend Victory Road’s northwest ladder","After the first-story Wally encounter, proceed toward Cooltrainer Hope in the northwest and descend to B1F. The original stair reference is marked; the actual local approach remains unverified.","exits"],["hoenn-vr-second-ladder",{"section":"24_44","target":"24_45","area":"Victory Road","region":"Hoenn","exitName":"Victory Road · B2F","goal":{"key":"w0","type":"warp","status":"linked","x":30,"z":25,"target":"24_45","arrival":[30,25],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":30,"z":25,"target":"24_44","arrival":[30,25],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"hoenn:victory-road","hoennVictoryPassage":true,"sourceName":"Victory Road · B1F"},"Reach the ladder to B2F","Use Strength to move the first boulder west and the next east. Follow the northern obstacle corridor, clear the Rock Smash and Strength puzzle, then return to the southeast ledge and go west to the ladder down near Julie’s room. The PP Up and Full Restore detours are separate; exact puzzle movement is not plotted.","exits"],["hoenn-vr-waterfall-room",{"region":"Hoenn","area":"Victory Road","section":"24_45","group":"Victory Road","label":"Victory Road · B2F","roomOnly":true,"message":"On B2F, Surf through the pool, follow the route north to the waterfall, travel west and down the western waterfall, then turn east to the return ladder to B1F. Confirm after reaching B1F. Exact water route and return ladder coordinates remain unverified; the original B2F room is shown."},"Cross the underground waterfalls","On B2F, Surf through the pool, follow the route north to the waterfall, travel west and down the western waterfall, then turn east to the return ladder to B1F. Confirm after reaching B1F. Exact water route and return ladder coordinates remain unverified; the original B2F room is shown.","rooms"],["hoenn-vr-final-ladder",{"section":"24_44","target":"24_43","area":"Victory Road","region":"Hoenn","exitName":"Victory Road · 1F","goal":{"key":"w5","type":"warp","status":"linked","x":20,"z":21,"target":"24_43","arrival":[21,32],"strictReciprocal":true},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":21,"z":32,"target":"24_44","arrival":[20,21],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"hoenn:victory-road","hoennVictoryPassage":true,"sourceName":"Victory Road · B1F"},"Climb the final ladder to 1F","After returning from B2F, head toward the southeast rock and boulder obstacles, clear them using Rock Smash and Strength, then climb the last ladder to 1F. The original final ladder is marked.","exits"],["sinnoh-vr-first-stairs",{"section":"244","target":"245","area":"Victory Road","region":"Sinnoh","exitName":"Victory Road · 2F","goal":{"key":"w0","type":"warp","status":"linked","x":4,"z":37,"target":245,"arrival":[20,16],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":20,"z":16,"target":244,"arrival":[4,37],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"sinnoh:victory-road","sinnohVictoryPassage":true,"sourceName":"Victory Road · 1F"},"Climb the western staircase to 2F","From the southern entrance, cross the bridges, descend the Rock Climb wall, then head west and north toward Ace Trainer Mariah and climb the western staircase to 2F. Original staircase only; exact approach is unverified.","exits"],["sinnoh-vr-boulder-stairs",{"section":"245","target":"244","area":"Victory Road","region":"Sinnoh","exitName":"Victory Road · 1F","goal":{"key":"w1","type":"warp","status":"linked","x":23,"z":26,"target":244,"arrival":[7,47],"strictReciprocal":true},"reciprocal":{"key":"w1","type":"warp","status":"linked","x":7,"z":47,"target":245,"arrival":[23,26],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"sinnoh:victory-road","sinnohVictoryPassage":true,"sourceName":"Victory Road · 2F"},"Clear the boulder corridor to Clayton’s stairs","Clear the Rock Smash and Strength obstacles along 2F. Follow the opened route north to Veteran Clayton and descend to the first floor via the staircase beside him. Optional bike ramps and item detours are separate; exact puzzle state is not plotted.","exits"],["sinnoh-vr-basement-room",{"region":"Sinnoh","area":"Victory Road","section":"244","group":"Victory Road","label":"Victory Road · 1F","roomOnly":true,"message":"After returning to 1F, cross the bridge, go down using Rock Climb, follow the course north and east toward the stairs to B1F. Confirm after entering the water level. The two nearby original descent stairs cannot yet be distinguished from current evidence; room reference only."},"Reach the stairs to the water level","After returning to 1F, cross the bridge, go down using Rock Climb, follow the course north and east toward the stairs to B1F. Confirm after entering the water level. The two nearby original descent stairs cannot yet be distinguished from current evidence; room reference only.","rooms"],["sinnoh-vr-waterfall-stairs",{"section":"246","target":"244","area":"Victory Road","region":"Sinnoh","exitName":"Victory Road · 1F","goal":{"key":"w2","type":"warp","status":"linked","x":3,"z":22,"target":244,"arrival":[41,24],"strictReciprocal":true},"reciprocal":{"key":"w4","type":"warp","status":"linked","x":41,"z":24,"target":246,"arrival":[3,22],"strictReciprocal":true},"referenceMapOnly":true,"routeId":"sinnoh:victory-road","sinnohVictoryPassage":true,"sourceName":"Victory Road · B1F"},"Return from B1F after the waterfall","Surf north through the water, climb the waterfall, travel west past the trainer, then south to the staircase to 1F. Confirm after returning to 1F. The route through the water and waterfall is not plotted.","exits"]],release='a'.repeat(64);
 assert.equal(rows.length,8);assert.equal(rows.filter(x=>x[4]==='exits').length,6);
 for(const [id,s,title,note,kind] of rows){
  const ref=read(s.area,s.region),raw=JSON.stringify([ref.routeId,kind,id]),d=Q.guideObjectiveDescriptor(ref,raw),route=require('../routes/'+s.region.toLowerCase()+'-victory-road.json'),key=JSON.stringify([route.id,'guide-action',id]);
  assert.equal(C.guideMapObjectiveKey(route,key),raw);assert.equal(C.guideActionTarget(route,key).result,'sequence-completed');assert(d);
  const code=s.region==='Hoenn'?'BPEE':'CPUE',unit=code==='BPEE'?1:32,names={[s.section]:s.sourceName||s.label,...(kind==='exits'?{[s.target]:s.exitName}:{})},directory={names,groups:{'Victory Road':Object.keys(names)},unit};
  if(kind==='rooms'){assert.equal(V.guideRoomSection(directory,d,Q.guideRoomMatch),s.section);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);continue;}
  const cells=unit===1?[{x:0,z:0,w:64,h:96}]:Array.from({length:6},(_,i)=>({x:i%2,z:Math.floor(i/2)}));
  const section=marker=>({bounds:unit===1?[0,0,64,96]:[0,0,2,3],complete_terrain:true,cells,markers:[marker]});
  const data={[s.section]:section(s.goal),[s.target]:section(s.reciprocal)},client={section:async(_,id)=>({section:data[id]})},targets={goal:d,hasPrior:true};
  const valid=await V.verifyGuideExitTargets({client,region:code,release,directory,targets,matcher:Q.guideWarpMarker});assert.equal(valid.exitRelease,release);assert.equal(valid.priorExitEntry,undefined);assert.equal(valid.portalJourney,undefined);
  assert.equal(Q.guideObjectiveMarker(d,s.section,[s.goal]).referenceMapOnly,true);
  const bad={section:async(_,id)=>({section:id===s.target?section({...s.reciprocal,arrival:[0,0]}):data[id]})};assert.equal(await V.verifyGuideExitTargets({client:bad,region:code,release,directory,targets,matcher:Q.guideWarpMarker}),null);
  assert.equal(await V.verifyGuideExitTargets({client,region:code,release,directory:{...directory,groups:{'Victory Road':[s.section],Unrelated:[s.target]}},targets,matcher:Q.guideWarpMarker}),null);
 }
});

test('six trainer cards open the identical existing group scene without individual marker',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 const specs=[{"routeId":"sinnoh:veilstone-city","region":"Sinnoh","area":"Veilstone City","source":"https://pokemmo.shoutwiki.com/wiki/Veilstone_City","room":"veilstone-dex-grunts-scene","section":"132","trainers":[{"id":"npc:sinnoh:veilstone-city:galactic-grunt-1","name":"Team Galactic Grunt"},{"id":"npc:sinnoh:veilstone-city:galactic-grunt-2","name":"Team Galactic Grunt"}]},{"routeId":"hoenn:mt-chimney","region":"Hoenn","area":"Mt. Chimney","source":"https://pokemmo.shoutwiki.com/wiki/Mt._Chimney","room":"chimney-grunts-scene","section":"24_12","trainers":[{"id":"npc:hoenn:mt-chimney:team-magma-grunt-a","name":"Team Magma Grunt A","floor":"First visit"},{"id":"npc:hoenn:mt-chimney:team-magma-grunt-b","name":"Team Magma Grunt B","floor":"First visit"}]},{"routeId":"sinnoh:spear-pillar","region":"Sinnoh","area":"Spear Pillar","source":"https://pokemmo.shoutwiki.com/wiki/Spear_Pillar","room":"spear-grunts-scene","section":"220","trainers":[{"id":"npc:sinnoh:spear-pillar:galactic-grunt-1","name":"Galactic Grunt 1"},{"id":"npc:sinnoh:spear-pillar:galactic-grunt-2","name":"Galactic Grunt 2"}]}];
 for(const s of specs){const ref=read(s.area,s.region),d=Q.guideObjectiveDescriptor(ref,JSON.stringify([s.routeId,'rooms',s.room]));assert.equal(d.section,s.section);assert.equal(d.roomOnly,true);
  for(const t of s.trainers){const key=JSON.stringify([s.routeId,'trainers',t.id]);assert.deepEqual(Q.guideObjectiveDescriptor(ref,key),d);assert.equal(Q.guideObjectiveMarker(d,d.section,[]),null);
   const bad=structuredClone(ref);bad.trainers.find(x=>x.id===t.id).name='Wrong';assert.equal(Q.guideObjectiveDescriptor(bad,key),null);
   const dupe=structuredClone(ref);dupe.trainers.push(dupe.trainers.find(x=>x.id===t.id));assert.equal(Q.guideObjectiveDescriptor(dupe,key),null);
   assert.equal(Q.guideObjectiveDescriptor({...ref,source:{url:'wrong'}},key),null);
  }
 }
});


test('Johto Radio Tower, Tunnel and Ice Path validate sixteen reciprocal passages and five prior-based reference walks',async()=>{
 const fs=require('node:fs'),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 const rows=[{"id":"johto-radio-first-up-1","spec":{"section":"112","target":"186","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 2F","goal":{"key":"w1","type":"warp","status":"linked","x":23,"z":5,"target":186,"arrival":[23,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":23,"z":5,"target":112,"arrival":[23,5],"strictReciprocal":true,"target_warp":1},"referenceMapOnly":true,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 1F"},"title":"Climb the first Radio Tower staircase","note":"After entering in disguise, speak to the guard and defeat the blocking Rocket Grunt when challenged. Climb the eastern staircase to 2F. Confirm the actual floor change; the guard battle state is not inferred.","group":"Radio Tower","targetGroup":"Radio Tower","before":"radio-disguise","after":"radio-petrel","superseded":["radio-petrel","johto-basement-key","radio-archer"],"walkPoints":0},{"id":"johto-radio-first-up-2","spec":{"section":"186","target":"187","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 3F","goal":{"key":"w1","type":"warp","status":"linked","x":3,"z":5,"target":187,"arrival":[3,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":3,"z":5,"target":186,"arrival":[3,5],"strictReciprocal":true,"target_warp":1},"referenceMapOnly":false,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 2F","priorExitId":"johto-radio-first-up-1","priorExit":{"section":"112","target":"186","sourceName":"Radio Tower · 1F","exitName":"Radio Tower · 2F","goal":{"key":"w1","type":"warp","status":"linked","x":23,"z":5,"target":186,"arrival":[23,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":23,"z":5,"target":112,"arrival":[23,5],"strictReciprocal":true,"target_warp":1}}},"title":"Climb the western stairs from 2F","note":"Battle past the Rocket Grunts as needed, then reach the western stairs to 3F. The original corridor is a reference, not a current-game safe route through trainers.","group":"Radio Tower","targetGroup":"Radio Tower","before":"johto-radio-first-up-1","after":"radio-petrel","superseded":["radio-petrel","johto-basement-key","radio-archer"],"walkPoints":21},{"id":"johto-radio-first-up-3","spec":{"section":"187","target":"188","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 4F","goal":{"key":"w1","type":"warp","status":"linked","x":12,"z":5,"target":188,"arrival":[12,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":12,"z":5,"target":187,"arrival":[12,5],"strictReciprocal":true,"target_warp":1},"referenceMapOnly":false,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 3F","priorExitId":"johto-radio-first-up-2","priorExit":{"section":"186","target":"187","sourceName":"Radio Tower · 2F","exitName":"Radio Tower · 3F","goal":{"key":"w1","type":"warp","status":"linked","x":3,"z":5,"target":187,"arrival":[3,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":3,"z":5,"target":186,"arrival":[3,5],"strictReciprocal":true,"target_warp":1}}},"title":"Take the west-side staircase to 4F","note":"Stay on the open side of the third floor, before the Card Key shutter. Take the west-side staircase to 4F; do not cross the locked east-side passage.","group":"Radio Tower","targetGroup":"Radio Tower","before":"johto-radio-first-up-2","after":"radio-petrel","superseded":["radio-petrel","johto-basement-key","radio-archer"],"walkPoints":10},{"id":"johto-radio-first-up-4","spec":{"section":"188","target":"189","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 5F","goal":{"key":"w1","type":"warp","status":"linked","x":3,"z":5,"target":189,"arrival":[3,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":3,"z":5,"target":188,"arrival":[3,5],"strictReciprocal":true,"target_warp":1},"referenceMapOnly":false,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 4F","priorExitId":"johto-radio-first-up-3","priorExit":{"section":"187","target":"188","sourceName":"Radio Tower · 3F","exitName":"Radio Tower · 4F","goal":{"key":"w1","type":"warp","status":"linked","x":12,"z":5,"target":188,"arrival":[12,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":12,"z":5,"target":187,"arrival":[12,5],"strictReciprocal":true,"target_warp":1}}},"title":"Climb to Petrel’s office","note":"Pass the western 4F encounters, then reach the west staircase to the Director’s office on 5F. Defeat Petrel in the next Guide step.","group":"Radio Tower","targetGroup":"Radio Tower","before":"johto-radio-first-up-3","after":"radio-petrel","superseded":["radio-petrel","johto-basement-key","radio-archer"],"walkPoints":10},{"id":"johto-tunnel-basement-stairs","spec":{"section":"118","target":"201","area":"Goldenrod Tunnel","region":"Johto","exitName":"Goldenrod City · section 201","goal":{"key":"w5","type":"warp","status":"linked","x":25,"z":3,"target":201,"arrival":[27,4],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":27,"z":4,"target":118,"arrival":[25,3],"strictReciprocal":true,"target_warp":5},"referenceMapOnly":true,"routeId":"johto:goldenrod-tunnel","johtoTunnelPassage":true,"sourceName":"Goldenrod Tunnel 1F"},"title":"Enter the underground basement","note":"From the Goldenrod underground, use the Basement Key on the story door and take the stairs into the lower switch-maze level. Confirm entry before facing Silver. The key’s receipt and the door’s actual state remain separate.","group":"Goldenrod Tunnel","targetGroup":"Goldenrod City","before":"johto-basement-key","after":"johto-tunnel-rival","superseded":["johto-tunnel-rival","johto-tunnel-card","radio-archer"],"walkPoints":0},{"id":"johto-tunnel-warehouse-door","spec":{"section":"201","target":"202","area":"Goldenrod Tunnel","region":"Johto","exitName":"Goldenrod City · Tunnel warehouse","goal":{"key":"w1","type":"warp","status":"linked","x":26,"z":14,"target":202,"arrival":[3,18],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":3,"z":18,"target":201,"arrival":[26,14],"strictReciprocal":true,"target_warp":1},"referenceMapOnly":true,"routeId":"johto:goldenrod-tunnel","johtoTunnelPassage":true,"sourceName":"Goldenrod City · section 201"},"title":"Open the switch maze’s warehouse door","note":"After the rival encounter, operate the blue, green, red and then purple switches as documented. Clear the guards and go through the door into the warehouse. Exact switch state and puzzle movement are not plotted.","group":"Goldenrod City","targetGroup":"Goldenrod City","before":"johto-tunnel-rival","after":"johto-tunnel-card","superseded":["johto-tunnel-card","radio-archer"],"walkPoints":0},{"id":"johto-radio-return-up-1","spec":{"section":"112","target":"186","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 2F","goal":{"key":"w1","type":"warp","status":"linked","x":23,"z":5,"target":186,"arrival":[23,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":23,"z":5,"target":112,"arrival":[23,5],"strictReciprocal":true,"target_warp":1},"referenceMapOnly":true,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 1F"},"title":"Return to the Radio Tower second floor","note":"After receiving the Card Key, re-enter the Radio Tower and climb to 2F. This is the return visit, not the earlier disguise approach.","group":"Radio Tower","targetGroup":"Radio Tower","before":"johto-tunnel-card","after":"johto-radio-proton","superseded":["johto-radio-proton","johto-radio-ariana","radio-archer"],"walkPoints":0},{"id":"johto-radio-return-up-2","spec":{"section":"186","target":"187","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 3F","goal":{"key":"w1","type":"warp","status":"linked","x":3,"z":5,"target":187,"arrival":[3,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":3,"z":5,"target":186,"arrival":[3,5],"strictReciprocal":true,"target_warp":1},"referenceMapOnly":false,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 2F","priorExitId":"johto-radio-return-up-1","priorExit":{"section":"112","target":"186","sourceName":"Radio Tower · 1F","exitName":"Radio Tower · 2F","goal":{"key":"w1","type":"warp","status":"linked","x":23,"z":5,"target":186,"arrival":[23,5],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":23,"z":5,"target":112,"arrival":[23,5],"strictReciprocal":true,"target_warp":1}}},"title":"Return to the Radio Tower third floor","note":"Use the western stairs from 2F to reach 3F again. The original corridor is a reference only.","group":"Radio Tower","targetGroup":"Radio Tower","before":"johto-radio-return-up-1","after":"johto-radio-proton","superseded":["johto-radio-proton","johto-radio-ariana","radio-archer"],"walkPoints":21},{"id":"johto-radio-return-east","spec":{"section":"187","target":"188","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 4F","goal":{"key":"w2","type":"warp","status":"linked","x":19,"z":5,"target":188,"arrival":[19,5],"strictReciprocal":true,"target_warp":2},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":19,"z":5,"target":187,"arrival":[19,5],"strictReciprocal":true,"target_warp":2},"referenceMapOnly":true,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 3F"},"title":"Use the Card Key and climb the eastern stairs","note":"Open the shutter with the Card Key and clear the guard before taking the eastern staircase to 4F. Confirm actual access; the locked-door approach cannot be inferred.","group":"Radio Tower","targetGroup":"Radio Tower","before":"johto-radio-return-up-2","after":"johto-radio-proton","superseded":["johto-radio-proton","johto-radio-ariana","radio-archer"],"walkPoints":0},{"id":"johto-radio-east-up-5","spec":{"section":"188","target":"189","area":"Goldenrod Radio Tower","region":"Johto","exitName":"Radio Tower · 5F","goal":{"key":"w3","type":"warp","status":"linked","x":23,"z":5,"target":189,"arrival":[19,5],"strictReciprocal":true,"target_warp":2},"reciprocal":{"key":"w2","type":"warp","status":"linked","x":19,"z":5,"target":188,"arrival":[23,5],"strictReciprocal":true,"target_warp":3},"referenceMapOnly":true,"routeId":"johto:goldenrod-radio-tower","johtoRadioPassage":true,"sourceName":"Radio Tower · 4F"},"title":"Climb the east staircase to Ariana","note":"After defeating Proton, continue via the eastern staircase to the fifth floor. Ariana’s battle is a separate confirmation.","group":"Radio Tower","targetGroup":"Radio Tower","before":"johto-radio-proton","after":"johto-radio-ariana","superseded":["johto-radio-ariana","radio-archer"],"walkPoints":0},{"id":"johto-ice-first-ladder","spec":{"section":"120","target":"237","area":"Ice Path","region":"Johto","exitName":"Ice Path · B1F","goal":{"key":"w2","type":"warp","status":"linked","x":55,"z":7,"target":237,"arrival":[6,21],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":6,"z":21,"target":120,"arrival":[55,7],"strictReciprocal":true,"target_warp":2},"referenceMapOnly":true,"routeId":"johto:ice-path","johtoIcePassage":true,"sourceName":"Ice Path · 1F"},"title":"Descend Ice Path’s northeast ladder","note":"After collecting Waterfall, speak to the traveler if prompted and take the northeastern ladder to B1F. Neither the initial slide nor the actor state is inferred.","group":"Ice Path","targetGroup":"Ice Path","before":"johto-waterfall","after":"johto-ice-kimono","superseded":["johto-ice-kimono","johto-clair-win"],"walkPoints":0},{"id":"johto-ice-boulder-ladder","spec":{"section":"237","target":"238","area":"Ice Path","region":"Johto","exitName":"Ice Path · B2F","goal":{"key":"w2","type":"warp","status":"linked","x":25,"z":8,"target":238,"arrival":[26,11],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":26,"z":11,"target":237,"arrival":[25,8],"strictReciprocal":true,"target_warp":2},"referenceMapOnly":true,"routeId":"johto:ice-path","johtoIcePassage":true,"sourceName":"Ice Path · B1F"},"title":"Set the four boulders and descend to B2F","note":"Use Strength to put the four boulders through their floor holes. When the lower ice puzzle is ready, take the northeast ladder to B2F. Do not infer that the puzzle or field move is already available.","group":"Ice Path","targetGroup":"Ice Path","before":"johto-ice-first-ladder","after":"johto-ice-kimono","superseded":["johto-ice-kimono","johto-clair-win"],"walkPoints":0},{"id":"johto-ice-center-ladder","spec":{"section":"238","target":"239","area":"Ice Path","region":"Johto","exitName":"Ice Path · B3F","goal":{"key":"w2","type":"warp","status":"linked","x":16,"z":17,"target":239,"arrival":[5,11],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":5,"z":11,"target":238,"arrival":[16,17],"strictReciprocal":true,"target_warp":2},"referenceMapOnly":true,"routeId":"johto:ice-path","johtoIcePassage":true,"sourceName":"Ice Path · B2F"},"title":"Reach the central ladder on the lower ice","note":"Use the fallen boulders as stopping points to reach the center platform, then descend to B3F. Full Heal and the other nearby pickups are separate; exact slide movement is not plotted.","group":"Ice Path","targetGroup":"Ice Path","before":"johto-ice-boulder-ladder","after":"johto-ice-kimono","superseded":["johto-ice-kimono","johto-clair-win"],"walkPoints":0},{"id":"johto-ice-east-ladder","spec":{"section":"239","target":"238","area":"Ice Path","region":"Johto","exitName":"Ice Path · B2F","goal":{"key":"w2","type":"warp","status":"linked","x":24,"z":12,"target":238,"arrival":[50,5],"strictReciprocal":true,"target_warp":3},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":50,"z":5,"target":239,"arrival":[24,12],"strictReciprocal":true,"target_warp":2},"referenceMapOnly":false,"routeId":"johto:ice-path","johtoIcePassage":true,"sourceName":"Ice Path · B3F","priorExitId":"johto-ice-center-ladder","priorExit":{"section":"238","target":"239","sourceName":"Ice Path · B2F","exitName":"Ice Path · B3F","goal":{"key":"w2","type":"warp","status":"linked","x":16,"z":17,"target":239,"arrival":[5,11],"strictReciprocal":true,"target_warp":0},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":5,"z":11,"target":238,"arrival":[16,17],"strictReciprocal":true,"target_warp":2}}},"title":"Climb the eastern ladder from B3F","note":"Cross the ordinary rocky ridge to the eastern ladder. The NeverMeltIce detour and breakable rock are optional. The original collision metadata supports the ridge approach, not a current-game walking guarantee.","group":"Ice Path","targetGroup":"Ice Path","before":"johto-ice-center-ladder","after":"johto-ice-kimono","superseded":["johto-ice-kimono","johto-clair-win"],"walkPoints":31},{"id":"johto-ice-return-b1","spec":{"section":"238","target":"237","area":"Ice Path","region":"Johto","exitName":"Ice Path · B1F","goal":{"key":"w4","type":"warp","status":"linked","x":43,"z":22,"target":237,"arrival":[27,40],"strictReciprocal":true,"target_warp":3},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":27,"z":40,"target":238,"arrival":[43,22],"strictReciprocal":true,"target_warp":4},"referenceMapOnly":true,"routeId":"johto:ice-path","johtoIcePassage":true,"sourceName":"Ice Path · B2F"},"title":"Return to the southern side of B1F","note":"Follow the eastern ridge and ice patch to the ladder back up toward the southern section of B1F. The TM detour is separate; no exact ice route is plotted.","group":"Ice Path","targetGroup":"Ice Path","before":"johto-ice-east-ladder","after":"johto-ice-kimono","superseded":["johto-ice-kimono","johto-clair-win"],"walkPoints":0},{"id":"johto-ice-final-ladder","spec":{"section":"237","target":"120","area":"Ice Path","region":"Johto","exitName":"Ice Path · 1F","goal":{"key":"w4","type":"warp","status":"linked","x":6,"z":42,"target":120,"arrival":[55,20],"strictReciprocal":true,"target_warp":3},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":55,"z":20,"target":237,"arrival":[6,42],"strictReciprocal":true,"target_warp":4},"referenceMapOnly":true,"routeId":"johto:ice-path","johtoIcePassage":true,"sourceName":"Ice Path · B1F"},"title":"Climb to the Blackthorn-side exit level","note":"Head west toward the final ladder; the optional Iron and hidden Revive use a separate boulder detour. Reach the southeast part of 1F before helping the Kimono Girl. The ice slide is not plotted.","group":"Ice Path","targetGroup":"Ice Path","before":"johto-ice-return-b1","after":"johto-ice-kimono","superseded":["johto-ice-kimono","johto-clair-win"],"walkPoints":0}];
 const by=new Map(rows.map(r=>[r.id,r]));assert.equal(rows.length,16);assert.equal(rows.filter(r=>r.walkPoints>0).length,5);
 const fixture=(r,previous)=>{
  const names={},groups={},markers={};const put=(section,group,label,m)=>{names[section]=label;const ids=groups[group]??=[];if(!ids.includes(section))ids.push(section);const list=markers[section]??=[];if(!list.some(x=>x.key===m.key))list.push(m);};
  for(const x of [r,...(previous?[previous]:[])]){const s=x.spec;put(s.section,x.group,s.sourceName,s.goal);put(s.target,x.targetGroup,s.exitName,s.reciprocal);}
  const sections=Object.fromEntries(Object.entries(markers).map(([id,m])=>[id,{bounds:[0,0,2,2],complete_terrain:true,walkGridUnit:32,walkGrid:Buffer.alloc(64*64,1).toString('base64'),cells:[{x:0,z:0},{x:1,z:0},{x:0,z:1},{x:1,z:1}],markers:m}]));
  return {directory:{names,groups,unit:32},sections};
 };
 for(const r of rows){
  const s=r.spec,ref=read(s.area,s.region),route=require('../routes/'+s.routeId.replace(':','-')+'.json'),key=JSON.stringify([route.id,'guide-action',r.id]),raw=JSON.stringify([ref.routeId,'exits',r.id]),goal=Q.guideObjectiveDescriptor(ref,raw);
  assert.equal(C.guideMapObjectiveKey(route,key),raw);assert.equal(C.guideActionTarget(route,key).result,'sequence-completed');assert(goal);
  const previous=by.get(s.priorExitId),prior=previous?Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'exits',previous.id])):null,{directory,sections}=fixture(r,previous);
  const client=V.createClient(async url=>{const section=new URL(url,'https://local.test').pathname.split('/').at(-1);return json({schema:1,release,region:'IPKE',sectionId:section,payload:{sectionId:section,region:'IPKE',section:sections[section],images:{}}});});
  const targets={goal,prior,hasPrior:true},verified=await V.verifyGuideExitTargets({client,region:'IPKE',release,directory,targets,matcher:Q.guideWarpMarker});assert(verified,r.id);assert.equal(verified.exitRelease,release);assert.equal(!!verified.priorExitEntry,!!r.walkPoints);
  const m=Q.guideObjectiveMarker(goal,s.section,sections[s.section].markers);assert.equal(!!m.referenceMapOnly,s.referenceMapOnly);
  if(r.walkPoints){const entry=Q.guideWarpMarker(verified.priorExitEntry.entry,sections[s.section].markers);assert(V.guideReferenceWalk(sections[s.section],32,entry,m,{portalEndpoints:true})?.length>1);const absent=await V.verifyGuideExitTargets({client,region:'IPKE',release,directory,targets:{goal,hasPrior:true},matcher:Q.guideWarpMarker});assert.equal(absent.priorExitEntry,undefined);}
  const bad={section:async(_,id)=>({section:{...sections[id],markers:sections[id].markers.map(m=>id===s.target&&m.key===s.reciprocal.key?{...m,arrival:[0,0]}:m)}})};assert.equal(await V.verifyGuideExitTargets({client:bad,region:'IPKE',release,directory,targets,matcher:Q.guideWarpMarker}),null);
  const wrong={...directory,names:{...directory.names,[s.target]:'Unreviewed floor'}};assert.equal(await V.verifyGuideExitTargets({client,region:'IPKE',release,directory:wrong,targets,matcher:Q.guideWarpMarker}),null);
 }
});

test('Nine late-Unova reciprocal stairs and two exact puzzle rooms are reference-only and reject stale metadata',()=>{
 const fs=require('node:fs'),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 const specs={"unova:dragonspiral-tower|dragonspiral-entry-stair":{"routeId":"unova:dragonspiral-tower","area":"Dragonspiral Tower","name":"Climb from the tower entrance","source":"https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower","kind":"exits","type":"door","view":{"zone":206,"matrix":null,"w":1,"h":1,"kind":"native"},"reverseView":{"zone":207,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"206:1","x":0.671875,"y":0.078125,"arrivalKey":"207:0","footprint":[2,1],"destination":{"name":"Dragonspiral Tower","zone":207,"arrival":[0.453125,0.953125],"matrix":null}},"back":{"key":"207:0","x":0.453125,"y":0.953125,"arrivalKey":"206:1","footprint":[1,1],"destination":{"name":"Dragonspiral Tower","zone":206,"arrival":[0.671875,0.078125],"matrix":null}},"note":"Use the first inner staircase to enter the tower. Confirm after reaching the next chamber. Original-map reference only; exact walking tiles and current access unverified."},"unova:dragonspiral-tower|dragonspiral-pillar-stair":{"routeId":"unova:dragonspiral-tower","area":"Dragonspiral Tower","name":"Climb toward the fallen pillars","source":"https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower","kind":"exits","type":"door","view":{"zone":207,"matrix":null,"w":1,"h":1,"kind":"native"},"reverseView":{"zone":208,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"207:1","x":0.796875,"y":0.015625,"arrivalKey":"208:0","footprint":[1,1],"destination":{"name":"Dragonspiral Tower","zone":208,"arrival":[0.484375,0.828125],"matrix":null}},"back":{"key":"208:0","x":0.484375,"y":0.828125,"arrivalKey":"207:1","footprint":[1,1],"destination":{"name":"Dragonspiral Tower","zone":207,"arrival":[0.796875,0.015625],"matrix":null}},"note":"Take the next staircase into the pillar chamber. Use the fallen pillars if Strength is unavailable. Confirm after entering the room. Original-map reference only; exact walking tiles and current access unverified."},"unova:dragonspiral-tower|dragonspiral-summit-stair":{"routeId":"unova:dragonspiral-tower","area":"Dragonspiral Tower","name":"Climb the rooftop staircase","source":"https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower","kind":"exits","type":"door","view":{"zone":212,"matrix":null,"w":1,"h":1,"kind":"native"},"reverseView":{"zone":213,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"212:1","x":0.296875,"y":0.765625,"arrivalKey":"213:0","footprint":[1,1],"destination":{"name":"Dragonspiral Tower","zone":213,"arrival":[0.359375,0.765625],"matrix":null}},"back":{"key":"213:0","x":0.359375,"y":0.765625,"arrivalKey":"212:1","footprint":[1,1],"destination":{"name":"Dragonspiral Tower","zone":212,"arrival":[0.296875,0.765625],"matrix":null}},"note":"After clearing the upper Plasma group, climb the staircase to the summit for N’s scene. Confirm after reaching the rooftop. Original-map reference only; exact walking tiles and current access unverified."},"unova:relic-castle|relic-story-west-stair":{"routeId":"unova:relic-castle","area":"Relic Castle","name":"Descend the western Relic Castle stair","source":"https://pokemmo.shoutwiki.com/wiki/Relic_Castle","kind":"exits","type":"door","view":{"zone":160,"matrix":null,"w":1,"h":1,"kind":"native"},"reverseView":{"zone":161,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"160:0","x":0.234375,"y":0.640625,"arrivalKey":"161:2","footprint":[1,1],"destination":{"name":"Relic Castle","zone":161,"arrival":[0.578125,0.609375],"matrix":null}},"back":{"key":"161:2","x":0.578125,"y":0.609375,"arrivalKey":"160:0","footprint":[1,1],"destination":{"name":"Relic Castle","zone":160,"arrival":[0.234375,0.640625],"matrix":null}},"note":"On the story return after Dragonspiral Tower, follow the edges of the sand pits to the western staircase near the fossil backpacker. Confirm after arriving on B1F. The later quicksand drops are separate. Original-map reference only; exact walking tiles and current access unverified."},"unova:n-s-castle|castle-main-entrance":{"routeId":"unova:n-s-castle","area":"N's Castle","name":"Enter the castle main hallway","source":"https://pokemmo.shoutwiki.com/wiki/N%27s_Castle","kind":"exits","type":"door","view":{"zone":264,"matrix":null,"w":2,"h":1,"kind":"native"},"reverseView":{"zone":265,"matrix":null,"w":2,"h":1,"kind":"native"},"door":{"key":"264:0","x":1.359375,"y":0.140625,"arrivalKey":"265:0","footprint":[1,4],"destination":{"name":"N's Castle","zone":265,"arrival":[0.203125,0.453125],"matrix":null}},"back":{"key":"265:0","x":0.203125,"y":0.453125,"arrivalKey":"264:0","footprint":[1,4],"destination":{"name":"N's Castle","zone":264,"arrival":[1.359375,0.140625],"matrix":null}},"note":"After winning the initial Elite Four segment, proceed inside the castle from the entrance landing. Confirm after entering the main hallway. Original-map reference only; exact walking tiles and current access unverified."},"unova:n-s-castle|castle-main-stair-1":{"routeId":"unova:n-s-castle","area":"N's Castle","name":"Climb the first main-hall staircase","source":"https://pokemmo.shoutwiki.com/wiki/N%27s_Castle","kind":"exits","type":"door","view":{"zone":265,"matrix":null,"w":2,"h":1,"kind":"native"},"reverseView":{"zone":269,"matrix":null,"w":2,"h":1,"kind":"native"},"door":{"key":"265:1","x":1.328125,"y":0.265625,"arrivalKey":"269:0","footprint":[1,4],"destination":{"name":"N's Castle","zone":269,"arrival":[1.328125,0.453125],"matrix":null}},"back":{"key":"269:0","x":1.328125,"y":0.453125,"arrivalKey":"265:1","footprint":[1,4],"destination":{"name":"N's Castle","zone":265,"arrival":[1.328125,0.265625],"matrix":null}},"note":"Follow the main hallway to the next staircase. Optional healing and item rooms are separate. Confirm after reaching the next hallway. Original-map reference only; exact walking tiles and current access unverified."},"unova:n-s-castle|castle-main-stair-2":{"routeId":"unova:n-s-castle","area":"N's Castle","name":"Climb the second main-hall staircase","source":"https://pokemmo.shoutwiki.com/wiki/N%27s_Castle","kind":"exits","type":"door","view":{"zone":269,"matrix":null,"w":2,"h":1,"kind":"native"},"reverseView":{"zone":273,"matrix":null,"w":2,"h":1,"kind":"native"},"door":{"key":"269:4","x":0.203125,"y":0.265625,"arrivalKey":"273:0","footprint":[1,4],"destination":{"name":"N's Castle","zone":273,"arrival":[0.203125,0.453125],"matrix":null}},"back":{"key":"273:0","x":0.203125,"y":0.453125,"arrivalKey":"269:4","footprint":[1,4],"destination":{"name":"N's Castle","zone":269,"arrival":[0.203125,0.265625],"matrix":null}},"note":"Continue along the main hallway to the opposite end and climb the stairs. Confirm after arriving upstairs. Original-map reference only; exact walking tiles and current access unverified."},"unova:n-s-castle|castle-main-stair-3":{"routeId":"unova:n-s-castle","area":"N's Castle","name":"Climb the final main-hall staircase","source":"https://pokemmo.shoutwiki.com/wiki/N%27s_Castle","kind":"exits","type":"door","view":{"zone":273,"matrix":null,"w":2,"h":1,"kind":"native"},"reverseView":{"zone":277,"matrix":null,"w":2,"h":1,"kind":"native"},"door":{"key":"273:4","x":1.328125,"y":0.265625,"arrivalKey":"277:0","footprint":[1,4],"destination":{"name":"N's Castle","zone":277,"arrival":[1.328125,0.453125],"matrix":null}},"back":{"key":"277:0","x":1.328125,"y":0.453125,"arrivalKey":"273:4","footprint":[1,3],"destination":{"name":"N's Castle","zone":273,"arrival":[1.328125,0.265625],"matrix":null}},"note":"Continue along the next hallway to its staircase toward the throne room. Confirm after reaching the upper landing. Original-map reference only; exact walking tiles and current access unverified."},"unova:n-s-castle|castle-throne-door":{"routeId":"unova:n-s-castle","area":"N's Castle","name":"Enter the throne room","source":"https://pokemmo.shoutwiki.com/wiki/N%27s_Castle","kind":"exits","type":"door","view":{"zone":277,"matrix":null,"w":2,"h":1,"kind":"native"},"reverseView":{"zone":278,"matrix":null,"w":1,"h":2,"kind":"native"},"door":{"key":"277:1","x":0.734375,"y":0.265625,"arrivalKey":"278:0","footprint":[3,1],"destination":{"name":"N's Castle","zone":278,"arrival":[0.484375,1.890625],"matrix":null}},"back":{"key":"278:0","x":0.484375,"y":1.890625,"arrivalKey":"277:1","footprint":[3,1],"destination":{"name":"N's Castle","zone":277,"arrival":[0.734375,0.265625],"matrix":null}},"note":"Enter the throne-room door to meet N. Confirm after entering; the temporary Zekrom capture and subsequent battles are separate observations. Original-map reference only; exact walking tiles and current access unverified."}},rooms={"unova:dragonspiral-tower|dragonspiral-jump-room":{"region":"Unova","area":"Dragonspiral Tower","section":"209","group":"Dragonspiral Tower","label":"Section 209","roomOnly":true,"message":"Use the southern jumping platforms to reach the staircase toward the first Plasma group. Confirm after clearing the chamber; exact platform sequence and portal endpoints are not mapped. Original-map reference only; exact walking tiles and current access unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower"},"unova:dragonspiral-tower|dragonspiral-ring-room":{"region":"Unova","area":"Dragonspiral Tower","section":"211","group":"Dragonspiral Tower","label":"Section 211","roomOnly":true,"message":"After the first Plasma group, follow the connected ring walkways inward toward the next stair. Confirm after clearing this room; no jumping trajectory is inferred. Original-map reference only; exact walking tiles and current access unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower"}};
 assert.equal(Object.keys(specs).length,9);assert.equal(Object.keys(rooms).length,2);
 const view=q=>({...q,cells:Array.from({length:q.w*q.h},(_,i)=>({x:i%q.w,y:Math.floor(i/q.w),size:1}))});
 for(const [compound,s] of Object.entries(specs)){
  const id=compound.split('|')[1],ref=read(s.area,'Unova'),goal=JSON.stringify([s.routeId,'exits',id]),d=Q.guideObjectiveDescriptor(ref,goal);
  assert.equal(d.section,String(s.view.zone));assert.equal(d.key,s.door.key);
  assert.equal(Q.guideObjectiveDescriptor({...ref,source:{url:'wrong'}},goal),null);
  const v=view(s.view),w=view(s.reverseView),door={...s.door,type:'warp',conditional:false},back={...s.back,type:'warp',conditional:false};
  assert(Q.guideStoryLandmarkView(d,v));assert(Q.guideStoryLandmarkView(d,w,true));
  assert.equal(Q.guideStoryLandmarkView(d,{...v,cells:v.cells.slice(1)}),false);
  assert.equal(Q.guideStoryLandmarkView(d,{...v,zone:999}),false);
  assert(Q.guideObjectiveMarker(d,d.section,[door]).referenceMapOnly);
  assert.equal(Q.guideStoryLandmarkBack(d,s.reverseView.zone,[back]),back);
  assert.equal(Q.guideObjectiveMarker(d,d.section,[door,door]),null);
  assert.equal(Q.guideObjectiveMarker(d,d.section,[{...door,conditional:true}]),null);
  assert.equal(Q.guideStoryLandmarkBack(d,s.reverseView.zone,[{...back,arrivalKey:'wrong'}]),null);
 }
 for(const [compound,s] of Object.entries(rooms)){
  const [routeId,id]=compound.split('|'),ref=read(s.area,'Unova'),goal=JSON.stringify([routeId,'rooms',id]),d=Q.guideObjectiveDescriptor(ref,goal);
  assert(d.roomOnly);assert.equal(Q.guideObjectiveDescriptor({...ref,source:{url:'wrong'}},goal),null);
  const v=view({kind:'native',zone:Number(s.section),matrix:null,w:1,h:1,label:s.label});
  assert.equal(Q.unovaGuideRoomIndex(d,[v],'v122'),0);
  assert.equal(Q.unovaGuideRoomIndex(d,[v,v],'v122'),null);
  assert.equal(Q.unovaGuideRoomIndex(d,[{...v,cells:[]}],'v122'),null);
  assert.equal(Q.unovaGuideRoomIndex(d,[v],'v121'),null);
  assert.equal(Q.guideObjectiveMarker(d,d.section,[]),null);
 }
});

test('Six source-reviewed Unova collection cards select exact rooms without pins, duplicate completion or unrelated theater references',()=>{
 const fs=require('node:fs'),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 const specs=[{"routeId":"unova:dragonspiral-tower","area":"Dragonspiral Tower","id":"shiny","kind":"item","name":"Shiny Stone","floor":"3F","location":"Raised platform on 3F ledge route","zone":209,"quantity":1,"room":"shiny-stone-3f-room","message":"The Shiny Stone was recorded on 3F. The reviewed original jumping-platform room is shown; exact item tile and current availability are not verified.","source":"https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower","revision":"https://pokemmo.shoutwiki.com/w/index.php?title=Dragonspiral_Tower&oldid=66499","label":"Section 209"},{"routeId":"unova:dragonspiral-tower","area":"Dragonspiral Tower","id":"stardust-5a","kind":"item","name":"Stardust","floor":"5F","location":"Inner route first ring","zone":211,"quantity":1,"room":"stardust-5f-first-room","message":"One of two independent Stardust pickups recorded on 5F. Exact item order, ring identity and tile are unverified; collect this only after finding the actual first pickup.","source":"https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower","revision":"https://pokemmo.shoutwiki.com/w/index.php?title=Dragonspiral_Tower&oldid=66499","label":"Section 211"},{"routeId":"unova:dragonspiral-tower","area":"Dragonspiral Tower","id":"revive","kind":"item","name":"Revive","floor":"5F","location":"Second ring","zone":211,"quantity":1,"room":"revive-5f-room","message":"The Revive was recorded on 5F. The reviewed original ring-shaped room is shown; exact pickup tile and ring identity are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower","revision":"https://pokemmo.shoutwiki.com/w/index.php?title=Dragonspiral_Tower&oldid=66499","label":"Section 211"},{"routeId":"unova:dragonspiral-tower","area":"Dragonspiral Tower","id":"stardust-5b","kind":"item","name":"Stardust","floor":"5F","location":"Third ring","zone":211,"quantity":1,"room":"stardust-5f-second-room","message":"The second independent Stardust pickup was recorded on 5F. Earlier guide sources disagree over its ring or item name; do not mark it until you actually collect a separate Stardust.","source":"https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower","revision":"https://pokemmo.shoutwiki.com/w/index.php?title=Dragonspiral_Tower&oldid=66499","label":"Section 211"},{"routeId":"unova:nimbasa-city","area":"Nimbasa City","mapArea":"Musical Theater","id":"prop","kind":"gift","name":"Prop Case","location":"Musical theater","zone":77,"quantity":null,"room":"theater-prop-case-room","npcId":"interaction:unova:nimbasa-city:prop-case-giver","npcName":"Musical Theater Prop Case giver","npcSource":"https://www.pikammo.fr/Pokemmo/en/locations/nimbasa-city","message":"Enter the main Musical Theater room for the first visit with Bianca. The source-listed Prop Case gift is separate from performances; the exact giver tile is not confirmed.","source":"https://pokemmo.shoutwiki.com/wiki/Nimbasa_City","revision":"https://pokemmo.shoutwiki.com/w/index.php?title=Nimbasa_City&oldid=65074","label":"Section 77"},{"routeId":"unova:nimbasa-city","area":"Nimbasa City","mapArea":"Musical Theater","id":"echo","kind":"gift","name":"TM - Echoed Voice","location":"Theater employee east of desk","zone":77,"quantity":null,"room":"theater-echoed-voice-room","npcId":"interaction:unova:nimbasa-city:echoed-voice-giver","npcName":"Musical Theater employee","npcSource":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","message":"Look for the employee northeast of the desk inside the Musical Theater. The source-listed TM gift is not an exact actor pin.","source":"https://pokemmo.shoutwiki.com/wiki/Nimbasa_City","revision":"https://pokemmo.shoutwiki.com/w/index.php?title=Nimbasa_City&oldid=65074","label":"Section 77"}];
 const door={key:'77:0',type:'warp',conditional:false,arrivalKey:'62:6',destination:{name:'Nimbasa City',zone:62,matrix:'0'}};
 const keys=new Set();
 for(const s of specs){
  const route=require('../routes/unova-'+s.routeId.split(':')[1]+'.json'),ref=read(s.mapArea||s.area,'Unova'),key=JSON.stringify([s.routeId,'items',s.id]),d=Q.guideObjectiveDescriptor(ref,key);
  assert(d.roomOnly);assert.equal(d.section,String(s.zone));assert.equal(d.id,s.room);
  assert.equal(Q.guideObjectiveMarker(d,d.section,[]),null);
  const v={kind:'native',zone:s.zone,label:s.label,w:1,h:1,cells:[{x:0,y:0,size:1}],markers:s.mapArea?[door]:[]};
  assert.equal(Q.unovaGuideRoomIndex(d,[v],'v122'),0);
  assert.equal(Q.unovaGuideRoomIndex(d,[v,v],'v122'),null);
  assert.equal(Q.unovaGuideRoomIndex(d,[{...v,cells:[]}],'v122'),null);
  assert.equal(Q.guideObjectiveDescriptor({...ref,source:{...ref.source,revision:'stale'}},key),null);
  const field=s.kind==='gift'?'gifts':'collectibles',stale=structuredClone(ref);stale[field].find(x=>x.id===s.id).location='wrong';
  assert.equal(Q.guideObjectiveDescriptor(stale,key),null);
  const duplicate=structuredClone(ref);duplicate[field].push(duplicate[field].find(x=>x.id===s.id));
  assert.equal(Q.guideObjectiveDescriptor(duplicate,key),null);
  assert(!keys.has(key));keys.add(key);
  const location=C.guideMapStepLocation(route,{keys:[key],action:{key,kind:'items'}});
  assert.equal(location.area,s.mapArea||s.area);assert.equal(location.goal,key);
  if(s.mapArea){
   assert.equal(location.crossArea,true);assert.equal(Q.guideObjectiveDescriptor(read(s.area,'Unova'),key),null);
   assert.equal(Q.unovaGuideRoomIndex(d,[{...v,markers:[]}],'v122'),null);
   assert.equal(Q.unovaGuideRoomIndex(d,[{...v,markers:[{...door,arrivalKey:'wrong'}]}],'v122'),null);
   assert.deepEqual(Q.guideObjectiveDescriptor(ref,JSON.stringify([s.routeId,'npcs',s.npcId])),d);
   const bad=structuredClone(ref);bad.npcs.find(n=>n.id===s.npcId).source='wrong';assert.equal(Q.guideObjectiveDescriptor(bad,key),null);
  }
 }
 const theater=read('Musical Theater','Unova');
 assert.equal(theater.requestedArea,'Musical Theater');assert.equal(theater.routeId,'unova:nimbasa-city');
 assert.equal(read('Musical Theater','Kanto'),null);
 assert.equal(Q.guideObjectiveDescriptor(theater,JSON.stringify(['unova:nimbasa-city','items','recorder'])),null);
 assert.equal(Q.guideObjectiveDescriptor(theater,JSON.stringify(['unova:nimbasa-city','trainers','npc:unova:nimbasa-city:gym-leader-elesa'])),null);
 assert.equal(keys.size,6);
});

test('Thirteen source-listed Winstrate, Sevii, Stark and Riches battle cards share exact original scenes, not NPC pins',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 const specs=[{"region":"Hoenn","area":"Route 111","routeId":"hoenn:route-111","section":"0_26","group":"Route 111","label":"Route 111","room":"winstrate-family-scene","source":"https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_111","names":["Winstrate Victoria","Winstrate Vivi","Winstrate Vicky"],"ids":["npc:hoenn:route-111:winstrate-victoria","npc:hoenn:route-111:winstrate-vivi","npc:hoenn:route-111:winstrate-vicky"],"message":"Start the consecutive Winstrate family encounter by speaking to Victor outside their house. Each battle retains its own completion record. The later members have no separate reviewed map positions; the indoor gift interaction is separate.","code":"BPEE"},{"region":"Kanto","area":"Icefall Cave","routeId":"kanto:icefall-cave","section":"1_113","group":"Icefall Cave","label":"Icefall Cave · Back chamber","room":"icefall-lorelei-scene","source":"https://pokemmo.shoutwiki.com/wiki/Icefall_Cave","names":["Team Rocket Grunt"],"ids":["npc:kanto:icefall-cave:team-rocket-grunt-1"],"message":"Use Waterfall to reach the back chamber and meet Lorelei confronting Team Rocket. Select the listed battle only after the encounter is actually available; the group’s individual sprite and exact battle tile are unverified.","code":"BPRE"},{"region":"Kanto","area":"Mt. Ember","routeId":"kanto:mt-ember","section":"1_97","group":"Mt. Ember","label":"Mt. Ember · section 1_97","room":"mt-ember-ruby-guards","source":"https://pokemmo.shoutwiki.com/wiki/Mt._Ember","names":["Team Rocket Grunt","Team Rocket Grunt"],"ids":["npc:kanto:mt-ember:team-rocket-grunt-4","npc:kanto:mt-ember:team-rocket-grunt-5"],"message":"After speaking with Celio about the Ruby, approach the Team Rocket guards at the eastern cave entrance. They are two independent battles; the original scene does not establish which card belongs to either individual sprite or guarantee present access.","code":"BPRE"},{"region":"Sinnoh","area":"Stark Mountain","routeId":"sinnoh:stark-mountain","section":"263","group":"Stark Mountain","label":"Stark Mountain · Room 1","room":"stark-commanders-scene","source":"https://pokemmo.shoutwiki.com/wiki/Stark_Mountain","names":["Commander Mars","Commander Jupiter"],"ids":["npc:sinnoh:stark-mountain:commander-mars","npc:sinnoh:stark-mountain:commander-jupiter"],"message":"The supplied PokeMMO reference locates both post-story Commander battles in Interior 1. The original entrance chamber is shown. Current activation and exact battle tiles are unverified; confirm each battle only after it actually occurs.","code":"CPUE","floor":"Interior 1","trainerSource":"https://pokemmo.shoutwiki.com/w/index.php?title=Stark_Mountain&oldid=65898"},{"region":"Unova","area":"Undella Town","routeId":"unova:undella-town","section":"414","group":"Undella Town","label":"Section 414","room":"riches-villa-scene","source":"https://pokemmo.shoutwiki.com/wiki/Undella_Town","names":["Lady Susan","Socialite Clairdonna","Gentleman Zillion","Veteran Trish","Rich Boy Miles"],"ids":["npc:unova:undella-town:lady-susan","npc:unova:undella-town:socialite-clairdonna","npc:unova:undella-town:gentleman-zillion","npc:unova:undella-town:veteran-trish","npc:unova:undella-town:rich-boy-miles"],"message":"The reviewed family-battle references belong inside the Riches villa, not Cynthia’s villa. PokeMMO players have reported the next-day sequence not unlocking; current availability and individual battle positions are unverified. Do not mark any member unless actually battled.","code":"IRBO","floor":"Riches villa","trainerSource":"https://pokemmo.shoutwiki.com/w/index.php?title=Undella_Town&oldid=69467"}];let count=0;
 for(const s of specs){
  const ref=read(s.area,s.region),d=Q.guideObjectiveDescriptor(ref,JSON.stringify([s.routeId,'rooms',s.room]));
  assert.equal(d.section,s.section);assert(d.roomOnly);
  const dir={names:{[s.section]:s.label},groups:{[s.group]:[s.section]},unit:16};
  if(s.region==='Unova'){
   const v={kind:'native',zone:414,matrix:null,label:s.label,w:1,h:1,cells:[{x:0,y:0,size:1}],markers:[{"key":"414:0","type":"warp","conditional":false,"arrivalKey":"412:1","destination":{"name":"Undella Town","zone":412,"matrix":"0"}},{"key":"414:actor:0","type":"actor","script":10472,"label":"Relic item buyer"},{"key":"414:actor:1","type":"actor","script":3,"label":"Draco (Villa of the Riches)","conditional":true}]};
   assert.equal(Q.unovaGuideRoomIndex(d,[v],'v122'),0);
   assert.equal(Q.unovaGuideRoomIndex(d,[v,v],'v122'),null);
   assert.equal(Q.unovaGuideRoomIndex(d,[{...v,markers:v.markers.slice(1)}],'v122'),null);
   assert.equal(Q.unovaGuideRoomIndex(d,[{...v,markers:v.markers.slice(0,2)}],'v122'),null);
   assert.equal(Q.unovaGuideRoomIndex(d,[{...v,label:'wrong'}],'v122'),null);
  }else{
  assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);
  assert.equal(V.guideRoomSection({...dir,names:{[s.section]:'wrong'}},d,Q.guideRoomMatch),null);
  }
  for(const id of s.ids){
   const key=JSON.stringify([s.routeId,'trainers',id]);assert.deepEqual(Q.guideObjectiveDescriptor(ref,key),d);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);
   const bad=structuredClone(ref);bad.trainers.find(t=>t.id===id).name='wrong';assert.equal(Q.guideObjectiveDescriptor(bad,key),null);
   const dupe=structuredClone(ref);dupe.trainers.push(dupe.trainers.find(t=>t.id===id));assert.equal(Q.guideObjectiveDescriptor(dupe,key),null);
   assert.equal(Q.guideObjectiveDescriptor({...ref,source:{url:'wrong'}},key),null);
   if(s.floor){const stale=structuredClone(ref);stale.trainers.find(t=>t.id===id).floor='wrong';assert.equal(Q.guideObjectiveDescriptor(stale,key),null);stale.trainers.find(t=>t.id===id).floor=s.floor;stale.trainers.find(t=>t.id===id).source='wrong';assert.equal(Q.guideObjectiveDescriptor(stale,key),null);}count++;
  }
  if(s.room==='winstrate-family-scene'){
   const bad=structuredClone(ref);delete bad.mapInteractionLinks['0_26:object0'];
   assert.equal(Q.guideObjectiveDescriptor(bad,JSON.stringify([s.routeId,'trainers',s.ids[0]])),null);
   const wrong=structuredClone(ref);wrong.trainers.find(t=>t.name==='Winstrate Victor').source='wrong';
   assert.equal(Q.guideObjectiveDescriptor(wrong,JSON.stringify([s.routeId,'trainers',s.ids[0]])),null);
   assert.notDeepEqual(Q.guideObjectiveDescriptor(ref,JSON.stringify([s.routeId,'trainers','npc:hoenn:route-111:winstrate-victor'])),d);
  }
 }
 assert.equal(count,13);
});


test('Sixteen source-defined city interiors are searchable and keep their exact original sections',()=>{
 const cases=[["Hoenn","Cove Lily Motel","13_0","Lilycove City","Lilycove City · section 13_0","Lilycove City · Cove Lily Motel 1F"],["Hoenn","Cove Lily Motel 2F","13_1","Lilycove City","Lilycove City · section 13_1","Lilycove City · Cove Lily Motel 2F"],["Hoenn","Lilycove Contest Lobby","13_4","Lilycove City","Lilycove City · section 13_4","Lilycove City · Contest Lobby"],["Hoenn","Lilycove Pokémon Trainer Fan Club","13_9","Lilycove City","Lilycove City · section 13_9","Lilycove City · Pokémon Trainer Fan Club"],["Hoenn","Lilycove Harbor","13_10","Lilycove City","Lilycove City · section 13_10","Lilycove City · Harbor"],["Hoenn","Slateport Battle Tent","9_2","Slateport City","Slateport City · section 9_2","Slateport City · Battle Tent lobby"],["Hoenn","Slateport Pokémon Fan Club","9_6","Slateport City","Slateport City · section 9_6","Slateport City · Pokémon Fan Club"],["Hoenn","Slateport Harbor","9_9","Slateport City","Slateport City · section 9_9","Slateport City · Harbor"],["Hoenn","Fallarbor Battle Tent","5_1","Fallarbor Town","Fallarbor Town · section 5_1","Fallarbor Town · Battle Tent lobby"],["Kanto","Celadon Condominiums","10_7","Celadon City","Celadon City · section 10_7","Celadon City · Condominiums 1F"],["Kanto","Celadon Condominiums 2F","10_8","Celadon City","Celadon City · section 10_8","Celadon City · Condominiums 2F"],["Kanto","Celadon Condominiums 3F","10_9","Celadon City","Celadon City · section 10_9","Celadon City · Condominiums 3F"],["Kanto","Celadon Condominiums Roof","10_10","Celadon City","Celadon City · section 10_10","Celadon City · Condominiums roof"],["Kanto","Celadon Condominiums Roof Room","10_11","Celadon City","Celadon City · section 10_11","Celadon City · Condominiums roof room"],["Kanto","Celadon Restaurant","10_17","Celadon City","Celadon City · section 10_17","Celadon City · Restaurant"],["Kanto","Celadon Hotel","10_19","Celadon City","Celadon City · section 10_19","Celadon City · Hotel"]];
 for(const [region,name,id,group,label,display] of cases){
  const names={[id]:label,other:group+' · Other room'},groups={[group]:[id,'other']};
  assert.equal(resolvePlace(names,{name},release,region,groups),id);
  assert.equal(resolvePlace(names,{name:display},release,region,groups),id);
  assert.equal(resolvePlace(names,{name},release,region==='Hoenn'?'Kanto':'Hoenn',groups),null);
  assert.equal(resolvePlace({...names,[id]:'Stale label'},{name},release,region,groups),null);
  assert.equal(resolvePlace({...names,duplicate:label},{name},release,region,groups),null);
  assert.equal(resolvePlace(names,{name},release,region,{...groups,Other:[id]}),null);
  assert.equal(resolvePlace(names,{name},release,region,{[group]:[id,id,'other']}),null);
  assert.equal(placeRows(region,names).find(r=>r.id===id).display,display);
  assert.equal(placeRows(region,names).find(r=>r.id===id).name,label);
  assert.equal(searchPlaces(placeRows(region,names),display)[0].id,id);
 }
});


test('Source-reviewed landmark, League and gate interior names preserve exact region and section',()=>{
 const cases=[["Hoenn","Dewford Hall","3_4","Dewford Town","Dewford Town · section 3_4","Dewford Town · Hall"],["Hoenn","Lavaridge Herb Shop","4_0","Lavaridge Town","Lavaridge Town · section 4_0","Lavaridge Town · Herb Shop"],["Hoenn","Verdanturf Battle Tent","6_0","Verdanturf Town","Verdanturf Town · section 6_0","Verdanturf Town · Battle Tent lobby"],["Hoenn","Mauville Bike Shop","10_1","Mauville City","Mauville City · section 10_1","Mauville City · Bike Shop"],["Hoenn","Rustboro Pokémon School","11_4","Rustboro City","Rustboro City · section 11_4","Rustboro City · Pokémon School"],["Hoenn","Rustboro Flat 1 1F","11_8","Rustboro City","Rustboro City · section 11_8","Rustboro City · Flat 1 · 1F"],["Hoenn","Rustboro Flat 1 2F","11_9","Rustboro City","Rustboro City · section 11_9","Rustboro City · Flat 1 · 2F"],["Hoenn","Rustboro Flat 2 1F","11_13","Rustboro City","Rustboro City · section 11_13","Rustboro City · Flat 2 · 1F"],["Hoenn","Rustboro Flat 2 2F","11_14","Rustboro City","Rustboro City · section 11_14","Rustboro City · Flat 2 · 2F"],["Hoenn","Rustboro Flat 2 3F","11_15","Rustboro City","Rustboro City · section 11_15","Rustboro City · Flat 2 · 3F"],["Hoenn","Fortree Decoration Shop","12_9","Fortree City","Fortree City · section 12_9","Fortree City · Decoration Shop"],["Hoenn","Hoenn League Sidney","16_0","Ever Grande City","Ever Grande City · section 16_0","Ever Grande City · League · Sidney’s room"],["Hoenn","Hoenn League Phoebe","16_1","Ever Grande City","Ever Grande City · section 16_1","Ever Grande City · League · Phoebe’s room"],["Hoenn","Hoenn League Glacia","16_2","Ever Grande City","Ever Grande City · section 16_2","Ever Grande City · League · Glacia’s room"],["Hoenn","Hoenn League Drake","16_3","Ever Grande City","Ever Grande City · section 16_3","Ever Grande City · League · Drake’s room"],["Hoenn","Hoenn League Champion","16_4","Ever Grande City","Ever Grande City · section 16_4","Ever Grande City · League · Champion’s room"],["Hoenn","Hoenn League Hall 1","16_5","Ever Grande City","Ever Grande City · section 16_5","Ever Grande City · League hall 1"],["Hoenn","Hoenn League Hall 2","16_6","Ever Grande City","Ever Grande City · section 16_6","Ever Grande City · League hall 2"],["Hoenn","Hoenn League Hall 3","16_7","Ever Grande City","Ever Grande City · section 16_7","Ever Grande City · League hall 3"],["Hoenn","Hoenn League Hall 4","16_8","Ever Grande City","Ever Grande City · section 16_8","Ever Grande City · League hall 4"],["Hoenn","Hoenn League Hall 5","16_9","Ever Grande City","Ever Grande City · section 16_9","Ever Grande City · League hall 5"],["Hoenn","Hoenn Hall of Fame","16_11","Ever Grande City","Ever Grande City · section 16_11","Ever Grande City · Hall of Fame"],["Hoenn","Pretty Petal Flower Shop","17_1","Route 104","Route 104 · section 17_1","Route 104 · Pretty Petal Flower Shop"],["Hoenn","Route 111 Rest Stop","18_1","Route 111","Route 111 · section 18_1","Route 111 · Old lady’s rest stop"],["Hoenn","Route 112 Cable Car Station","19_0","Route 112","Route 112 · section 19_0","Route 112 · Cable Car Station"],["Hoenn","Mt. Chimney Cable Car Station","19_1","Mt. Chimney","Mt. Chimney · section 19_1","Mt. Chimney · Cable Car Station"],["Hoenn","Route 117 Day Care","22_0","Route 117","Route 117 · section 22_0","Route 117 · Pokémon Day Care"],["Hoenn","Route 121 Safari Zone Entrance","23_0","Route 121","Route 121 · section 23_0","Route 121 · Safari Zone entrance"],["Hoenn","Route 109 Seashore House","28_0","Route 109","Route 109 · section 28_0","Route 109 · Seashore House"],["Hoenn","Route 110 Cycling Road South Gate","29_11","Route 110","Route 110 · section 29_11","Route 110 · Seaside Cycling Road south entrance"],["Hoenn","Route 110 Cycling Road North Gate","29_12","Route 110","Route 110 · section 29_12","Route 110 · Seaside Cycling Road north entrance"],["Hoenn","Route 113 Glass Workshop","30_0","Route 113","Route 113 · section 30_0","Route 113 · Glass Workshop"],["Kanto","Viridian School","5_2","Viridian City","Viridian City · section 5_2","Viridian City · School"],["Kanto","Cerulean Bike Shop","7_6","Cerulean City","Cerulean City · section 7_6","Cerulean City · Bike Shop"],["Kanto","Vermilion Pokémon Fan Club","9_3","Vermilion City","Vermilion City · section 9_3","Vermilion City · Pokémon Fan Club"],["Kanto","Saffron Pokémon Trainer Fan Club","14_9","Saffron City","Saffron City · section 14_9","Saffron City · Pokémon Trainer Fan Club"],["Kanto","Viridian Forest South Gate","15_0","Route 2","Route 2 · section 15_0","Route 2 · Viridian Forest south entrance"],["Kanto","Viridian Forest North Gate","15_3","Route 2","Route 2 · section 15_3","Route 2 · Viridian Forest north entrance"],["Kanto","Route 5 Day Care","17_0","Route 5","Route 5 · section 17_0","Route 5 · Pokémon Day Care"],["Kanto","Route 5 South Gate","17_1","Route 5","Route 5 · section 17_1","Route 5 · South entrance"],["Kanto","Route 6 North Gate","18_0","Route 6","Route 6 · section 18_0","Route 6 · North entrance"],["Kanto","Route 7 East Gate","19_0","Route 7","Route 7 · section 19_0","Route 7 · East entrance"],["Kanto","Route 8 West Gate","20_0","Route 8","Route 8 · section 20_0","Route 8 · West entrance"],["Kanto","Route 11 East Gate 1F","22_0","Route 11","Route 11 · section 22_0","Route 11 · East entrance 1F"],["Kanto","Route 11 East Gate 2F","22_1","Route 11","Route 11 · section 22_1","Route 11 · East entrance 2F"],["Kanto","Route 12 North Gate 1F","23_0","Route 12","Route 12 · section 23_0","Route 12 · North entrance 1F"],["Kanto","Route 12 North Gate 2F","23_1","Route 12","Route 12 · section 23_1","Route 12 · North entrance 2F"],["Kanto","Route 15 West Gate 1F","24_0","Route 15","Route 15 · section 24_0","Route 15 · West entrance 1F"],["Kanto","Route 15 West Gate 2F","24_1","Route 15","Route 15 · section 24_1","Route 15 · West entrance 2F"],["Kanto","Route 16 North Gate 1F","25_1","Route 16","Route 16 · section 25_1","Route 16 · North entrance 1F"],["Kanto","Route 16 North Gate 2F","25_2","Route 16","Route 16 · section 25_2","Route 16 · North entrance 2F"],["Kanto","Route 18 East Gate 1F","26_0","Route 18","Route 18 · section 26_0","Route 18 · East entrance 1F"],["Kanto","Route 18 East Gate 2F","26_1","Route 18","Route 18 · section 26_1","Route 18 · East entrance 2F"],["Kanto","Route 22 North Gate","28_0","Route 22","Route 22 · section 28_0","Route 22 · North entrance"],["Kanto","Seven Island Harbor","31_6","Seven Island","Seven Island · section 31_6","Seven Island · Harbor"],["Kanto","One Island Harbor","32_4","One Island","One Island · section 32_4","One Island · Harbor"],["Kanto","Two Island Harbor","33_4","Two Island","Two Island · section 33_4","Two Island · Harbor"],["Kanto","Four Island Harbor","35_5","Four Island","Four Island · section 35_5","Four Island · Harbor"],["Kanto","Five Island Harbor","36_2","Five Island","Five Island · section 36_2","Five Island · Harbor"],["Kanto","Six Island Harbor","37_2","Six Island","Six Island · section 37_2","Six Island · Harbor"],["Kanto","Three Isle Port Harbor","38_0","Three Isle Port","Three Isle Port · section 38_0","Three Isle Port · Harbor"]];
 for(const [region,name,id,group,label,display] of cases){
  const names={[id]:label,other:group+' · Other room'},groups={[group]:[id,'other']};
  assert.equal(resolvePlace(names,{name},release,region,groups),id,name);
  assert.equal(resolvePlace(names,{name:display},release,region,groups),id,display);
  assert.equal(resolvePlace(names,{name},release,region==='Hoenn'?'Kanto':'Hoenn',groups),null);
  assert.equal(resolvePlace({...names,[id]:'Stale label'},{name},release,region,groups),null);
  assert.equal(resolvePlace({...names,duplicate:label},{name},release,region,groups),null);
  assert.equal(resolvePlace(names,{name},release,region,{...groups,Other:[id]}),null);
  assert.equal(placeRows(region,names).find(r=>r.id===id).display,display);
  assert.equal(placeRows(region,names).find(r=>r.id===id).name,label);
  assert.equal(searchPlaces(placeRows(region,names),display)[0].id,id);
 }
});


test('Shoal Cave collection targets select high-tide rooms only, without false pickup coordinates',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 const specs=[{"region":"Hoenn","area":"Shoal Cave","routeId":"hoenn:shoal-cave","section":"24_51","group":"Shoal Cave","label":"Shoal Cave · High tide inner room","room":"high-tide-rare-candy","message":"At high tide, enter the inner room and look for the Rare Candy on the dry eastern ledge beyond the left staircase. Exact item tile is not reviewed.","source":"https://pokemmo.shoutwiki.com/wiki/Shoal_Cave","code":"BPEE","id":"rare-candy","name":"Rare Candy","kind":"item","location":"Beyond left stair on east side","quantity":1,"note":"High Tide"},{"region":"Hoenn","area":"Shoal Cave","routeId":"hoenn:shoal-cave","section":"24_51","group":"Shoal Cave","label":"Shoal Cave · High tide inner room","room":"high-tide-shells","message":"At high tide, enter the inner room. The four documented shell pickups are in this room; collect each separately before confirming all four. Exact sites and reset behavior are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Shoal_Cave","code":"BPEE","id":"shoal-shell","name":"Shoal Shell","kind":"item","location":"Four distinct sites","quantity":4,"note":"High Tide; exact individual positions and reset unverified"},{"region":"Hoenn","area":"Shoal Cave","routeId":"hoenn:shoal-cave","section":"24_50","group":"Shoal Cave","label":"Shoal Cave · High tide entrance","room":"high-tide-stardust","message":"At high tide, return from the inner room to the entrance-room ledge for Stardust. The original high-tide entrance is shown, not a verified item tile or route.","source":"https://pokemmo.shoutwiki.com/wiki/Shoal_Cave","code":"BPEE","id":"stardust","name":"Stardust","kind":"item","location":"First room above ledge, via second room","quantity":1,"note":"High Tide"}];
 const ref=read('Shoal Cave','Hoenn'),dir={names:{'24_50':'Shoal Cave · High tide entrance','24_51':'Shoal Cave · High tide inner room','24_47':'Shoal Cave · Low tide inner room'},groups:{'Shoal Cave':['24_50','24_51','24_47']}};
 for(const s of specs){
  const key=JSON.stringify([s.routeId,'items',s.id]),d=Q.guideObjectiveDescriptor(ref,key);
  assert(d.roomOnly);assert.equal(d.section,s.section);assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);
  assert.equal(V.guideRoomSection({...dir,names:{...dir.names,[s.section]:'Shoal Cave · Low tide entrance'}},d,Q.guideRoomMatch),null);
  assert.equal(Q.guideObjectiveDescriptor({...ref,region:'Kanto'},key),null);assert.equal(Q.guideObjectiveDescriptor({...ref,source:{url:'wrong'}},key),null);
  for(const patch of [{note:'Low Tide'},{location:'wrong'},{quantity:99},{reportedUnavailable:true},{availabilityDisputed:true},{repeat:'Repeatable'}]){
   const bad=structuredClone(ref);Object.assign(bad.collectibles.find(i=>i.id===s.id),patch);assert.equal(Q.guideObjectiveDescriptor(bad,key),null);
  }
  const dupe=structuredClone(ref);dupe.collectibles.push(dupe.collectibles.find(i=>i.id===s.id));assert.equal(Q.guideObjectiveDescriptor(dupe,key),null);
 }
 assert.equal(Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items','shoal-salt'])),null);
});


test('Source-listed Rock Tunnel, Rocket HQ and Whirl Islands items open the exact reviewed floor without fake markers',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 for(const s of [{"region":"Kanto","code":"BPRE","area":"Rock Tunnel","routeId":"kanto:rock-tunnel","section":"1_82","group":"Rock Tunnel","label":"Rock Tunnel · B1F","room":"rock-slide-b1f-room","message":"Look for the source-listed Rock Slide TM on the path south of Sofia on B1F. The original basement is shown; the exact PokeMMO pickup tile and method are not verified.","source":"https://pokemmo.shoutwiki.com/wiki/Rock_Tunnel","id":"slide","name":"TM - Rock Slide","kind":"item","location":"Path south of Sofia","quantity":null,"note":null,"floor":"B1F"},{"region":"Johto","code":"IPKE","area":"Team Rocket HQ","routeId":"johto:team-rocket-hq","section":"249","group":"Team Rocket HQ","label":"Team Rocket HQ · section 249","room":"rocket-hq-protein-room","message":"On B3F, search west of the X Special. The original room and X Special reference are reviewed; the Protein is hidden and its exact tile is not located.","source":"https://pokemmo.shoutwiki.com/wiki/Team_Rocket_HQ","id":"b3f-protein","name":"Protein","kind":"hidden","location":"West of X Special","quantity":null,"note":null,"floor":"B3F"},{"region":"Johto","code":"IPKE","area":"Whirl Islands","routeId":"johto:whirl-islands","section":"242","group":"Whirl Islands","label":"Whirl Islands · B1F","room":"whirl-islands-kings-rock-room","message":"On B1F, take the western branch and look southwest of the ladder. Surf and Whirlpool are needed to reach the island; exact item tile and route are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Whirl_Islands","id":"king-s-rock-west","name":"King’s Rock","kind":"item","location":"Westward branch southwest of ladder","quantity":1,"note":null,"floor":"B1F"}]){
  const ref=read(s.area,s.region),key=JSON.stringify([s.routeId,'items',s.id]),d=Q.guideObjectiveDescriptor(ref,key);
  assert(d.roomOnly);assert.equal(d.section,s.section);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);
  const dir={names:{[s.section]:s.label},groups:{[s.group]:[s.section]}};
  assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);
  assert.equal(V.guideRoomSection({...dir,names:{[s.section]:'wrong'}},d,Q.guideRoomMatch),null);
  for(const patch of [{floor:'wrong'},{kind:'gift'},{location:'wrong'},{reportedUnavailable:true},{availabilityDisputed:true}]){
   const bad=structuredClone(ref);Object.assign(bad.collectibles.find(i=>i.id===s.id),patch);assert.equal(Q.guideObjectiveDescriptor(bad,key),null);
  }
 }
});


test('Eight story-selected advisory handoffs point at exact reciprocal doors without confirming travel',async()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),C=require('../v5-challenge.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 for(const s of [{"code":"IPKE","unit":32,"sourceId":"johto:violet-city","destId":"johto:sprout-tower","fromName":"Violet City","toName":"Sprout Tower","region":"Johto","edge":null,"reverse":{"name":"Violet City","direction":"entrance","requires":[]},"missingNote":"Sprout Tower","groups":["Violet City","Sprout Tower"],"key":"handoff:johto:sprout-tower","mapSpec":{"section":"73","target":"110","area":"Violet City","region":"Johto","exitName":"Sprout Tower","goal":{"key":"w5","type":"warp","status":"linked","x":487,"z":228,"target":110,"arrival":[15,28],"target_warp":0,"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":15,"z":28,"target":73,"arrival":[487,228],"target_warp":5,"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Violet City","targetLabel":"Sprout Tower · 1F","routeId":"johto:violet-city","sourceGroup":"Violet City","targetGroup":"Sprout Tower"}},{"code":"IPKE","unit":32,"sourceId":"johto:ecruteak-city","destId":"johto:burned-tower","fromName":"Ecruteak City","toName":"Burned Tower","region":"Johto","edge":{"name":"Burned Tower","direction":"NW entrance","requires":null},"reverse":null,"missingNote":null,"groups":["Ecruteak City","Burned Tower"],"key":"handoff:johto:burned-tower","mapSpec":{"section":"78","target":"7","area":"Ecruteak City","region":"Johto","exitName":"Burned Tower","goal":{"key":"w0","type":"warp","status":"linked","x":376,"z":149,"target":7,"arrival":[15,26],"target_warp":0,"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":15,"z":26,"target":78,"arrival":[376,149],"target_warp":0,"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Ecruteak City","targetLabel":"Burned Tower · 1F","routeId":"johto:ecruteak-city","sourceGroup":"Ecruteak City","targetGroup":"Burned Tower"}},{"code":"IPKE","unit":32,"sourceId":"johto:goldenrod-city","destId":"johto:goldenrod-radio-tower","fromName":"Goldenrod City","toName":"Goldenrod Radio Tower","region":"Johto","edge":null,"reverse":{"name":"Goldenrod City","direction":"entrance near Magnet Train","requires":null},"missingNote":"Radio Tower","groups":["Goldenrod City","Radio Tower"],"key":"handoff:johto:goldenrod-radio-tower","mapSpec":{"section":"76","target":"112","area":"Goldenrod City","region":"Johto","exitName":"Goldenrod Radio Tower","goal":{"key":"w7","type":"warp","status":"linked","x":342,"z":349,"target":112,"arrival":[2,14],"target_warp":0,"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":2,"z":14,"target":76,"arrival":[342,349],"target_warp":7,"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Goldenrod City","targetLabel":"Radio Tower · 1F","routeId":"johto:goldenrod-city","sourceGroup":"Goldenrod City","targetGroup":"Radio Tower"}},{"code":"BPEE","unit":1,"sourceId":"hoenn:route-106","destId":"hoenn:granite-cave","fromName":"Route 106","toName":"Granite Cave","region":"Hoenn","edge":{"name":"Granite Cave","direction":"west","requires":null},"reverse":null,"missingNote":null,"groups":["Route 106","Granite Cave"],"key":"handoff:hoenn:granite-cave","mapSpec":{"section":"0_21","target":"24_7","area":"Route 106","region":"Hoenn","exitName":"Granite Cave","goal":{"key":"w0","type":"warp","status":"linked","x":48,"z":16,"target":"24_7","arrival":[37,12],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":37,"z":12,"target":"0_21","arrival":[48,16],"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Route 106","targetLabel":"Granite Cave · 1F","routeId":"hoenn:route-106","sourceGroup":"Route 106","targetGroup":"Granite Cave"}},{"code":"BPEE","unit":1,"sourceId":"hoenn:sootopolis-city","destId":"hoenn:cave-of-origin","fromName":"Sootopolis City","toName":"Cave of Origin","region":"Hoenn","edge":{"name":"Cave of Origin","direction":"north","requires":null},"reverse":null,"missingNote":null,"groups":["Sootopolis City","Cave of Origin"],"key":"handoff:hoenn:cave-of-origin","mapSpec":{"section":"0_7","target":"24_37","area":"Sootopolis City","region":"Hoenn","exitName":"Cave of Origin","goal":{"key":"w3","type":"warp","status":"linked","x":31,"z":16,"target":"24_37","arrival":[9,20],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":9,"z":20,"target":"0_7","arrival":[31,16],"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Sootopolis City","targetLabel":"Cave of Origin · Entrance","routeId":"hoenn:sootopolis-city","sourceGroup":"Sootopolis City","targetGroup":"Cave of Origin"}},{"code":"BPEE","unit":1,"sourceId":"hoenn:cave-of-origin","destId":"hoenn:sootopolis-city","fromName":"Cave of Origin","toName":"Sootopolis City","region":"Hoenn","edge":{"name":"Sootopolis City","direction":"north","requires":null},"reverse":null,"missingNote":null,"groups":["Cave of Origin","Sootopolis City"],"key":"handoff:hoenn:sootopolis-city","mapSpec":{"section":"24_37","target":"0_7","area":"Cave of Origin","region":"Hoenn","exitName":"Sootopolis City","goal":{"key":"w0","type":"warp","status":"linked","x":9,"z":20,"target":"0_7","arrival":[31,16],"strictReciprocal":true},"reciprocal":{"key":"w3","type":"warp","status":"linked","x":31,"z":16,"target":"24_37","arrival":[9,20],"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Cave of Origin · Entrance","targetLabel":"Sootopolis City","routeId":"hoenn:cave-of-origin","sourceGroup":"Cave of Origin","targetGroup":"Sootopolis City"}},{"code":"BPEE","unit":1,"sourceId":"hoenn:lilycove-city","destId":"hoenn:aqua-hideout","fromName":"Lilycove City","toName":"Aqua Hideout","region":"Hoenn","edge":{"name":"Aqua Hideout","direction":"coastal approach","requires":["Surf","Slateport submarine theft witnessed"]},"reverse":null,"missingNote":null,"groups":["Lilycove City","Aqua Hideout"],"key":"handoff:hoenn:aqua-hideout","mapSpec":{"section":"0_5","target":"24_23","area":"Lilycove City","region":"Hoenn","exitName":"Aqua Hideout","goal":{"key":"w6","type":"warp","status":"linked","x":70,"z":5,"target":"24_23","arrival":[13,27],"strictReciprocal":true},"reciprocal":{"key":"w0","type":"warp","status":"linked","x":13,"z":27,"target":"0_5","arrival":[70,5],"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Lilycove City","targetLabel":"Aqua Hideout · 1F","routeId":"hoenn:lilycove-city","sourceGroup":"Lilycove City","targetGroup":"Aqua Hideout"}},{"code":"BPEE","unit":1,"sourceId":"hoenn:aqua-hideout","destId":"hoenn:lilycove-city","fromName":"Aqua Hideout","toName":"Lilycove City","region":"Hoenn","edge":{"name":"Lilycove City","direction":"harbor cave","requires":["Surf"]},"reverse":null,"missingNote":null,"groups":["Aqua Hideout","Lilycove City"],"key":"handoff:hoenn:lilycove-city","mapSpec":{"section":"24_23","target":"0_5","area":"Aqua Hideout","region":"Hoenn","exitName":"Lilycove City","goal":{"key":"w0","type":"warp","status":"linked","x":13,"z":27,"target":"0_5","arrival":[70,5],"strictReciprocal":true},"reciprocal":{"key":"w6","type":"warp","status":"linked","x":70,"z":5,"target":"24_23","arrival":[13,27],"strictReciprocal":true},"directHandoff":true,"referenceMapOnly":true,"advisoryStoryDoor":true,"sourceName":"Aqua Hideout · 1F","targetLabel":"Lilycove City","routeId":"hoenn:aqua-hideout","sourceGroup":"Aqua Hideout","targetGroup":"Lilycove City"}}]){
  const route=require('../routes/'+s.sourceId.replace(':','-')+'.json'),dest=require('../routes/'+s.destId.replace(':','-')+'.json');
  const target={handoff:dest,advisoryHandoff:true,done:false,keys:[]},key=C.guideMapStepKey(route,target),ref=read(s.fromName,s.region);
  assert.equal(key,JSON.stringify([s.sourceId,'exits',s.key]));
  assert.equal(C.guideMapStepKey(route,{...target,done:true}),null);assert.equal(C.guideMapStepKey(route,{...target,travelHandoff:true}),null);
  assert.equal(C.guideMapStepKey({...route,connections:[...route.connections,{name:s.toName,direction:'wrong',requires:[]}]},target),null);
  assert.equal(C.guideMapArrivalHint({id:'r',startedAt:0},route,dest,key,1),null);
  const goal=Q.guideObjectiveDescriptor(ref,key);assert(goal.referenceMapOnly&&goal.advisoryStoryDoor&&goal.directHandoff);assert.equal(goal.section,s.mapSpec.section);
  const unit=s.unit,directory={unit,names:{[goal.section]:goal.sourceName,[goal.target]:goal.targetLabel},groups:{[s.groups[0]]:[goal.section],[s.groups[1]]:[goal.target]}};
  const terrain=m=>{const x=Math.floor(m.x/unit),z=Math.floor(m.z/unit);return {bounds:[x,z,x+1,z+1],cells:[{x,z,w:1,h:1}],complete_terrain:true,markers:[m]};};
  const rooms={[goal.section]:terrain(goal.goal),[goal.target]:terrain(goal.reciprocal)},release='a'.repeat(64);
  const args={client:{section:async(c,id,r)=>({section:rooms[id]})},region:s.code,release,directory,targets:{goal,hasPrior:true},matcher:Q.guideWarpMarker};
  const valid=await V.verifyGuideExitTargets(args);assert(valid&&valid.exitRelease===release);assert.equal(valid.portalJourney,undefined);assert.equal(valid.priorExitEntry,undefined);
  for(const id of [goal.section,goal.target]){
   const names={...directory.names,[id]:'stale label'};assert.equal(await V.verifyGuideExitTargets({...args,directory:{...directory,names}}),null);
   rooms[id].complete_terrain=false;assert.equal(await V.verifyGuideExitTargets(args),null);rooms[id].complete_terrain=true;
   const marker=rooms[id].markers[0];rooms[id].markers=[{...marker,conditional:true}];assert.equal(await V.verifyGuideExitTargets(args),null);rooms[id].markers=[marker,marker];assert.equal(await V.verifyGuideExitTargets(args),null);rooms[id].markers=[marker];
  }
 }
});


test('21 independently source-listed Johto trainer references select only the reviewed area or floor',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 let count=0;
 for(const s of [{"region":"Johto","area":"Union Cave","routeId":"johto:union-cave","section":"154","group":"Union Cave","label":"Union Cave · B2F","room":"mmo-trainer-area-154","message":"The PokeMMO trainer reference lists Union Cave B2F south. The original B2F layout is shown; the exact trainer tile and current access are not confirmed.","source":"https://pokemmo.shoutwiki.com/wiki/Union_Cave","communitySource":"https://forums.pokemmo.com/index.php?/topic/194586-every-single-rebattle-payout-in-johto/&do=findComment&comment=2206443","sourceArea":"B2F south","trainers":[{"id":"npc:johto:union-cave:tyrone","name":"Super Nerd Tyrone","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Union_Cave&oldid=65869","floor":null,"rematchListed":false}]},{"region":"Johto","area":"Route 33","routeId":"johto:route-33","section":"37","group":"Route 33","label":"Route 33","room":"mmo-trainer-area-37","message":"The PokeMMO trainer reference places this encounter on Route 33. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","source":"https://pokemmo.shoutwiki.com/wiki/Johto_Route_33","communitySource":"https://forums.pokemmo.com/index.php?/topic/194586-every-single-rebattle-payout-in-johto/&do=findComment&comment=2206443","sourceArea":"Route 33","trainers":[{"id":"npc:johto:route-33:jason","name":"Youngster Jason","source":null,"floor":null,"rematchListed":true}]},{"region":"Johto","area":"Ilex Forest","routeId":"johto:ilex-forest","section":"117","group":"Ilex Forest","label":"Ilex Forest · section 117","room":"mmo-trainer-area-117","message":"The PokeMMO trainer reference places this encounter on Ilex Forest. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","source":"https://pokemmo.shoutwiki.com/wiki/Ilex_Forest","communitySource":"https://forums.pokemmo.com/index.php?/topic/194586-every-single-rebattle-payout-in-johto/&do=findComment&comment=2206443","sourceArea":"Ilex Forest","trainers":[{"id":"npc:johto:ilex-forest:dion","name":"Bug Catcher Dion","source":null,"floor":null,"rematchListed":true},{"id":"npc:johto:ilex-forest:stacey","name":"Bug Catcher Stacey","source":null,"floor":null,"rematchListed":true},{"id":"npc:johto:ilex-forest:rob","name":"Bug Catcher Rob","source":null,"floor":null,"rematchListed":true},{"id":"npc:johto:ilex-forest:doug","name":"Bug Catcher Doug","source":null,"floor":null,"rematchListed":true}]},{"region":"Johto","area":"Route 34","routeId":"johto:route-34","section":"38","group":"Route 34","label":"Route 34","room":"mmo-trainer-area-38","message":"The PokeMMO trainer reference places this encounter on Route 34. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","source":"https://pokemmo.shoutwiki.com/wiki/Johto_Route_34","communitySource":"https://forums.pokemmo.com/index.php?/topic/194586-every-single-rebattle-payout-in-johto/&do=findComment&comment=2206443","sourceArea":"Route 34","trainers":[{"id":"npc:johto:route-34:youngster-owen","name":"Youngster Owen","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Johto_Route_34&oldid=62758","floor":null,"rematchListed":true},{"id":"npc:johto:route-34:bird-keeper-hank","name":"Bird Keeper Hank","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Johto_Route_34&oldid=62758","floor":null,"rematchListed":true}]},{"region":"Johto","area":"Route 35","routeId":"johto:route-35","section":"39","group":"Route 35","label":"Route 35","room":"mmo-trainer-area-39","message":"The PokeMMO trainer reference places this encounter on Route 35. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","source":"https://pokemmo.shoutwiki.com/wiki/Johto_Route_35","communitySource":"https://forums.pokemmo.com/index.php?/topic/194586-every-single-rebattle-payout-in-johto/&do=findComment&comment=2206443","sourceArea":"Route 35","trainers":[{"id":"npc:johto:route-35:youngster-warren","name":"Youngster Warren","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Johto_Route_35&oldid=66610","floor":null,"rematchListed":null}]},{"region":"Johto","area":"Route 36","routeId":"johto:route-36","section":"40","group":"Route 36","label":"Route 36","room":"mmo-trainer-area-40","message":"The PokeMMO trainer reference places this encounter on Route 36. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","source":"https://pokemmo.shoutwiki.com/wiki/Johto_Route_36","communitySource":"https://forums.pokemmo.com/index.php?/topic/194586-every-single-rebattle-payout-in-johto/&do=findComment&comment=2206443","sourceArea":"Route 36","trainers":[{"id":"npc:johto:route-36:bird-keeper-justin","name":"Bird Keeper Justin","source":null,"floor":null,"rematchListed":false}]},{"region":"Johto","area":"Route 38","routeId":"johto:route-38","section":"42","group":"Route 38","label":"Route 38","room":"mmo-trainer-area-42","message":"The PokeMMO trainer reference places this encounter on Route 38. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","source":"https://pokemmo.shoutwiki.com/wiki/Johto_Route_38","communitySource":"https://forums.pokemmo.com/index.php?/topic/194586-every-single-rebattle-payout-in-johto/&do=findComment&comment=2206443","sourceArea":"Route 38","trainers":[{"id":"npc:johto:route-38:bird-keeper-gail","name":"Bird Keeper Gail","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Johto_Route_38&oldid=60794","floor":null,"rematchListed":false},{"id":"npc:johto:route-38:picnicker-sharon","name":"Picnicker Sharon","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Johto_Route_38&oldid=60794","floor":null,"rematchListed":true}]},{"region":"Johto","area":"Route 39","routeId":"johto:route-39","section":"43","group":"Route 39","label":"Route 39","room":"mmo-trainer-area-43","message":"The PokeMMO trainer reference places this encounter on Route 39. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","source":"https://pokemmo.shoutwiki.com/wiki/Johto_Route_39","communitySource":"https://forums.pokemmo.com/index.php?/topic/194586-every-single-rebattle-payout-in-johto/&do=findComment&comment=2206443","sourceArea":"Route 39","trainers":[{"id":"npc:johto:route-39:pok-fan-joshua","name":"Pokéfan Joshua","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Johto_Route_39&oldid=66612","floor":null,"rematchListed":true}]},{"region":"Johto","area":"Route 44","routeId":"johto:route-44","section":"46","group":"Route 44","label":"Route 44","room":"mmo-trainer-area-46","message":"The PokeMMO trainer reference places this encounter on Route 44. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","source":"https://pokemmo.shoutwiki.com/wiki/Johto_Route_44","communitySource":"https://forums.pokemmo.com/index.php?/topic/194586-every-single-rebattle-payout-in-johto/&do=findComment&comment=2206443","sourceArea":"Route 44","trainers":[{"id":"npc:johto:route-44:bird-keeper-roy","name":"Bird Keeper Roy","source":null,"floor":null,"rematchListed":true}]},{"region":"Johto","area":"Route 45","routeId":"johto:route-45","section":"47","group":"Route 45","label":"Route 45","room":"mmo-trainer-area-47","message":"The PokeMMO trainer reference places this encounter on Route 45. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","source":"https://pokemmo.shoutwiki.com/wiki/Johto_Route_45","communitySource":"https://forums.pokemmo.com/index.php?/topic/194586-every-single-rebattle-payout-in-johto/&do=findComment&comment=2206443","sourceArea":"Route 45","trainers":[{"id":"npc:johto:route-45:ace-trainer-quinn","name":"Ace Trainer Quinn","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Johto_Route_45&oldid=60801","floor":null,"rematchListed":false},{"id":"npc:johto:route-45:fisherman-kyler","name":"Fisherman Kyler","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Johto_Route_45&oldid=60801","floor":null,"rematchListed":false}]},{"region":"Johto","area":"Route 47","routeId":"johto:route-47","section":"151","group":"Route 47","label":"Route 47","room":"mmo-trainer-area-151","message":"The PokeMMO trainer reference places this encounter on Route 47. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","source":"https://pokemmo.shoutwiki.com/wiki/Johto_Route_47","communitySource":"https://forums.pokemmo.com/index.php?/topic/194586-every-single-rebattle-payout-in-johto/&do=findComment&comment=2206443","sourceArea":"Route 47","trainers":[{"id":"npc:johto:route-47:bird-keeper-josh","name":"Bird Keeper Josh","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Johto_Route_47&oldid=66516","floor":null,"rematchListed":false},{"id":"npc:johto:route-47:swimmer-esteban","name":"Swimmer Esteban","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Johto_Route_47&oldid=66516","floor":null,"rematchListed":false},{"id":"npc:johto:route-47:pokefan-trevor","name":"Pokéfan Trevor","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Johto_Route_47&oldid=66516","floor":null,"rematchListed":false}]},{"region":"Johto","area":"Route 48","routeId":"johto:route-48","section":"152","group":"Route 48","label":"Route 48","room":"mmo-trainer-area-152","message":"The PokeMMO trainer reference places this encounter on Route 48. The original area map is shown; this trainer has not been matched to an exact current actor or tile.","source":"https://pokemmo.shoutwiki.com/wiki/Johto_Route_48","communitySource":"https://forums.pokemmo.com/index.php?/topic/194586-every-single-rebattle-payout-in-johto/&do=findComment&comment=2206443","sourceArea":"Route 48","trainers":[{"id":"npc:johto:route-48:pokefan-alex","name":"Pokéfan Alex","source":null,"floor":null,"rematchListed":false},{"id":"npc:johto:route-48:picknicker-heidi","name":"Picknicker Heidi","source":null,"floor":null,"rematchListed":false}]}]){
  const ref=read(s.area,s.region),d=Q.guideObjectiveDescriptor(ref,JSON.stringify([s.routeId,'rooms',s.room]));assert(d.roomOnly);
  const dir={names:{[s.section]:s.label},groups:{[s.group]:[s.section]}};assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);
  for(const t of s.trainers){
   const key=JSON.stringify([s.routeId,'trainers',t.id]);assert.deepEqual(Q.guideObjectiveDescriptor(ref,key),d);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);count++;
   for(const patch of [{name:'wrong'},{floor:'wrong'},{source:'wrong'},{reportedUnavailable:true},{identityUnknown:true},{availabilityDisputed:true}]){
    const bad=structuredClone(ref);Object.assign(bad.trainers.find(r=>r.id===t.id),patch);assert.equal(Q.guideObjectiveDescriptor(bad,key),null);
   }
   const dupe=structuredClone(ref);dupe.trainers.push(dupe.trainers.find(r=>r.id===t.id));assert.equal(Q.guideObjectiveDescriptor(dupe,key),null);
   assert.equal(Q.guideObjectiveDescriptor({...ref,source:{url:'wrong'}},key),null);
  }
 }
 assert.equal(count,21);
});


test('three Seafloor Grunts select source-reviewed rooms without claiming individual tiles',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 let count=0;
 for(const s of [{"region":"Hoenn","area":"Seafloor Cavern","routeId":"hoenn:seafloor-cavern","section":"24_30","group":"Seafloor Cavern","label":"Seafloor Cavern · Room 3","room":"mmo-seafloor-24_30","message":"The community PokeMMO trainer table places this encounter in Seafloor Cavern Room 3. The reviewed original room layout is shown. Individual battle tile, activation and walking route remain unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Seafloor_Cavern","communitySource":"https://pokemmo.shoutwiki.com/wiki/Seafloor_Cavern#Trainers","sourceArea":"Room 3","trainers":[{"id":"npc:hoenn:seafloor-cavern:team-aqua-grunt-3","name":"Team Aqua Grunt","source":null,"floor":"Room 3","rematchListed":false,"levels":[35]},{"id":"npc:hoenn:seafloor-cavern:team-aqua-grunt-4","name":"Team Aqua Grunt","source":null,"floor":"Room 3","rematchListed":false,"levels":[36]}]},{"region":"Hoenn","area":"Seafloor Cavern","routeId":"hoenn:seafloor-cavern","section":"24_34","group":"Seafloor Cavern","label":"Seafloor Cavern · Room 7","room":"mmo-seafloor-24_34","message":"The community PokeMMO trainer table places this encounter in Seafloor Cavern Room 7. The reviewed original room layout is shown. Individual battle tile, activation and walking route remain unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Seafloor_Cavern","communitySource":"https://pokemmo.shoutwiki.com/wiki/Seafloor_Cavern#Trainers","sourceArea":"Room 7","trainers":[{"id":"npc:hoenn:seafloor-cavern:team-aqua-grunt-5","name":"Team Aqua Grunt","source":null,"floor":"Room 7","rematchListed":false,"levels":[35,35]}]}]){
  const ref=read(s.area,s.region),d=Q.guideObjectiveDescriptor(ref,JSON.stringify([s.routeId,'rooms',s.room]));assert(d.roomOnly);
  const dir={names:{[s.section]:s.label},groups:{[s.group]:[s.section]}};assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);
  assert.equal(V.guideRoomSection({...dir,names:{[s.section]:'Wrong room'}},d,Q.guideRoomMatch),null);
  for(const t of s.trainers){
   const key=JSON.stringify([s.routeId,'trainers',t.id]);assert.deepEqual(Q.guideObjectiveDescriptor(ref,key),d);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);count++;
   for(const patch of [{name:'wrong'},{floor:'wrong'},{team:[{level:99}]},{rematchListed:true},{reportedUnavailable:true},{identityUnknown:true},{availabilityDisputed:true}]){
    const bad=structuredClone(ref);Object.assign(bad.trainers.find(r=>r.id===t.id),patch);assert.equal(Q.guideObjectiveDescriptor(bad,key),null);
   }
   const dupe=structuredClone(ref);dupe.trainers.push(dupe.trainers.find(r=>r.id===t.id));assert.equal(Q.guideObjectiveDescriptor(dupe,key),null);
   assert.equal(Q.guideObjectiveDescriptor({...ref,source:{url:'wrong'}},key),null);
  }
 }
 assert.equal(count,3);
});


test('Mt. Mortar named floors and two source-reviewed collection room references stay bound to exact section IDs',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 const names=[["Johto","Mt. Mortar 1F back cave","250","Mt. Mortar","Mt. Mortar · section 250","Mt. Mortar · 1F back cave"],["Johto","Mt. Mortar 2F","251","Mt. Mortar","Mt. Mortar · section 251","Mt. Mortar · 2F"],["Johto","Mt. Mortar B1F","252","Mt. Mortar","Mt. Mortar · section 252","Mt. Mortar · B1F"]],dir={names:Object.fromEntries(names.map(r=>[r[2],r[4]])),groups:{'Mt. Mortar':names.map(r=>r[2])}};
 for(const [region,name,id,group,label,display] of names){
  assert.equal(V.placeRows(region,dir.names).find(r=>r.id===id).display,display);
  assert.equal(V.resolvePlace(dir.names,{name},'a'.repeat(64),region,dir.groups),id);
  assert.equal(V.resolvePlace({...dir.names,[id]:'stale'},{name},'a'.repeat(64),region,dir.groups),null);
  assert.equal(V.resolvePlace(dir.names,{name},'a'.repeat(64),region,{'Other':[id]}),null);
 }
 const ref=read('Mt. Mortar','Johto');
 for(const s of [{"region":"Johto","area":"Mt. Mortar","routeId":"johto:mt-mortar","section":"250","group":"Mt. Mortar","label":"Mt. Mortar · section 250","room":"mortar-magmarizer-back-cave","message":"Find Super Nerd Markus in the back cave, then follow the lower Rock Climb route east. Strength and Rock Climb are needed. The original floor is shown; the exact current pickup tile and route are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Mt._Mortar","code":"IPKE","id":"lower-cave-south-magmarizer-5","name":"Magmarizer","kind":"item","location":"Lower Rock Climb path east of Markus","quantity":null,"note":null,"floor":"Lower Cave south","requires":["Strength","Rock Climb"]},{"region":"Johto","area":"Mt. Mortar","routeId":"johto:mt-mortar","section":"252","group":"Mt. Mortar","label":"Mt. Mortar · section 252","room":"mortar-pp-up-basement","message":"Look along the left side after entering the basement from the entrance cave. Surf is needed. The original basement layout is shown; the exact current pickup tile and route are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Mt._Mortar","code":"IPKE","id":"basement-south-pp-up-1","name":"PP Up","kind":"item","location":"Left side near entrance","quantity":null,"note":null,"floor":"Basement south","requires":["Surf"]}]){
  const key=JSON.stringify([s.routeId,'items',s.id]),d=Q.guideObjectiveDescriptor(ref,key);
  assert(d.roomOnly);assert.equal(d.section,s.section);assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);
  assert.equal(V.guideRoomSection({...dir,names:{...dir.names,[s.section]:'wrong'}},d,Q.guideRoomMatch),null);
  for(const patch of [{floor:'wrong'},{location:'wrong'},{requires:[]},{reportedUnavailable:true},{availabilityDisputed:true}]){
   const bad=structuredClone(ref);Object.assign(bad.collectibles.find(i=>i.id===s.id),patch);assert.equal(Q.guideObjectiveDescriptor(bad,key),null);
  }
  const dupe=structuredClone(ref);dupe.collectibles.push(dupe.collectibles.find(i=>i.id===s.id));assert.equal(Q.guideObjectiveDescriptor(dupe,key),null);
 }
 assert.equal(Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items','lower-cave-north-iron-2'])),null);
});


test('14 Kanto underground arrival targets select the exact source member and reject ambiguous or blocked doors',async()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),R=require('../beta-map-content-links.cjs'),C=require('../v5-challenge.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 const rows=[{"region":"Kanto","fromArea":"Underground Route 5-6","toArea":"Route 6","source":"kanto:underground-route-5-6","dest":"kanto:route-6","id":"handoff:kanto:route-6","from":"1_32","to":"3_24","labels":["Underground Path · South entrance","Route 6"],"goals":[{"kind":"items","id":"rare","name":"Rare Candy","points":29,"facing":{}},{"kind":"items","id":"sitrus","name":"Sitrus Berry","points":23,"facing":{}},{"kind":"trainers","id":"npc:kanto:route-6:bug-catcher-keigo","name":"Bug Catcher Keigo","points":18,"facing":{"movement":10,"nativeFacingMode":"fixed movement type","nativeInitialFacing":"east"}},{"kind":"trainers","id":"npc:kanto:route-6:bug-catcher-elijah","name":"Bug Catcher Elijah","points":12,"facing":{"movement":9,"nativeFacingMode":"fixed movement type","nativeInitialFacing":"west"}},{"kind":"trainers","id":"npc:kanto:route-6:picnicker-isabelle","name":"Picnicker Isabelle","points":26,"facing":{"movement":9,"nativeFacingMode":"fixed movement type","nativeInitialFacing":"west"}},{"kind":"trainers","id":"npc:kanto:route-6:camper-jeff","name":"Camper Jeff","points":27,"facing":{"movement":9,"nativeFacingMode":"fixed movement type","nativeInitialFacing":"west"}}],"sourceGroup":"Underground Path","aBounds":[0,0,13,10],"bBounds":[0,0,24,40]},{"region":"Kanto","fromArea":"Underground Route 7-8","toArea":"Route 7","source":"kanto:underground-route-7-8","dest":"kanto:route-7","id":"handoff:kanto:route-7","from":"1_33","to":"3_25","labels":["Underground Path · West entrance","Route 7"],"goals":[{"kind":"items","id":"wepear","name":"Wepear Berry","points":9,"facing":{}}],"sourceGroup":"Underground Path","aBounds":[0,0,13,10],"bBounds":[0,0,24,20]},{"region":"Kanto","fromArea":"Underground Route 7-8","toArea":"Route 8","source":"kanto:underground-route-7-8","dest":"kanto:route-8","id":"handoff:kanto:route-8","from":"1_35","to":"3_26","labels":["Underground Path · East entrance","Route 8"],"goals":[{"kind":"trainers","id":"npc:kanto:route-8:lass-julia","name":"Lass Julia","points":72,"facing":{"movement":9,"nativeFacingMode":"fixed movement type","nativeInitialFacing":"west"}},{"kind":"trainers","id":"npc:kanto:route-8:gamer-rich","name":"Gamer Rich","points":68,"facing":{"movement":8,"nativeFacingMode":"fixed movement type","nativeInitialFacing":"south"}},{"kind":"trainers","id":"npc:kanto:route-8:lass-paige","name":"Lass Paige","points":36,"facing":{"movement":9,"nativeFacingMode":"fixed movement type","nativeInitialFacing":"west"}},{"kind":"trainers","id":"npc:kanto:route-8:super-nerd-leslie","name":"Super Nerd Leslie","points":37,"facing":{"movement":10,"nativeFacingMode":"fixed movement type","nativeInitialFacing":"east"}},{"kind":"trainers","id":"npc:kanto:route-8:lass-andrea","name":"Lass Andrea","points":34,"facing":{"movement":9,"nativeFacingMode":"fixed movement type","nativeInitialFacing":"west"}},{"kind":"trainers","id":"npc:kanto:route-8:lass-megan","name":"Lass Megan","points":35,"facing":{"movement":10,"nativeFacingMode":"fixed movement type","nativeInitialFacing":"east"}},{"kind":"trainers","id":"npc:kanto:route-8:super-nerd-aidan","name":"Super Nerd Aidan","points":5,"facing":{"movement":10,"nativeFacingMode":"fixed movement type","nativeInitialFacing":"east"}}],"sourceGroup":"Underground Path","aBounds":[0,0,13,10],"bBounds":[0,0,72,20]}];let count=0;
 const room=(bounds,markers)=>{const [x,z,x1,z1]=bounds,w=x1-x,h=z1-z;return {section:{bounds,complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x,z,w,h}],markers}}};
 for(const s of rows){
  const source=read(s.fromArea,s.region),dest=read(s.toArea,s.region),src=require('../routes/'+s.source.replace(':','-')+'.json'),dst=require('../routes/'+s.dest.replace(':','-')+'.json'),key=JSON.stringify([s.source,'exits',s.id]),arrival=Q.guideObjectiveDescriptor(source,key);
  assert.equal(C.guideMapArrivalHint({id:'r',startedAt:0},src,dst,key,1)?.key,key);
  assert.equal(C.guideMapArrivalHint({id:'r',startedAt:2},src,dst,key,1),null);
  const directory={unit:1,names:{[s.from]:s.labels[0],[s.to]:s.labels[1],other:'Underground Path · Other entrance'},groups:{'Underground Path':[s.from,'other'],[s.toArea]:[s.to]}};
  for(const g of s.goals){
   const goal=Q.guideObjectiveDescriptor(dest,JSON.stringify([s.dest,g.kind,g.id]));assert(goal&&arrival);
   const raw=[...R.regionalRecords,...R.regionalActorRecords].find(r=>r.code==='BPRE'&&r.section===s.to&&r.key===goal.key);assert(raw);
   const marker=R.regionalMarkerAnnotation('BPRE',s.to,{...raw,...(raw.kind!=='interaction'?{nativeItemName:raw.originalName||raw.name}:{}),...g.facing});
   assert(Q.guideObjectiveMarker(goal,s.to,[marker]));
   const rooms={[s.from]:room(s.aBounds,[arrival.goal]),[s.to]:room(s.bBounds,[arrival.reciprocal,marker])};
   const args={client:{async section(_,id){return rooms[id]}},region:'BPRE',release,directory,targets:{arrival,goal},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,areaResolver:Q.regionalAreaName};
   assert.equal((await V.planGuideArrivalConnection(args))?.to,s.to,g.id);count++;
   assert.equal(await V.planGuideArrivalConnection({...args,directory:{...directory,groups:{'Other':[s.from],[s.toArea]:[s.to]}}}),null);
   assert.equal(await V.planGuideArrivalConnection({...args,directory:{...directory,names:{...directory.names,[s.from]:'Underground Path · Wrong entrance'}}}),null);
   assert.equal(await V.planGuideArrivalConnection({...args,targets:{arrival,goal,prior:goal}}),null);
   rooms[s.to]=room(s.bBounds,[{...arrival.reciprocal,conditional:true},marker]);assert.equal(await V.planGuideArrivalConnection(args),null);
   rooms[s.to]=room(s.bBounds,[arrival.reciprocal,marker]);rooms[s.to].section.walkGrid=Buffer.alloc((s.bBounds[2]-s.bBounds[0])*(s.bBounds[3]-s.bBounds[1])).toString('base64');assert.equal(await V.planGuideArrivalConnection(args),null);
  }
 }
 assert.equal(count,14);
});


test('60 named Johto original rooms retain exact section IDs, not current-game access claims',()=>{
 const V=require('../v5-incremental-map-viewer.js'),rows=[["Johto","Route 29 Route 46 gatehouse","134","Route 29","Route 29 · section 134","Route 29 · Route 46 gatehouse"],["Johto","Route 34 Ilex Forest gatehouse","171","Route 34","Route 34 · section 171","Route 34 · Ilex Forest gatehouse"],["Johto","Route 34 Pokémon Day Care","331","Route 34","Route 34 · section 331","Route 34 · Pokémon Day Care"],["Johto","Route 36 Violet City gatehouse","149","Route 36","Route 36 · section 149","Route 36 · Violet City gatehouse"],["Johto","Route 38 Ecruteak City gatehouse","172","Route 38","Route 38 · section 172","Route 38 · Ecruteak City gatehouse"],["Johto","Route 39 Moomoo Farm stable","215","Route 39","Route 39 · section 215","Route 39 · Moomoo Farm stable"],["Johto","Route 42 Ecruteak City gatehouse","132","Route 42","Route 42 · section 132","Route 42 · Ecruteak City gatehouse"],["Johto","Route 43 Mahogany Town gatehouse","142","Route 43","Route 43 · section 142","Route 43 · Mahogany Town gatehouse"],["Johto","Route 43 Gatehouse","245","Route 43","Route 43 · section 245","Route 43 · Gatehouse"],["Johto","Violet City Pokémon School","159","Violet City","Violet City · section 159","Violet City · Pokémon School"],["Johto","Violet City Northwest house","160","Violet City","Violet City · section 160","Violet City · Northwest house"],["Johto","Azalea Town Charcoal kiln","163","Azalea Town","Azalea Town · section 163","Azalea Town · Charcoal kiln"],["Johto","Cianwood City Pharmacy","233","Cianwood City","Cianwood City · section 233","Cianwood City · Pharmacy"],["Johto","Goldenrod City Magnet Train station 2F","198","Goldenrod City","Goldenrod City · section 198","Goldenrod City · Magnet Train station 2F"],["Johto","Goldenrod City Tunnel B2F","201","Goldenrod City","Goldenrod City · section 201","Goldenrod City · Tunnel B2F"],["Johto","Goldenrod City Magnet Train station 2F (empty variant)","519","Goldenrod City","Goldenrod City · section 519","Goldenrod City · Magnet Train station 2F (empty variant)"],["Johto","Olivine City Café","231","Olivine City","Olivine City · section 231","Olivine City · Café"],["Johto","Olivine City S.S. Aqua port interior","240","Olivine City","Olivine City · section 240","Olivine City · S.S. Aqua port interior"],["Johto","Olivine City S.S. Aqua port exterior","330","Olivine City","Olivine City · section 330","Olivine City · S.S. Aqua port exterior"],["Johto","Ecruteak City Bell Tower barrier station corridor","216","Ecruteak City","Ecruteak City · section 216","Ecruteak City · Bell Tower barrier station corridor"],["Johto","Mahogany Town Souvenir shop","116","Mahogany Town","Mahogany Town · section 116","Mahogany Town · Souvenir shop"],["Johto","Mahogany Town East house","133","Mahogany Town","Mahogany Town · section 133","Mahogany Town · East house"],["Johto","Route 40 Battle Frontier gatehouse","366","Route 40","Route 40 · section 366","Route 40 · Battle Frontier gatehouse"],["Johto","Safari Zone Gate Entrance interior","173","Safari Zone Gate","Safari Zone Gate · section 173","Safari Zone Gate · Entrance interior"],["Johto","Ilex Forest Forest interior","117","Ilex Forest","Ilex Forest · section 117","Ilex Forest · Forest interior"],["Johto","Goldenrod Tunnel B1F","199","Goldenrod Tunnel","Goldenrod Tunnel · section 199","Goldenrod Tunnel · B1F"],["Johto","Dragon’s Den Main cave","253","Dragon’s Den","Dragon’s Den · section 253","Dragon’s Den · Main cave"],["Johto","Pokéathlon Dome 2F entrance","283","Pokéathlon Dome","Pokéathlon Dome · section 283","Pokéathlon Dome · 2F entrance"],["Johto","Pokéathlon Dome B1F Solidarity room","284","Pokéathlon Dome","Pokéathlon Dome · section 284","Pokéathlon Dome · B1F Solidarity room"],["Johto","Pokéathlon Dome B1F Trust room","285","Pokéathlon Dome","Pokéathlon Dome · section 285","Pokéathlon Dome · B1F Trust room"],["Johto","Pokéathlon Dome B1F Potential room","286","Pokéathlon Dome","Pokéathlon Dome · section 286","Pokéathlon Dome · B1F Potential room"],["Johto","Pokéathlon Dome B1F Friendship room","287","Pokéathlon Dome","Pokéathlon Dome · section 287","Pokéathlon Dome · B1F Friendship room"],["Johto","Global Terminal 2F","412","Global Terminal","Global Terminal · section 412","Global Terminal · 2F"],["Johto","Global Terminal 3F","413","Global Terminal","Global Terminal · section 413","Global Terminal · 3F"],["Johto","Team Rocket HQ B2F","248","Team Rocket HQ","Team Rocket HQ · section 248","Team Rocket HQ · B2F"],["Johto","Team Rocket HQ B3F","249","Team Rocket HQ","Team Rocket HQ · section 249","Team Rocket HQ · B3F"],["Johto","Battle Tower Main room","265","Battle Tower","Battle Tower · section 265","Battle Tower · Main room"],["Johto","Battle Tower Partner room","271","Battle Tower","Battle Tower · section 271","Battle Tower · Partner room"],["Johto","Battle Frontier Frontier Access gatehouse","273","Battle Frontier","Battle Frontier · section 273","Battle Frontier · Frontier Access gatehouse"],["Johto","Battle Factory Original interior","275","Battle Factory","Battle Factory · section 275","Battle Factory · Original interior"],["Johto","Battle Hall Original interior","276","Battle Hall","Battle Hall · section 276","Battle Hall · Original interior"],["Johto","Battle Castle Original interior","277","Battle Castle","Battle Castle · section 277","Battle Castle · Original interior"],["Johto","Battle Arcade Original interior","278","Battle Arcade","Battle Arcade · section 278","Battle Arcade · Original interior"],["Johto","Cliff Edge Gate Gatehouse","279","Cliff Edge Gate","Cliff Edge Gate · section 279","Cliff Edge Gate · Gatehouse"],["Johto","S.S. Aqua 1F main deck","307","S.S. Aqua","S.S. Aqua · section 307","S.S. Aqua · 1F main deck"],["Johto","S.S. Aqua Captain’s room","308","S.S. Aqua","S.S. Aqua · section 308","S.S. Aqua · Captain’s room"],["Johto","S.S. Aqua 1F southeast cabins","309","S.S. Aqua","S.S. Aqua · section 309","S.S. Aqua · 1F southeast cabins"],["Johto","S.S. Aqua 1F southwest cabins","310","S.S. Aqua","S.S. Aqua · section 310","S.S. Aqua · 1F southwest cabins"],["Johto","S.S. Aqua 1F northeast cabins","311","S.S. Aqua","S.S. Aqua · section 311","S.S. Aqua · 1F northeast cabins"],["Johto","S.S. Aqua 1F northwest cabins","328","S.S. Aqua","S.S. Aqua · section 328","S.S. Aqua · 1F northwest cabins"],["Johto","S.S. Aqua B1F","329","S.S. Aqua","S.S. Aqua · section 329","S.S. Aqua · B1F"],["Johto","Cliff Cave Cave interior","342","Cliff Cave","Cliff Cave · section 342","Cliff Cave · Cave interior"],["Johto","Safari Zone Entrance exterior","357","Safari Zone","Safari Zone · section 357","Safari Zone · Entrance exterior"],["Johto","Sinjoh Ruins Original exterior","521","Sinjoh Ruins","Sinjoh Ruins · section 521","Sinjoh Ruins · Original exterior"],["Johto","Sinjoh Ruins Original stage","522","Sinjoh Ruins","Sinjoh Ruins · section 522","Sinjoh Ruins · Original stage"],["Johto","Sinjoh Ruins Original cabin","523","Sinjoh Ruins","Sinjoh Ruins · section 523","Sinjoh Ruins · Original cabin"],["Johto","Embedded Tower Original Groudon room","524","Embedded Tower","Embedded Tower · section 524","Embedded Tower · Original Groudon room"],["Johto","Embedded Tower Original Kyogre room","525","Embedded Tower","Embedded Tower · section 525","Embedded Tower · Original Kyogre room"],["Johto","Embedded Tower Original Rayquaza room","526","Embedded Tower","Embedded Tower · section 526","Embedded Tower · Original Rayquaza room"],["Johto","Pokémon League Original wireless room","539","Pokémon League","Pokémon League · section 539","Pokémon League · Original wireless room"]];
 assert.equal(rows.length,60);
 for(const [region,name,id,group,label,display] of rows){
  const names={[id]:label,other:group+' · Other room'},groups={[group]:[id,'other']};
  assert.equal(V.resolvePlace(names,{name},release,region,groups),id);
  assert.equal(V.resolvePlace(names,{name:display},release,region,groups),id);
  assert.equal(V.resolvePlace({...names,[id]:'Stale label'},{name},release,region,groups),null);
  assert.equal(V.resolvePlace({...names,duplicate:label},{name},release,region,groups),null);
  assert.equal(V.resolvePlace(names,{name},release,region,{...groups,Other:[id]}),null);
  assert.equal(V.resolvePlace(names,{name},release,region,{[group]:[id,id,'other']}),null);
  assert.equal(V.placeRows(region,names).find(r=>r.id===id).display,display);
  assert.equal(V.searchPlaces(V.placeRows(region,names),display)[0].id,id);
 }
});


test('14 disconnected original unused Johto rooms are excluded from discovery without deleting raw map records',()=>{
 const V=require('../v5-incremental-map-viewer.js'),unused={"82":"Jubilife City · section 82","105":"Jubilife City · section 105","161":"Jubilife City · section 161","175":"Jubilife City · section 175","128":"Ecruteak City · section 128","129":"Ecruteak City · section 129","130":"Ecruteak City · section 130","208":"Goldenrod City · section 208","209":"Goldenrod City · section 209","210":"Goldenrod City · section 210","211":"Goldenrod City · section 211","212":"Goldenrod City · section 212","213":"Goldenrod City · section 213","274":"Battle Tower · section 274"},names={...unused,76:'Goldenrod City',78:'Ecruteak City',272:'Battle Frontier · section 272',150:'Pokéathlon Dome · section 150'},keys=Object.keys(unused);
 assert.equal(V.placeRows('Johto',names).length,4);assert.equal(V.placeRows('Sinnoh',names).length,Object.keys(names).length);
 for(const id of keys){
  assert.equal(V.resolvePlace(names,{name:names[id]},release,'Johto',{}),null);
  // Existing exact deep link read remains supported, with selected section visible.
  assert.equal(V.resolvePlace(names,{name:names[id],id,release},release,'Johto',{}),id);
  assert.deepEqual(V.visibleAreaSections('Johto',names,['76',id],'76'),['76']);
  assert.deepEqual(V.visibleAreaSections('Johto',names,['76',id],id),['76',id]);
  assert.deepEqual(V.visibleAreaSections('Johto',names,['76',id],'76',[id]),['76',id]);
  const restored={...names,[id]:'Reviewed new map '+id};
  assert(V.placeRows('Johto',restored).some(r=>r.id===id));
  assert.equal(V.resolvePlace(restored,{name:restored[id]},release,'Johto',{}),id);
 }
 assert.equal(V.resolvePlace(names,{name:'Jubilife City'},release,'Johto',{'Jubilife City':['82']}),null);
 assert(!V.searchPlaces(V.placeRows('Johto',names),'Jubilife').length);
 assert(V.placeRows('Johto',names).some(r=>r.id==='150')); // not disconnected; leave visible
});


test('Fourteen reviewed Unova trainer area and floor references resolve to exact original views without pins',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 const specs=[{"region":"Unova","area":"Route 2","routeId":"unova:route-2","section":"319","group":"Route 2","label":"Outdoor map","room":"mmo-unova-319","message":"Bianca challenges you near the north end of Route 2 before Striaton City. The reviewed original outdoor map is shown; exact battle tile and walking path are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Unova_Route_2","communitySource":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=1940726","trainers":[{"id":"npc:unova:route-2:bianca","name":"Rival Bianca","source":null,"floor":null,"rematchListed":false,"location":null}],"view":{"zone":319,"matrix":"0","w":2,"h":2,"cells":[{"x":0,"y":0,"size":1},{"x":0,"y":1,"size":1},{"x":1,"y":0,"size":1}],"anchors":[]}},{"region":"Unova","area":"Route 3","routeId":"unova:route-3","section":"321","group":"Route 3","label":"Outdoor map","room":"mmo-unova-321","message":"Cheren battles you west of the preschool twins before the Wellspring Cave rescue. This is the earlier battle, not the later cave entrance conversation. Exact battle tile and walking path are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Unova_Route_3","communitySource":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=1940726","trainers":[{"id":"npc:unova:rival-cheren","name":"Rival Cheren","source":null,"floor":"","rematchListed":null,"location":null}],"view":{"zone":321,"matrix":"0","w":3,"h":2,"cells":[{"x":0,"y":0,"size":1},{"x":0,"y":1,"size":1},{"x":1,"y":0,"size":1},{"x":1,"y":1,"size":1},{"x":2,"y":0,"size":1}],"anchors":[]}},{"region":"Unova","area":"Route 5","routeId":"unova:route-5","section":"329","group":"Route 5","label":"Outdoor map","room":"mmo-unova-329","message":"The Route 5 story guide places the children after the Cheren battle. This is the shared original outdoor area, not a separate tile or battle order for each trainer.","source":"https://pokemmo.shoutwiki.com/wiki/Unova_Route_5","communitySource":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/","trainers":[{"id":"npc:unova:route-5:preschooler-sarah","name":"Preschooler Sarah","source":null,"floor":null,"rematchListed":false,"location":null},{"id":"npc:unova:route-5:preschooler-billy","name":"Preschooler Billy","source":null,"floor":null,"rematchListed":false,"location":null}],"view":{"zone":329,"matrix":"0","w":2,"h":1,"cells":[{"x":0,"y":0,"size":1},{"x":1,"y":0,"size":1}],"anchors":[]}},{"region":"Unova","area":"Driftveil City","routeId":"unova:driftveil-city","section":"96","group":"Driftveil City","label":"Outdoor map","room":"mmo-unova-96","message":"Bianca is encountered in Driftveil during the story; the reviewed regular-season original town layout is shown. Exact battle tile and walking route are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Driftveil_City","communitySource":"https://www.youtube.com/watch?v=FQnWFZ_UYdY&t=5550s","trainers":[{"id":"npc:unova:driftveil-city:rival-bianca","name":"Rival Bianca","source":null,"floor":null,"rematchListed":false,"location":null}],"view":{"zone":96,"matrix":"0","w":3,"h":2,"cells":[{"x":0,"y":0,"size":1},{"x":0,"y":1,"size":1},{"x":1,"y":0,"size":1},{"x":1,"y":1,"size":1},{"x":2,"y":1,"size":1}],"anchors":[]}},{"region":"Unova","area":"Route 8","routeId":"unova:route-8","section":"345","group":"Route 8","label":"Outdoor map","room":"mmo-unova-345","message":"After the Dark Stone story, Bianca is listed on the approach to Tubeline Bridge. The regular-season original Route 8 layout is shown; exact battle tile and walking route are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Unova_Route_8","communitySource":"https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-unova.html","trainers":[{"id":"npc:unova:route-8:rival-bianca","name":"Rival Bianca","source":"https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-unova.html","floor":null,"rematchListed":false,"location":"After receiving the Dark Stone in Nacrene City, return to Icirrus and take Route 8 east to Bianca near Tubeline Bridge. After the battle, continue east across the bridge toward Route 9."}],"view":{"zone":345,"matrix":"0","w":2,"h":1,"cells":[{"x":0,"y":0,"size":1},{"x":1,"y":0,"size":1}],"anchors":[]}},{"region":"Unova","area":"Icirrus City","routeId":"unova:icirrus-city","section":"114","group":"Icirrus City","label":"Section 114","room":"mmo-unova-114","message":"Brycen’s gym is shown. This is a gym room reference for the battle card, not a separate marker or assertion about the current rematch roster or readiness.","source":"https://pokemmo.shoutwiki.com/wiki/Icirrus_City","communitySource":"https://pikammo.fr/Pokemmo/en/locations/icirrus-city","trainers":[{"id":"npc:unova:icirrus-city:gym-leader-brycen","name":"Gym Leader Brycen","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Brycen&oldid=66543","floor":null,"rematchListed":true,"location":"Gym"}],"view":{"zone":114,"matrix":null,"w":2,"h":2,"cells":[{"x":0,"y":0,"size":1},{"x":0,"y":1,"size":1},{"x":1,"y":1,"size":1}],"anchors":[{"key":"114:actor:11","type":"actor","script":1,"label":"Brycen","conditional":true,"referenceCandidate":true,"referenceKind":"interaction","referenceTrainer":true,"referenceSource":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/"}]}},{"region":"Unova","area":"Chargestone Cave","routeId":"unova:chargestone-cave","section":"196","group":"Chargestone Cave","label":"Section 196","room":"mmo-unova-196","message":"These source-listed story encounters occur on B1F. The reviewed available basement artwork is shown; some terrain may be missing. No individual Grunt tile, battle order, extra encounter or walking route is asserted.","source":"https://pokemmo.shoutwiki.com/wiki/Chargestone_Cave","communitySource":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/","trainers":[{"id":"npc:unova:chargestone-cave:grunt-b1f-1","name":"Team Plasma Grunt","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","floor":"B1F","rematchListed":false,"location":"B1F, on the Team Plasma story route after crossing the bridge and taking the stairs down. Continue through the basement and back upstairs toward N before exiting to Mistralton City. Individual Grunt positions and battle order are unverified."},{"id":"npc:unova:chargestone-cave:grunt-b1f-2","name":"Team Plasma Grunt","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","floor":"B1F","rematchListed":false,"location":"B1F, on the Team Plasma story route after crossing the bridge and taking the stairs down. Continue through the basement and back upstairs toward N before exiting to Mistralton City. Individual Grunt positions and battle order are unverified."},{"id":"npc:unova:chargestone-cave:grunt-b1f-3","name":"Team Plasma Grunt","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","floor":"B1F","rematchListed":false,"location":"B1F, on the Team Plasma story route after crossing the bridge and taking the stairs down. Continue through the basement and back upstairs toward N before exiting to Mistralton City. Individual Grunt positions and battle order are unverified."},{"id":"npc:unova:chargestone-cave:grunt-b1f-4","name":"Team Plasma Grunt","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","floor":"B1F","rematchListed":false,"location":"B1F, on the Team Plasma story route after crossing the bridge and taking the stairs down. Continue through the basement and back upstairs toward N before exiting to Mistralton City. Individual Grunt positions and battle order are unverified."},{"id":"npc:unova:chargestone-cave:grunt-b1f-5","name":"Team Plasma Grunt","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","floor":"B1F","rematchListed":false,"location":"B1F, on the Team Plasma story route after crossing the bridge and taking the stairs down. Continue through the basement and back upstairs toward N before exiting to Mistralton City. Individual Grunt positions and battle order are unverified."},{"id":"npc:unova:chargestone-cave:grunt-b1f-6","name":"Team Plasma Grunt","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","floor":"B1F","rematchListed":false,"location":"B1F, on the Team Plasma story route after crossing the bridge and taking the stairs down. Continue through the basement and back upstairs toward N before exiting to Mistralton City. Individual Grunt positions and battle order are unverified."},{"id":"npc:unova:chargestone-cave:grunt-b1f-7","name":"Team Plasma Grunt","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","floor":"B1F","rematchListed":false,"location":"B1F, on the Team Plasma story route after crossing the bridge and taking the stairs down. Continue through the basement and back upstairs toward N before exiting to Mistralton City. Individual Grunt positions and battle order are unverified."}],"view":{"zone":196,"matrix":null,"w":2,"h":1,"cells":[{"x":0,"y":0,"size":1},{"x":1,"y":0,"size":1}],"anchors":[{"key":"196:actor:4","type":"actor","script":3298,"label":"Team Plasma (B1F story encounter)","conditional":true,"referenceCandidate":true,"referenceKind":"interaction","referenceMapOnly":true,"referenceSource":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/"}]}}];let count=0;
 for(const s of specs){
  const ref=read(s.area,'Unova'),v={kind:'native',zone:s.view.zone,matrix:s.view.matrix,label:s.label,w:s.view.w,h:s.view.h,cells:s.view.cells,markers:s.view.anchors};
  for(const t of s.trainers){
   const key=JSON.stringify([s.routeId,'trainers',t.id]),d=Q.guideObjectiveDescriptor(ref,key);
   assert(d?.roomOnly,t.id);assert.equal(d.section,s.section);assert.equal(d.id,s.room);
   assert.equal(Q.guideObjectiveMarker(d,d.section,v.markers),null);
   assert.equal(Q.unovaGuideRoomIndex(d,[v],'v122'),0);
   assert.equal(Q.unovaGuideRoomIndex(d,[v,v],'v122'),null);
   assert.equal(Q.unovaGuideRoomIndex(d,[v],'wrong'),null);
   if(v.matrix!==null)assert.equal(Q.unovaGuideRoomIndex(d,[{...v,matrix:Number(v.matrix)}],'v122'),null);
   assert.equal(Q.guideObjectiveDescriptor({...ref,requestedArea:'wrong'},key),null);
   assert.equal(Q.unovaGuideRoomIndex(d,[{...v,cells:v.cells.slice(1)}],'v122'),null);
   assert.equal(Q.unovaGuideRoomIndex(d,[{...v,cells:v.cells.map((c,i)=>i===0?{...c,size:2}:c)}],'v122'),null);
   if(v.markers.length)assert.equal(Q.unovaGuideRoomIndex(d,[{...v,markers:[]}],'v122'),null);
   const stale=structuredClone(ref);stale.trainers.find(x=>x.id===t.id).rematchListed=t.rematchListed!==true;
   assert.equal(Q.guideObjectiveDescriptor(stale,key),null);
   const duplicate=structuredClone(ref);duplicate.trainers.push(duplicate.trainers.find(x=>x.id===t.id));
   assert.equal(Q.guideObjectiveDescriptor(duplicate,key),null);count++;
  }
 }
 assert.equal(count,14);
});


test('Seven source-reviewed Unova gifts and collectibles select reviewed original areas without exact pickup pins',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 const specs=[{"region":"Unova","area":"Route 2","routeId":"unova:route-2","section":"319","group":"Route 2","label":"Outdoor map","room":"mmo-unova-gift-319-mom-shoes","message":"Meet Mom just after leaving the Accumula gate for the Running Shoes. The original outdoor route is shown; exact interaction tile and walking route remain unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Unova_Route_2","revision":"https://pokemmo.shoutwiki.com/wiki/Unova_Route_2","communitySource":"https://support.pokemmo.com/knowledgebase/article/how-to-run-and-toggle-run","item":{"id":"mom-shoes","name":"Running Shoes","kind":"gift","floor":null,"location":"Mother outside gate","quantity":null,"source":null},"role":{"id":"interaction:unova:route-2:mother","name":"Mother","kind":"Gift / reward reference","location":"Route 2, just after leaving Accumula Town","source":"https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1631132"},"viewRoom":"mmo-unova-319","anchors":[]},{"region":"Unova","area":"Driftveil City","routeId":"unova:driftveil-city","section":"96","group":"Driftveil City","label":"Outdoor map","room":"mmo-unova-gift-96-fly","message":"Defeat Bianca during the Driftveil story for HM Fly. The regular-season original town is shown; exact battle or gift tile is unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Driftveil_City","revision":"https://pokemmo.shoutwiki.com/w/index.php?title=Driftveil_City&oldid=66145","communitySource":"https://pikammo.fr/Pokemmo/en/locations/driftveil-city","item":{"id":"fly","name":"HM - Fly","kind":"gift","floor":null,"location":"Bianca after battle","quantity":null,"source":null},"role":{"id":"interaction:unova:driftveil-city:bianca-fly","name":"Bianca (Fly)","kind":"Battle reward","location":"Driftveil City story encounter","source":"https://pokemmo.fandom.com/wiki/Driftveil_City"},"viewRoom":"mmo-unova-96","anchors":[]},{"region":"Unova","area":"Route 8","routeId":"unova:route-8","section":"345","group":"Route 8","label":"Outdoor map","room":"mmo-unova-gift-345-restore","message":"After the Route 8 rival battle, Bianca gives the listed Full Restore. The regular-season original route is shown; exact gift tile is unverified. This is not the separate hidden pickup.","source":"https://pokemmo.shoutwiki.com/wiki/Unova_Route_8","revision":"https://pokemmo.shoutwiki.com/w/index.php?title=Unova_Route_8&oldid=60932","communitySource":"https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331","item":{"id":"restore","name":"Full Restore","kind":"gift","floor":null,"location":"Bianca after battle","quantity":null,"source":null},"role":{"id":"interaction:unova:route-8:bianca-full-restore","name":"Bianca (Full Restore)","kind":"Battle reward","location":"Route 8 story encounter before Tubeline Bridge","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/"},"viewRoom":"mmo-unova-345","anchors":[]},{"region":"Unova","area":"Chargestone Cave","routeId":"unova:chargestone-cave","section":"196","group":"Chargestone Cave","label":"Section 196","room":"mmo-unova-gift-196-nugget","message":"Speak to both Nugget Brothers on B1F for the two Nuggets. Both original actor references form one grouped gift record; the reviewed available basement artwork is shown, not exact current-game pickup tiles.","source":"https://pokemmo.shoutwiki.com/wiki/Chargestone_Cave","revision":"https://pokemmo.shoutwiki.com/w/index.php?title=Chargestone_Cave&oldid=66142","communitySource":"https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331","item":{"id":"nugget","name":"Nugget","kind":"gift","floor":"B1F","location":"Nugget Brothers","quantity":2,"source":null},"role":{"id":"interaction:unova:chargestone-cave:nugget-brothers","name":"Nugget Brothers","kind":"Gift","location":"Chargestone Cave B1F","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/"},"viewRoom":"mmo-unova-196","anchors":[{"key":"196:actor:0","type":"actor","script":2,"label":"Nugget Brothers","conditional":false,"referenceMapOnly":true,"referenceCandidate":true,"referenceKind":"interaction","referenceSource":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/"},{"key":"196:actor:1","type":"actor","script":1,"label":"Nugget Brothers","conditional":false,"referenceMapOnly":true,"referenceCandidate":true,"referenceKind":"interaction","referenceSource":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/"}],"groupLinks":[{"key":"196:actor:0","script":2,"source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","name":"Nugget Brothers","kind":"interaction","id":"interaction:unova:chargestone-cave:nugget-brothers"},{"key":"196:actor:1","script":1,"source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","name":"Nugget Brothers","kind":"interaction","id":"interaction:unova:chargestone-cave:nugget-brothers"}]},{"region":"Unova","area":"Chargestone Cave","routeId":"unova:chargestone-cave","section":"196","group":"Chargestone Cave","label":"Section 196","room":"mmo-unova-gift-196-thunder","message":"Look west of the Team Plasma group on B1F for the Thunder Stone. The reviewed available basement artwork may be incomplete; no precise pickup tile or route is asserted.","source":"https://pokemmo.shoutwiki.com/wiki/Chargestone_Cave","revision":"https://pokemmo.shoutwiki.com/w/index.php?title=Chargestone_Cave&oldid=66142","communitySource":"https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331","item":{"id":"thunder","name":"Thunder Stone","kind":"item","floor":"B1F","location":"West of Plasma group","quantity":null,"source":null},"role":null,"viewRoom":"mmo-unova-196","anchors":[]},{"region":"Unova","area":"Opelucid City","routeId":"unova:opelucid-city","section":"120","group":"Opelucid City","label":"Outdoor map","room":"mmo-unova-gift-120-master","message":"After the Legend Badge, speak to Professor Juniper outside the gym for the Master Ball. The regular-season original town is shown; no exact gift tile is asserted.","source":"https://pokemmo.shoutwiki.com/wiki/Opelucid_City","revision":null,"communitySource":"https://pikammo.fr/Pokemmo/locations/opelucid-city","item":{"id":"master","name":"Master Ball","kind":"gift","floor":null,"location":"Juniper after Legend Badge","quantity":null,"source":null},"role":{"id":"interaction:unova:opelucid-city:juniper","name":"Professor Juniper","kind":"Story gift","location":"Outside Opelucid Gym after winning the Legend Badge","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=1940726"},"view":{"zone":120,"matrix":"0","w":2,"h":2,"cells":[{"x":0,"y":0,"size":1},{"x":0,"y":1,"size":1},{"x":1,"y":0,"size":1},{"x":1,"y":1,"size":1}],"anchors":[]},"anchors":[]},{"region":"Unova","area":"Nimbasa City","routeId":"unova:nimbasa-city","section":"62","group":"Nimbasa City","label":"Outdoor map","room":"mmo-unova-gift-62-recorder","message":"Approach Gear Station in Nimbasa City and receive the Vs. Recorder from the trainer exiting the subway. The reviewed original outdoor station entrance is shown. Interior terrain is incomplete; exact giver tile and passage are not verified.","source":"https://pokemmo.shoutwiki.com/wiki/Nimbasa_City","revision":"https://pokemmo.shoutwiki.com/w/index.php?title=Nimbasa_City&oldid=65074","communitySource":"https://www.pikammo.fr/Pokemmo/en/locations/nimbasa-city","item":{"id":"recorder","name":"Vs. Recorder","kind":"gift","floor":null,"location":"Trainer leaving subway","quantity":null,"source":null},"role":{"id":"interaction:unova:nimbasa-city:subway-recorder-giver","name":"Ace Trainer (Vs. Recorder)","kind":"Gift","location":"Battle Subway entrance","source":"https://www.pikammo.fr/Pokemmo/en/locations/nimbasa-city"},"view":{"zone":62,"matrix":"0","w":2,"h":2,"cells":[{"x":0,"y":0,"size":1},{"x":0,"y":1,"size":1},{"x":1,"y":0,"size":1},{"x":1,"y":1,"size":1}],"anchors":[]},"anchors":[{"key":"62:7","type":"warp","label":"Native transition to Gear Station","conditional":false,"arrivalKey":"66:8","oneWay":true,"destination":{"name":"Gear Station","zone":66}}]}],views=[{"region":"Unova","area":"Route 2","routeId":"unova:route-2","section":"319","group":"Route 2","label":"Outdoor map","room":"mmo-unova-319","message":"Bianca challenges you near the north end of Route 2 before Striaton City. The reviewed original outdoor map is shown; exact battle tile and walking path are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Unova_Route_2","communitySource":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=1940726","trainers":[{"id":"npc:unova:route-2:bianca","name":"Rival Bianca","source":null,"floor":null,"rematchListed":false,"location":null}],"view":{"zone":319,"matrix":"0","w":2,"h":2,"cells":[{"x":0,"y":0,"size":1},{"x":0,"y":1,"size":1},{"x":1,"y":0,"size":1}],"anchors":[]}},{"region":"Unova","area":"Route 3","routeId":"unova:route-3","section":"321","group":"Route 3","label":"Outdoor map","room":"mmo-unova-321","message":"Cheren battles you west of the preschool twins before the Wellspring Cave rescue. This is the earlier battle, not the later cave entrance conversation. Exact battle tile and walking path are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Unova_Route_3","communitySource":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=1940726","trainers":[{"id":"npc:unova:rival-cheren","name":"Rival Cheren","source":null,"floor":"","rematchListed":null,"location":null}],"view":{"zone":321,"matrix":"0","w":3,"h":2,"cells":[{"x":0,"y":0,"size":1},{"x":0,"y":1,"size":1},{"x":1,"y":0,"size":1},{"x":1,"y":1,"size":1},{"x":2,"y":0,"size":1}],"anchors":[]}},{"region":"Unova","area":"Route 5","routeId":"unova:route-5","section":"329","group":"Route 5","label":"Outdoor map","room":"mmo-unova-329","message":"The Route 5 story guide places the children after the Cheren battle. This is the shared original outdoor area, not a separate tile or battle order for each trainer.","source":"https://pokemmo.shoutwiki.com/wiki/Unova_Route_5","communitySource":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/","trainers":[{"id":"npc:unova:route-5:preschooler-sarah","name":"Preschooler Sarah","source":null,"floor":null,"rematchListed":false,"location":null},{"id":"npc:unova:route-5:preschooler-billy","name":"Preschooler Billy","source":null,"floor":null,"rematchListed":false,"location":null}],"view":{"zone":329,"matrix":"0","w":2,"h":1,"cells":[{"x":0,"y":0,"size":1},{"x":1,"y":0,"size":1}],"anchors":[]}},{"region":"Unova","area":"Driftveil City","routeId":"unova:driftveil-city","section":"96","group":"Driftveil City","label":"Outdoor map","room":"mmo-unova-96","message":"Bianca is encountered in Driftveil during the story; the reviewed regular-season original town layout is shown. Exact battle tile and walking route are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Driftveil_City","communitySource":"https://www.youtube.com/watch?v=FQnWFZ_UYdY&t=5550s","trainers":[{"id":"npc:unova:driftveil-city:rival-bianca","name":"Rival Bianca","source":null,"floor":null,"rematchListed":false,"location":null}],"view":{"zone":96,"matrix":"0","w":3,"h":2,"cells":[{"x":0,"y":0,"size":1},{"x":0,"y":1,"size":1},{"x":1,"y":0,"size":1},{"x":1,"y":1,"size":1},{"x":2,"y":1,"size":1}],"anchors":[]}},{"region":"Unova","area":"Route 8","routeId":"unova:route-8","section":"345","group":"Route 8","label":"Outdoor map","room":"mmo-unova-345","message":"After the Dark Stone story, Bianca is listed on the approach to Tubeline Bridge. The regular-season original Route 8 layout is shown; exact battle tile and walking route are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Unova_Route_8","communitySource":"https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-unova.html","trainers":[{"id":"npc:unova:route-8:rival-bianca","name":"Rival Bianca","source":"https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-unova.html","floor":null,"rematchListed":false,"location":"After receiving the Dark Stone in Nacrene City, return to Icirrus and take Route 8 east to Bianca near Tubeline Bridge. After the battle, continue east across the bridge toward Route 9."}],"view":{"zone":345,"matrix":"0","w":2,"h":1,"cells":[{"x":0,"y":0,"size":1},{"x":1,"y":0,"size":1}],"anchors":[]}},{"region":"Unova","area":"Icirrus City","routeId":"unova:icirrus-city","section":"114","group":"Icirrus City","label":"Section 114","room":"mmo-unova-114","message":"Brycen’s gym is shown. This is a gym room reference for the battle card, not a separate marker or assertion about the current rematch roster or readiness.","source":"https://pokemmo.shoutwiki.com/wiki/Icirrus_City","communitySource":"https://pikammo.fr/Pokemmo/en/locations/icirrus-city","trainers":[{"id":"npc:unova:icirrus-city:gym-leader-brycen","name":"Gym Leader Brycen","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Brycen&oldid=66543","floor":null,"rematchListed":true,"location":"Gym"}],"view":{"zone":114,"matrix":null,"w":2,"h":2,"cells":[{"x":0,"y":0,"size":1},{"x":0,"y":1,"size":1},{"x":1,"y":1,"size":1}],"anchors":[{"key":"114:actor:11","type":"actor","script":1,"label":"Brycen","conditional":true,"referenceCandidate":true,"referenceKind":"interaction","referenceTrainer":true,"referenceSource":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/"}]}},{"region":"Unova","area":"Chargestone Cave","routeId":"unova:chargestone-cave","section":"196","group":"Chargestone Cave","label":"Section 196","room":"mmo-unova-196","message":"These source-listed story encounters occur on B1F. The reviewed available basement artwork is shown; some terrain may be missing. No individual Grunt tile, battle order, extra encounter or walking route is asserted.","source":"https://pokemmo.shoutwiki.com/wiki/Chargestone_Cave","communitySource":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/","trainers":[{"id":"npc:unova:chargestone-cave:grunt-b1f-1","name":"Team Plasma Grunt","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","floor":"B1F","rematchListed":false,"location":"B1F, on the Team Plasma story route after crossing the bridge and taking the stairs down. Continue through the basement and back upstairs toward N before exiting to Mistralton City. Individual Grunt positions and battle order are unverified."},{"id":"npc:unova:chargestone-cave:grunt-b1f-2","name":"Team Plasma Grunt","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","floor":"B1F","rematchListed":false,"location":"B1F, on the Team Plasma story route after crossing the bridge and taking the stairs down. Continue through the basement and back upstairs toward N before exiting to Mistralton City. Individual Grunt positions and battle order are unverified."},{"id":"npc:unova:chargestone-cave:grunt-b1f-3","name":"Team Plasma Grunt","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","floor":"B1F","rematchListed":false,"location":"B1F, on the Team Plasma story route after crossing the bridge and taking the stairs down. Continue through the basement and back upstairs toward N before exiting to Mistralton City. Individual Grunt positions and battle order are unverified."},{"id":"npc:unova:chargestone-cave:grunt-b1f-4","name":"Team Plasma Grunt","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","floor":"B1F","rematchListed":false,"location":"B1F, on the Team Plasma story route after crossing the bridge and taking the stairs down. Continue through the basement and back upstairs toward N before exiting to Mistralton City. Individual Grunt positions and battle order are unverified."},{"id":"npc:unova:chargestone-cave:grunt-b1f-5","name":"Team Plasma Grunt","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","floor":"B1F","rematchListed":false,"location":"B1F, on the Team Plasma story route after crossing the bridge and taking the stairs down. Continue through the basement and back upstairs toward N before exiting to Mistralton City. Individual Grunt positions and battle order are unverified."},{"id":"npc:unova:chargestone-cave:grunt-b1f-6","name":"Team Plasma Grunt","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","floor":"B1F","rematchListed":false,"location":"B1F, on the Team Plasma story route after crossing the bridge and taking the stairs down. Continue through the basement and back upstairs toward N before exiting to Mistralton City. Individual Grunt positions and battle order are unverified."},{"id":"npc:unova:chargestone-cave:grunt-b1f-7","name":"Team Plasma Grunt","source":"https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945","floor":"B1F","rematchListed":false,"location":"B1F, on the Team Plasma story route after crossing the bridge and taking the stairs down. Continue through the basement and back upstairs toward N before exiting to Mistralton City. Individual Grunt positions and battle order are unverified."}],"view":{"zone":196,"matrix":null,"w":2,"h":1,"cells":[{"x":0,"y":0,"size":1},{"x":1,"y":0,"size":1}],"anchors":[{"key":"196:actor:4","type":"actor","script":3298,"label":"Team Plasma (B1F story encounter)","conditional":true,"referenceCandidate":true,"referenceKind":"interaction","referenceMapOnly":true,"referenceSource":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/"}]}}];let count=0;
 for(const s of specs){
  const ref=read(s.area,'Unova'),key=JSON.stringify([s.routeId,'items',s.item.id]),d=Q.guideObjectiveDescriptor(ref,key),v0=s.view||views.find(p=>p.room===s.viewRoom).view;
  const v={kind:'native',zone:v0.zone,matrix:v0.matrix,label:s.label,w:v0.w,h:v0.h,cells:v0.cells,markers:[...v0.anchors,...s.anchors]};
  assert(d?.roomOnly,s.item.id);assert.equal(d.section,s.section);assert.equal(d.id,s.room);
  assert.equal(Q.guideObjectiveMarker(d,d.section,v.markers),null);assert.equal(Q.unovaGuideRoomIndex(d,[v],'v122'),0);
  assert.equal(Q.unovaGuideRoomIndex(d,[v,v],'v122'),null);assert.equal(Q.unovaGuideRoomIndex(d,[{...v,cells:v.cells.slice(1)}],'v122'),null);
  if(v.markers.length)assert.equal(Q.unovaGuideRoomIndex(d,[{...v,markers:[]}],'v122'),null);
  const field=s.item.kind==='gift'?'gifts':'collectibles',stale=structuredClone(ref);stale[field].find(x=>x.id===s.item.id).location='wrong';assert.equal(Q.guideObjectiveDescriptor(stale,key),null);
  const dup=structuredClone(ref);dup[field].push(dup[field].find(x=>x.id===s.item.id));assert.equal(Q.guideObjectiveDescriptor(dup,key),null);
  if(s.role){assert.deepEqual(Q.guideObjectiveDescriptor(ref,JSON.stringify([s.routeId,'npcs',s.role.id])),d);const bad=structuredClone(ref);bad.npcs.find(x=>x.id===s.role.id).itemIds.push('wrong');assert.equal(Q.guideObjectiveDescriptor(bad,key),null);}
  if(s.groupLinks){const bad=structuredClone(ref);delete bad.mapInteractionLinks[s.groupLinks[0].key];assert.equal(Q.guideObjectiveDescriptor(bad,key),null);}
  count++;
 }
 assert.equal(count,7);
});


test('six reviewed historical western trainer encounters select only their original reference floors',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 let count=0;for(const s of [{"region":"Kanto","area":"Rocket Game Corner","routeId":"kanto:rocket-game-corner","section":"1_43","group":"Rocket Hideout","label":"Rocket Hideout · B2F","room":"mmo-floor-1_43","message":"The historical PokeMMO table places this encounter on B2F. The original Rocket Hideout basement is shown. The source lists two encounters on this floor but only one original trainer actor is present; no individual battle tile or walking path is inferred.","source":"https://pokemmo.shoutwiki.com/wiki/Rocket_Game_Corner","communitySource":"https://pokemmo.shoutwiki.com/w/index.php?title=Rocket_Game_Corner&oldid=61258","exactRecord":true,"trainers":[{"id":"npc:kanto:rocket-game-corner:team-rocket-grunt-8","name":"Team Rocket Grunt","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Rocket_Game_Corner&oldid=61258","floor":"B2F","rematchListed":false,"levels":[20,20,17],"location":null,"reward":640}],"code":"BPRE","ids":["npc:kanto:rocket-game-corner:team-rocket-grunt-8"]},{"region":"Johto","area":"Goldenrod Radio Tower","routeId":"johto:goldenrod-radio-tower","section":"112","group":"Radio Tower","label":"Radio Tower · 1F","room":"mmo-floor-112","message":"The PokeMMO community table lists this encounter on the Radio Tower ground floor during the takeover. The original floor is shown; the exact actor, current story state and walking path remain unconfirmed.","source":"https://pokemmo.shoutwiki.com/wiki/Goldenrod_Radio_Tower","communitySource":"https://pokemmo.shoutwiki.com/wiki/Goldenrod_Radio_Tower","exactRecord":true,"trainers":[{"id":"npc:johto:goldenrod-radio-tower:team-rocket-grunt-1-1f","name":"Team Rocket Grunt 1","source":null,"floor":"1F","rematchListed":false,"levels":[35,35],"location":null,"reward":960}],"code":"IPKE","ids":["npc:johto:goldenrod-radio-tower:team-rocket-grunt-1-1f"]},{"region":"Hoenn","area":"Magma Hideout","routeId":"hoenn:magma-hideout","section":"24_87","group":"Magma Hideout","label":"Magma Hideout · 2F room 1","room":"mmo-floor-24_87","message":"The historical PokeMMO table calls this the 1F group after the entrance; the original map directory calls the matching four-trainer chamber 2F room 1. The room is a provisional reference only, not an individual trainer position, battle order or walking path.","source":"https://pokemmo.shoutwiki.com/wiki/Magma_Hideout","communitySource":"https://pokemmo.shoutwiki.com/w/index.php?title=Magma_Hideout&oldid=65152","exactRecord":true,"trainers":[{"id":"npc:hoenn:magma-hideout:team-magma-grunt-2","name":"Team Magma Grunt","source":null,"floor":"1F","rematchListed":false,"levels":[29],"location":null,"reward":580},{"id":"npc:hoenn:magma-hideout:team-magma-grunt-3","name":"Team Magma Grunt","source":null,"floor":"1F","rematchListed":false,"levels":[29],"location":null,"reward":580},{"id":"npc:hoenn:magma-hideout:team-magma-grunt-4","name":"Team Magma Grunt","source":null,"floor":"1F","rematchListed":false,"levels":[28,28],"location":null,"reward":560},{"id":"npc:hoenn:magma-hideout:team-magma-grunt-5","name":"Team Magma Grunt","source":null,"floor":"1F","rematchListed":false,"levels":[28,28],"location":null,"reward":560}],"code":"BPEE","ids":["npc:hoenn:magma-hideout:team-magma-grunt-2","npc:hoenn:magma-hideout:team-magma-grunt-3","npc:hoenn:magma-hideout:team-magma-grunt-4","npc:hoenn:magma-hideout:team-magma-grunt-5"]}]){
  const ref=read(s.area,s.region),d=Q.guideObjectiveDescriptor(ref,JSON.stringify([s.routeId,'rooms',s.room]));assert(d?.roomOnly,s.room);
  const dir={names:{[s.section]:s.label},groups:{[s.group]:[s.section]}};assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);
  assert.equal(V.guideRoomSection({...dir,names:{...dir.names,wrong:s.label}},d,Q.guideRoomMatch),null);
  assert.equal(V.guideRoomSection({...dir,groups:{wrong:[s.section]}},d,Q.guideRoomMatch),null);
  for(const t of s.trainers){const key=JSON.stringify([s.routeId,'trainers',t.id]);assert.deepEqual(Q.guideObjectiveDescriptor(ref,key),d);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);count++;
   for(const patch of [{name:'wrong'},{floor:'wrong'},{source:'wrong'},{rematchListed:true},{listedReward:9999},{team:[{level:99}]},{reportedUnavailable:true},{identityUnknown:true},{location:'wrong'}]){
    const bad=structuredClone(ref);Object.assign(bad.trainers.find(r=>r.id===t.id),patch);assert.equal(Q.guideObjectiveDescriptor(bad,key),null);
   }
   const dupe=structuredClone(ref);dupe.trainers.push(dupe.trainers.find(r=>r.id===t.id));assert.equal(Q.guideObjectiveDescriptor(dupe,key),null);
  }
 }
 assert.equal(count,6);
});


test('six remaining source-reviewed western collectibles open area references, never guessed pins',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 for(const s of [{"region":"Kanto","code":"BPRE","area":"Berry Forest","routeId":"kanto:berry-forest","section":"1_109","group":"Berry Forest","label":"Berry Forest · section 1_109","room":"mmo-item-1_109-full-heal","message":"Look along the northern edge of the north pond. The PokeMMO source describes a hidden item, while the original record is an object, so no individual pickup pin is shown.","source":"https://pokemmo.shoutwiki.com/wiki/Berry_Forest","communitySource":"https://pikammo.fr/Pokemmo/en/locations/berry-forest","exactRecord":true,"id":"full-heal","name":"Full Heal","kind":"hidden","location":"North bank of northern pond","quantity":null,"note":null,"floor":null,"requires":null,"itemSource":null,"requirementsUnknown":null},{"region":"Kanto","code":"BPRE","area":"Berry Forest","routeId":"kanto:berry-forest","section":"1_109","group":"Berry Forest","label":"Berry Forest · section 1_109","room":"mmo-item-1_109-ether","message":"Look east of the northwestern corner for a hidden Max Ether. The original visible object is not used as a hidden-item pin.","source":"https://pokemmo.shoutwiki.com/wiki/Berry_Forest","communitySource":"https://pikammo.fr/Pokemmo/en/items/max-ether","exactRecord":true,"id":"ether","name":"Max Ether","kind":"hidden","location":"East of NW corner","quantity":null,"note":"Current community source lists Max Ether; earlier source used Ether. Keep a single pickup; hidden placement unverified, original visible marker not used.","floor":null,"requires":null,"itemSource":"https://pikammo.fr/Pokemmo/en/locations/berry-forest","requirementsUnknown":null},{"region":"Kanto","code":"BPRE","area":"Treasure Beach","routeId":"kanto:treasure-beach","section":"3_46","group":"Treasure Beach","label":"Treasure Beach","room":"mmo-item-3_46-stardust-se","message":"A PokeMMO item list reports a separate southeast Stardust. The original beach is shown; exact pickup position and repeatability remain unconfirmed.","source":"https://pokemmo.fandom.com/wiki/Treasure_Beach","communitySource":"https://pikammo.fr/Pokemmo/en/items/stardust","exactRecord":true,"id":"stardust-se","name":"Stardust","kind":"hidden","location":"Southeast corner","quantity":1,"note":"Source-listed reference; current exact placement and repeatability not confirmed.","floor":null,"requires":null,"itemSource":"https://www.pikammo.fr/Pokemmo/en/locations/treasure-beach","requirementsUnknown":true},{"region":"Johto","code":"IPKE","area":"Route 35","routeId":"johto:route-35","section":"39","group":"Route 35","label":"Route 35","room":"mmo-item-39-payback","message":"Look in the southern part of the grass patch on Route 35. The original outdoor area is shown; the current pickup tile and walk are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Johto_Route_35","communitySource":"https://pikammo.fr/Pokemmo/en/locations/johto-route-35","exactRecord":true,"id":"payback","name":"TM - Payback","kind":"item","location":"South grass","quantity":null,"note":null,"floor":null,"requires":null,"itemSource":null,"requirementsUnknown":null},{"region":"Johto","code":"IPKE","area":"Route 42","routeId":"johto:route-42","section":"44","group":"Route 42","label":"Route 42","room":"mmo-item-44-max-west","message":"Look in the recess by the western entrance of Mt. Mortar. This is separate from the hidden Max Potion near the eastern pond. Exact tile and walking route are unverified.","source":"https://pokemmo.shoutwiki.com/wiki/Johto_Route_42","communitySource":"https://www.pikammo.fr/Pokemmo/en/locations/johto-route-42","exactRecord":true,"id":"max-west","name":"Max Potion","kind":"item","location":"Recess by west cave mouth","quantity":null,"note":"Pickup kind unspecified in source.","floor":null,"requires":null,"itemSource":null,"requirementsUnknown":true},{"region":"Johto","code":"IPKE","area":"Lake of Rage","routeId":"johto:lake-of-rage","section":"88","group":"Lake of Rage","label":"Lake of Rage","room":"mmo-item-88-razor-claw","message":"Surf north of the red Gyarados location. The original Lake of Rage exterior is shown; exact item tile, story state and walking or surfing route are not verified.","source":"https://pokemmo.shoutwiki.com/wiki/Lake_of_Rage","communitySource":"https://www.pikammo.fr/Pokemmo/en/items/razor-claw","exactRecord":true,"id":"razor-claw","name":"Razor Claw","kind":"item","location":"North of red Gyarados","quantity":null,"note":null,"floor":null,"requires":["Surf"],"itemSource":null,"requirementsUnknown":null}]){
  const ref=read(s.area,s.region),key=JSON.stringify([s.routeId,'items',s.id]),d=Q.guideObjectiveDescriptor(ref,key);assert(d?.roomOnly,s.id);assert.equal(d.section,s.section);
  const dir={names:{[s.section]:s.label},groups:{[s.group]:[s.section]}};assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);
  for(const patch of [{name:'wrong'},{kind:'wrong'},{floor:'wrong'},{source:'wrong'},{location:'wrong'},{requires:['Wrong']},{reportedUnavailable:true},{availabilityDisputed:true},{repeat:'daily'}]){
   const bad=structuredClone(ref);Object.assign(bad.collectibles.find(r=>r.id===s.id),patch);assert.equal(Q.guideObjectiveDescriptor(bad,key),null);
  }
  const dupe=structuredClone(ref);dupe.collectibles.push(dupe.collectibles.find(r=>r.id===s.id));assert.equal(Q.guideObjectiveDescriptor(dupe,key),null);
 }
});


test('final ascent and HQ summary steps select only reviewed references',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),C=require('../v5-challenge.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 const s={"region":"Unova","area":"Victory Road","routeId":"unova:victory-road","section":"228","group":"Victory Road","label":"Section 228","room":"unova-vr-ascent-reference","message":"This is the last reviewed interior reached by the final staircase. Continue toward the upper exit to the Pokémon League; the exterior transition and walking path are not verified. Confirm the ascent only after reaching the upper exit.","source":"https://pokemmo.shoutwiki.com/wiki/Victory_Road_(Unova)","view":{"zone":228,"matrix":null,"w":1,"h":1,"cells":[{"x":0,"y":0,"size":1}],"anchors":[]},"anchors":[{"key":"228:2","type":"warp","arrivalKey":"227:1","destination":{"name":"Victory Road","zone":227}}]};
 const r=require('../routes/unova-victory-road.json'),q=C.guideActionOptions(r).find(x=>x.id==='victory-road-ascent'),loc=C.guideMapStepLocation(r,{keys:[q.key],action:{key:q.key,kind:'guide'}}),goal=Q.guideObjectiveDescriptor(read(loc.area,'Unova'),loc.goal);assert(goal?.roomOnly);assert.equal(goal.section,'228');assert.equal(Q.guideObjectiveMarker(goal,goal.section,[]),null);
 const upper={kind:'native',...s.view,label:s.label,markers:s.anchors};assert.equal(Q.unovaGuideRoomIndex(goal,[upper],'v122'),0);assert.equal(Q.unovaGuideRoomIndex(goal,[{...upper,markers:[]}],'v122'),null);
 const veil=require('../routes/sinnoh-veilstone-city.json'),hq=C.guideActionOptions(veil).find(x=>x.id==='veilstone-hq-resolution'),next=C.guideMapStepLocation(veil,{keys:[hq.key],action:{key:hq.key,kind:'guide'}});assert.equal(next.area,'Galactic HQ');const switchGoal=Q.guideObjectiveDescriptor(read(next.area,'Sinnoh'),next.goal);assert.equal(switchGoal.section,'494');assert.equal(switchGoal.key,'b3');assert.equal(switchGoal.id,'interaction:sinnoh:team-galactic-hq:release-switch');
});


test('Castelia Bianca opens only the original northern gate, not a Prime Pier scene or trainer tile',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),C=require('../v5-challenge.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')),s={"region":"Unova","area":"Castelia City","mapArea":"Castelia Gate","routeId":"unova:castelia-city","section":"51","group":"Castelia Gate","label":"Section 51","room":"castelia-bianca-gate","message":"After receiving the Insect Badge, head north through Castelia toward Route 4 and battle Bianca in the gate scene. The original Castelia Gate connects the city and Route 4; no current Bianca tile or walking path is asserted.","source":"https://pokemmo.shoutwiki.com/wiki/Castelia_City","communitySource":"https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-unova.html","trainer":{"id":"npc:unova:castelia-city:rival-bianca","name":"Rival Bianca","note":"After Insect Badge","rematchListed":false,"variantSource":"https://pokemmo.shoutwiki.com/wiki/Castelia_City"},"view":{"zone":51,"matrix":null,"w":1,"h":1,"cells":[{"x":0,"y":0,"size":1}],"anchors":[]},"anchors":[{"key":"51:0","type":"warp","conditional":false,"arrivalKey":"32:0","destination":{"name":"Castelia City","zone":32}},{"key":"51:1","type":"warp","conditional":false,"arrivalKey":"326:1","destination":{"name":"Route 4","zone":326}}]};
 const r=require('../routes/unova-castelia-city.json'),key=JSON.stringify([r.id,'trainers',s.trainer.id]),loc=C.guideMapStepLocation(r,{keys:[key],action:{key,kind:'trainers'}});assert.deepEqual(loc,{area:'Castelia Gate',goal:key,crossArea:true});
 const ref=read(loc.area,'Unova'),goal=Q.guideObjectiveDescriptor(ref,loc.goal);assert(goal?.roomOnly);assert.equal(goal.section,'51');assert.equal(Q.guideObjectiveDescriptor(read('Castelia City','Unova'),key),null);assert.equal(Q.guideObjectiveDescriptor(ref,JSON.stringify([r.id,'npcs','interaction:unova:castelia-city:bianca'])),null);
 const v={kind:'native',...s.view,label:s.label,markers:s.anchors};assert.equal(Q.unovaGuideRoomIndex(goal,[v],'v122'),0);assert.equal(Q.unovaGuideRoomIndex(goal,[{...v,markers:[s.anchors[0]]}],'v122'),null);assert.equal(Q.guideObjectiveMarker(goal,goal.section,v.markers),null);
 const stale=structuredClone(ref);stale.trainers.find(t=>t.id===s.trainer.id).note='wrong';assert.equal(Q.guideObjectiveDescriptor(stale,key),null);
});


test('Eterna Jupiter selects only the complete first-floor building reference, not a battle tile',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),C=require('../v5-challenge.js'),V=require('../v5-incremental-map-viewer.js'),read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')),s={"region":"Sinnoh","area":"Eterna City","mapArea":"T.G. Eterna Building","routeId":"sinnoh:eterna-city","section":"72","group":"T.G. Eterna Building","label":"T.G. Eterna Building · 1F","room":"eterna-jupiter-entrance-reference","message":"Enter the Team Galactic Eterna Building after Gardenia and field Cut. This is the complete original entrance floor only; the upper floors lack complete artwork. Continue upstairs to Commander Jupiter to free the Cycle Shop owner. No exact battle tile or walking route is available.","source":"https://pokemmo.shoutwiki.com/wiki/Eterna_City","communitySource":"https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-sinnoh.html","exactRecord":true,"trainers":[{"id":"npc:sinnoh:eterna-city:commander-jupiter","name":"Commander Jupiter","source":"https://www.youtube.com/watch?v=szc-4-JF2xg&t=4765s","floor":null,"levels":[],"rematchListed":false,"location":"Inside the Team Galactic Eterna Building. After defeating Gardenia, use Cut for access and defeat Jupiter to free the Cycle Shop owner. Collect the Bicycle at the Cycle Shop afterward; it is not a battle reward.","reward":null}]};const r=require('../routes/sinnoh-eterna-city.json'),key=JSON.stringify([r.id,'trainers',s.trainers[0].id]),loc=C.guideMapStepLocation(r,{keys:[key],action:{key,kind:'trainers'}});assert.deepEqual(loc,{area:s.mapArea,goal:key,crossArea:true});const ref=read(loc.area,r.region),d=Q.guideObjectiveDescriptor(ref,loc.goal);assert(d?.roomOnly);assert.equal(d.section,'72');assert.equal(Q.guideObjectiveDescriptor(read(r.name,r.region),key),null);assert.equal(V.guideRoomSection({names:{72:s.label},groups:{[s.group]:[72]}},d,Q.guideRoomMatch),'72');assert.equal(Q.guideObjectiveMarker(d,d.section,[]),null);
});

test('Tohjo Falls east cave mouth requires both exact reciprocal Route 27 doors and never plots the waterfalls',async()=>{
 const V=require('../v5-incremental-map-viewer.js'),M=require('../v5-map-npc-card.js'),C=require('../v5-challenge.js'),fs=require('node:fs');
 const route=require('../routes/johto-tohjo-falls.json'),key=JSON.stringify([route.id,'guide-action','johto-tohjo-cross']);
 const target={keys:[key],action:{kind:'guide',key}},location=C.guideMapStepLocation(route,target);
 assert.deepEqual(location,{area:'Tohjo Falls',crossArea:false,goal:JSON.stringify([route.id,'exits','johto-tohjo-east-exit'])});
 for(const altered of [{region:'Kanto'},{source:{url:'https://example.test'}},{connections:[]},{connections:[...route.connections,...route.connections]}])assert.equal(C.guideMapStepLocation({...route,...altered},target),null);
 assert.equal(C.guideMapStepLocation(route,{...target,done:true}),null);
 const ref=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'))('Tohjo Falls','Johto');
 const goal=M.guideObjectiveDescriptor(ref,location.goal);
 assert.equal(goal.directionalExit,'east-route27');
 for(const altered of [{region:'Kanto'},{requestedArea:'Route 27'},{source:{url:'https://example.test'}}])assert.equal(M.guideObjectiveDescriptor({...ref,...altered},location.goal),null);
 // Synthetic geometry, not measured PokeMMO coordinates.
 const directory={unit:32,names:{'9001':'Tohjo Falls','9002':'Route 27','9003':'Tohjo Falls · Hidden room'},groups:{'Tohjo Falls':['9001','9003'],'Route 27':['9002']}};
 const w=(key,x,z,target,arrival)=>({key,type:'warp',status:'linked',x,z,target,arrival,footprint:[1,1],reciprocal:true});
 const section=markers=>({bounds:[0,0,1,1],cells:[{x:0,z:0,w:1,h:1}],complete_terrain:true,walkGridUnit:32,walkGrid:Buffer.alloc(1024,1).toString('base64'),markers});
 const original={'9001':section([w('east',24,24,'9002',[27,4]),w('west',4,24,'9002',[3,4])]),'9002':section([w('west-back',3,4,'9001',[4,24]),w('east-back',27,4,'9001',[24,24])]),'9003':section([])};
 const execute=async(change=()=>{},dir=directory,region='IPKE')=>{
  const data=structuredClone(original),calls=[];change(data);
  const client={section:async(r,id,rel)=>{assert.equal(r,region);assert.equal(rel,release);calls.push(id);return {section:data[id]}}};
  const resolved=await V.resolveGuideDirectionalExit({client,region,release,directory:dir,targets:{goal,prior:{kind:'npcs'},hasPrior:true},matcher:M.guideWarpMarker});
  return {resolved,calls,data};
 };
 const {resolved,calls,data}=await execute();assert.deepEqual(calls,['9001','9003','9002']);
 assert.equal(resolved.exitRelease,release);assert.equal(resolved.goal.section,'9001');assert.equal(resolved.goal.goal.key,'east');assert.equal(resolved.goal.reciprocal.key,'east-back');assert.equal(resolved.prior,null);assert.equal(resolved.hasPrior,true);
 const pin=M.guideObjectiveMarker(resolved.goal,'9001',data['9001'].markers);
 assert.equal(pin.key,'east');assert.equal(pin.referenceMapOnly,true);assert.equal(M.guideObjectiveMarker(resolved.goal,'9003',data['9003'].markers),null);
 assert.equal(V.guideReferenceWalk(data['9001'],32,data['9001'].markers[1],pin,{portalEndpoints:true}),null);
 for(const change of [
  d=>d['9001'].markers.pop(),
  d=>d['9001'].markers.push({...d['9001'].markers[0],key:'third',x:25}),
  d=>d['9001'].markers[0].arrival=[2,4],
  d=>d['9001'].markers[0].conditional=true,
  d=>d['9001'].markers[0].reciprocal=false,
  d=>d['9001'].markers[0].footprint=[2,1],
  d=>d['9001'].markers[0].requires=['Surf'],
  d=>d['9001'].markers[0].arrival='27,4',
  d=>d['9001'].markers[0].x=4,
  d=>d['9001'].markers[0].z=36,
  d=>d['9002'].markers[1].arrival=[23,24],
  d=>d['9002'].markers[1].oneWay=true,
  d=>d['9002'].markers.push({...d['9002'].markers[0],key:'duplicate'}),
  d=>d['9003'].complete_terrain=false,
  d=>d['9002'].complete_terrain=false,
  d=>{d['9003'].markers.push(d['9001'].markers.pop())}
 ])assert.equal((await execute(change)).resolved,null,change.toString());
 assert.equal((await execute(()=>{},directory,'CPUE')).resolved,null);
 assert.equal((await execute(()=>{},{...directory,unit:1})).resolved,null);
 assert.equal((await execute(()=>{},{...directory,groups:{...directory.groups,Other:['9001']}})).resolved,null);
 assert.equal(await V.resolveGuideDirectionalExit({client:{section(){throw Error('stale')}},region:'IPKE',release,directory,targets:{goal},matcher:M.guideWarpMarker}),null);
 const controller=new AbortController();controller.abort();assert.equal(await V.resolveGuideDirectionalExit({client:{section:async(r,id)=>({section:original[id]})},region:'IPKE',release,directory,targets:{goal},signal:controller.signal,matcher:M.guideWarpMarker}),null);
});

test('Johto final rival and five consecutive League opponents open only their source-identified native rooms',()=>{
 const fs=require('node:fs'),M=require('../v5-map-npc-card.js'),C=require('../v5-challenge.js'),V=require('../v5-incremental-map-viewer.js');
 const read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const league=require('../routes/johto-indigo-plateau.json'),cave=require('../routes/johto-victory-road.json');
 const leagueIds=['300','301','302','303','304','305','306'],caveIds=['124','178','179'];
 const fixture=(group,ids,labels)=>({unit:32,names:Object.fromEntries(ids.map((id,i)=>[id,labels?group+' · '+labels[i]:group+' · section '+id])),groups:{[group]:ids}});
 for(const [route,id,name,original] of [...league.trainers.map((t,i)=>[league,t.id,t.name,leagueIds[i+1]]),[cave,cave.trainers[0].id,'Rival Silver','179']]){
  const isLeague=route===league,key=JSON.stringify([route.id,'trainers',id]);
  const target=isLeague?{keys:[key],leagueEvent:{kind:'victory',opponent:id}}:{keys:[key],action:{kind:'trainers',key}};
  const loc=C.guideMapStepLocation(route,target),ref=read(route.name,'Johto'),d=M.guideObjectiveDescriptor(ref,loc.goal);
  assert.equal(d.section,original,name);assert.equal(d.kind,'rooms');assert.equal(d.roomOnly,true);
  assert.equal(M.guideObjectiveMarker(d,d.section,[]),null);assert.equal(M.guideRoomMatch(d).section,original);
  const groups=isLeague?['Indigo Plateau','Pokémon League']:['Victory Road'];
  const ids=isLeague?leagueIds:caveIds,labels=isLeague?['Entrance','Will’s room','Koga’s room','Bruno’s room','Karen’s room','Lance’s room','Hall of Fame']:['1F','2F','3F'];
  for(const group of groups){
   for(const dir of [fixture(group,ids,labels),fixture(group,ids),{...fixture(group,ids),names:Object.fromEntries(ids.map(id=>[id,group]))}]){
    assert.equal(V.guideRoomSection(dir,d,M.guideRoomMatch),original);
    assert.equal(V.johtoFinaleDirectory(dir,route.name)[original],d.label);
    assert.equal(V.guideRoomSection({...dir,unit:1},d,M.guideRoomMatch),null);
    assert.equal(V.guideRoomSection({...dir,names:{...dir.names,[original]:group+' · wrong'}},d,M.guideRoomMatch),null);
    assert.equal(V.guideRoomSection({...dir,groups:{...dir.groups,Elsewhere:[original]}},d,M.guideRoomMatch),null);
    assert.equal(V.guideRoomSection({...dir,groups:{[group]:[...ids,original]}},d,M.guideRoomMatch),null);
    assert.equal(V.guideRoomSection({...dir,groups:{[group]:ids.filter(x=>x!==(isLeague?'301':'124'))}},d,M.guideRoomMatch),null);
    assert.equal(V.guideRoomSection(dir,{...d,section:ids[0]},M.guideRoomMatch),null);
    if(isLeague)assert.equal(V.guideRoomSection({...dir,groups:{[group]:ids.filter(x=>x!=='300'&&x!=='306')},names:Object.fromEntries(Object.entries(dir.names).filter(([x])=>x!=='300'&&x!=='306'))},d,M.guideRoomMatch),original);
   }
  }
  for(const altered of [{region:'Kanto'},{requestedArea:'Victory Road (Johto)'},{source:{url:'https://example.test'}},{trainers:[]},{trainers:[...ref.trainers,ref.trainers.find(t=>t.id===id)]},{trainers:ref.trainers.map(t=>t.id===id?{...t,name:'Wrong trainer'}:t)},{trainers:ref.trainers.map(t=>t.id===id?{...t,stageUnresolved:true}:t)}]){
   assert.equal(M.guideObjectiveDescriptor({...ref,...altered},loc.goal),null);
  }
  assert.equal(C.guideMapStepLocation(route,{...target,done:true}),null);
  if(isLeague){assert.equal(C.guideMapStepLocation(route,{keys:[key],leagueEvent:{kind:'loss',opponent:id}}),null);assert.equal(C.guideMapStepLocation(route,{keys:[key],leagueEvent:{kind:'victory',opponent:'other'}}),null);}
 }
});

test('thirty original interior room names give exact search and deep links only in matching native groups',()=>{
 const V=require('../v5-incremental-map-viewer.js'),I=require('../v5-map-interior-references.js');
 assert.equal(I.interiorViews.length,30);
 for(const [region,name,id,group,generic,display,named] of I.interiorViews){
  const groups={[group]:[id,'other']};
  for(const label of new Set([generic,named])){
   const names={[id]:label,other:group+' · Other room'};
   assert.equal(V.resolvePlace(names,{name},release,region,groups),id,name);
   assert.equal(V.resolvePlace(names,{name:display},release,region,groups),id);
   assert.equal(V.resolvePlace({...names,[id]:'Wrong room'},{name},release,region,groups),null);
   assert.equal(V.resolvePlace({...names,duplicate:label},{name},release,region,groups),null);
   assert.equal(V.resolvePlace(names,{name},release,region,{...groups,Wrong:[id]}),null);
   assert.equal(V.resolvePlace(names,{name},release,region,{[group]:[id,id]}),null);
   assert.equal(V.resolvePlace(names,{name},release,region==='Kanto'?'Johto':'Kanto',groups),null);
   const rows=V.placeRows(region,names,groups),result=V.searchPlaces(rows,display)[0];
   assert.equal(result.id,id);
   const pinned={...result,release};assert.equal(V.resolvePlace(names,pinned,release,region,groups),id);
   assert.equal(V.resolvePlace(names,pinned,'b'.repeat(64),region,groups),null);
   assert.equal(V.resolvePlace(names,pinned,release,region,{Wrong:[id]}),null);
   assert.equal(V.resolvePlace({...names,duplicate:label},pinned,release,region,groups),null);
   assert.equal(V.placeRows(region,names,{Wrong:[id]}).find(r=>r.id===id).display,undefined);
  }
 }
 const fs=require('node:fs'),p=require('node:path');
 for(const [file,consumer] of [['index.html','v5-route-library-ui.js'],['unova-local-review.html','v5-incremental-map-viewer.js']]){
  const html=fs.readFileSync(p.join(__dirname,'..',file),'utf8');assert(html.indexOf('v5-map-interior-references.js')>=0&&html.indexOf('v5-map-interior-references.js')<html.indexOf(consumer));
 }
});

test('original Hoenn underwater labels and searches follow header identity rather than the old sequential directory names',()=>{
 const names={'0_50':'Underwater 124','0_51':'Underwater 125','0_52':'Underwater 126','0_53':'Underwater 127','0_54':'Underwater','0_55':'Underwater','0_56':'Underwater','24_101':'Underwater · Underwater'};
 const groups={'Underwater 124':['0_50'],'Underwater 125':['0_51'],'Underwater 126':['0_52'],'Underwater 127':['0_53'],'Underwater':['0_54','0_55','0_56','24_101']};
 const rows=placeRows('Hoenn',names,groups),expected={'0_50':124,'0_51':126,'0_52':127,'0_53':128,'0_54':129,'0_55':105,'0_56':125};
 for(const [id,route] of Object.entries(expected)){
  const row=rows.find(row=>row.id===id);assert.equal(row.display,'Route '+route+' · Underwater');
  assert.deepEqual(searchPlaces(rows,'Underwater '+route).map(r=>r.id),[id]);
  assert.equal(resolvePlace(names,{name:'Underwater '+route},release,'Hoenn',groups),id);
  assert.equal(resolvePlace(names,{...row,release},release,'Hoenn',groups),id);
 }
 const bad={...groups,'Underwater':['0_54','0_55','24_101']};assert.equal(resolvePlace(names,{name:'Underwater 125'},release,'Hoenn',bad),null);
 assert.equal(resolvePlace(names,{...rows.find(r=>r.id==='0_56'),release},release,'Hoenn',bad),null);
 const corrected={'0_51':'Underwater 126'},correctedGroups={'Underwater 126':['0_51']};assert.equal(resolvePlace(corrected,{name:'Underwater 126'},release,'Hoenn',correctedGroups),'0_51');
});

test('reviewed multi-section scope checks exact current directory and every label/group pair',()=>{
 const {reviewedSectionSequence}=require('../v5-incremental-map-viewer.js');
 const directory={names:{'1':'Town','2':'Town · Store 1F','3':'Other Town'},groups:{Town:[1,'2'], 'Other Town':['3']}};
 const ids=['1','2','3'],labels=['Town','Town · Store 1F','Other Town'],groups=['Town','Town','Other Town'];
 assert.equal(reviewedSectionSequence(directory,ids,labels,groups),true);
 for(const x of [null,{},[],{names:directory.names,groups:{}},{...directory,groups:{...directory.groups,'Other Town':['2','3']}}])assert.equal(reviewedSectionSequence(x,ids,labels,groups),false);
 for(const [i,l,g] of [[ids.slice(1),labels,groups],[ids,labels.slice(1),groups],[ids,labels,groups.slice(1)],[[],[],[]],[[1,'2','3'],labels,groups],[ids,['Town','Store 1F','Other Town'],groups],[ids,labels,['Town','Other Town','Other Town']]])assert.equal(reviewedSectionSequence(directory,i,l,g),false);
 directory.names['2']='Town · Changed';assert.equal(reviewedSectionSequence(directory,ids,labels,groups),false);
 directory.names['2']=labels[1];assert.equal(reviewedSectionSequence(directory,ids,labels,groups),true);
});

test('ordered original room sequences never imply a complete walking route',()=>{
 const {partialReferenceJourney}=require('../v5-incremental-map-viewer.js');
 const rooms=[{section:'390',walkSupported:true},{section:'391',walkSupported:false}];
 const result=partialReferenceJourney(release,'390','391',rooms);
 assert.deepEqual(result,{release,from:'390',to:'391',rooms,ordered:true,partial:true,sourceLeg:false,destinationLeg:false});
 assert.equal(result.rooms,rooms);
 const sameRoom=[{section:'249',sourceObjective:true,walkSupported:false}];
 assert.deepEqual(partialReferenceJourney(release,'249','249',sameRoom),{release,from:'249',to:'249',rooms:sameRoom,ordered:true,partial:true,sourceLeg:false,destinationLeg:false});
 assert.equal(rooms[0].walkSupported,true);
});
