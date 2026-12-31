const test=require('node:test'),a=require('node:assert/strict'),L=require('../v5-locations.js');
const rows=[{region_name:'Kanto',location_name:'Route 1',type:'Grass',rarity_day:'20%',reference_snapshot_date:'2026-07-31'},{region_name:'Johto',location_name:'Route 1',type:'Grass'},{region_name:'Kanto',location_name:'Other',type:'Surf'},{region_name:'Kanto',location_name:'Route 1',type:'Fake'}];
const routes=[{id:'k',region:'Kanto',name:'Route 1'},{id:'j',region:'Johto',name:'Route 1'}];
const D={displayEncounterRows:()=>rows,publicEncounterSources:r=>r.type==='Fake'?[]:['https://example.org/reference'],encounterConditionRecord:r=>({method:r.type,season:null,rarity:{morning:null,day:r.rarity_day??null,night:null},hordes:[],conditions:[]})};
test('public area rows match exact region and area and preserve date and source',()=>{
 const ref=L.publicAreaEncounterIndex(routes,new Map([[16,{id:16,name:'Pidgey',locations:[]}]]),D);
 a.equal(ref.byRoute.size,2);a.equal(ref.unmatched.size,1);
 const p=ref.byRoute.get('k').get(16);a.equal(p.id,null);a.equal(p.nationalId,16);a.equal(p.ot,false);a.equal(p.rows.length,1);a.equal(p.rows[0].rarity[1],'20%');a.match(p.rows[0].source,/2026-07-31/);
 a.deepEqual(p.rows[0].sources,['https://example.org/reference']);
 const q={pokemon:[],ot:0,seen:0,missing:0,imported:false};const merged=L.mergePublicAreaReferences(q,routes[0],ref);
 a.equal(merged.referenceSpecies,1);a.equal(merged.pokemon.length,1);a.equal(merged.ot,0);a.equal(merged.missing,0);a.deepEqual(q.pokemon,[]);
});
test('imported encounters and ambiguous route assignments never get overwritten by public references',()=>{
 const index=new Map([[16,{id:16,name:'Pidgey',locations:[rows[0]]}]]);
 a.equal(L.publicAreaEncounterIndex(routes,index,D).byRoute.size,0);
 const ref=L.publicAreaEncounterIndex([...routes,{id:'k2',region:'Kanto',name:'Route 1'}],new Map([[16,{id:16,name:'Pidgey',locations:[]}]]),D);
 a.equal(ref.ambiguous.size,1);a.equal(ref.byRoute.has('k'),false);
});
test('unresolved lure hints merge without manufacturing OT or changing original row data',()=>{
 const ref=L.publicAreaEncounterIndex(routes,new Map([[16,{id:16,name:'Pidgey',locations:[]}]]),D);
 const q={pokemon:[{id:null,name:'Pidgey',rows:[{source:'Area source — lure reference'}],ot:false}],ot:0,missing:0};
 const merged=L.mergePublicAreaReferences(q,routes[0],ref);
 a.equal(merged.pokemon.length,1);a.equal(merged.pokemon[0].rows.length,2);a.equal(merged.pokemon[0].referenceOnly,true);a.equal(merged.pokemon[0].id,null);a.equal(q.pokemon[0].rows.length,1);
});

test('public reference status remains separate from unresolved identity and local dex flags',()=>{
 const q={pokemon:[{id:null,name:'Pidgey',referenceOnly:true,rows:[{method:'Grass'}]},{id:null,name:'Unknown lure',rows:[{method:'Lure'}]},{id:19,name:'Rattata',ot:false,seen:false,rows:[{method:'Grass'}]},{id:20,name:'Raticate',ot:true,seen:true,rows:[{method:'Grass'}]}],items:[]};
 const names=opts=>L.filterAreaCollection(q,opts).pokemon.map(p=>p.name);
 a.deepEqual(names({dex:'reference'}),['Pidgey']);
 a.deepEqual(names({dex:'unknown'}),['Unknown lure']);
 a.deepEqual(names({dex:'missing'}),['Rattata']);
 a.deepEqual(names({dex:'unseen'}),['Rattata']);
 a.deepEqual(names({dex:'ot'}),['Raticate']);
 a.deepEqual(names({dex:'reference',method:'Lure'}),[]);
 a.deepEqual(names({dex:'reference',query:'pidg'}),['Pidgey']);
 a.deepEqual(names({dex:'all'}),['Pidgey','Unknown lure','Rattata','Raticate']);
});

test('documented cave aliases are region-specific and preserve original room details',()=>{
 const hoenn={id:'hoenn:altering-cave-hoenn',region:'Hoenn',name:'Altering Cave (Hoenn)'},kanto={id:'kanto:altering-cave',region:'Kanto',name:'Altering Cave'},sinnoh={id:'sinnoh:maniac-tunnel',region:'Sinnoh',name:'Maniac Tunnel'};
 const samples=[{region_name:'Hoenn',location_name:'Altering Cave',type:'Grass'},{region_name:'Kanto',location_name:'Altering Cave',type:'Grass'},{region_name:'Sinnoh',location_name:'Ruin Maniac Cave',location_name_full:'Ruin Maniac Cave · source room 512',type:'Grass'}];
 const d={...D,displayEncounterRows:()=>samples},idx=new Map([[16,{id:16,name:'Pidgey',locations:[]}]]);
 const ref=L.publicAreaEncounterIndex([hoenn,kanto,sinnoh],idx,d);
 a.equal(ref.byRoute.size,3);a.equal(ref.unmatched.size,0);
 a.equal(ref.byRoute.get(sinnoh.id).get(16).rows[0].location,samples[2].location_name_full);
 const conflicting=L.publicAreaEncounterIndex([hoenn,kanto,sinnoh,{id:'sinnoh:other',region:'Sinnoh',name:'Ruin Maniac Cave'}],idx,d);
 a.equal(conflicting.ambiguous.size,1);a.equal(conflicting.byRoute.has(sinnoh.id),false);
 const missing=L.publicAreaEncounterIndex([kanto,sinnoh],idx,d);
 a.equal(missing.unmatched.size,1);a.equal(missing.byRoute.get(kanto.id).get(16).rows.length,1);
});

test('public directory creates searchable encounter-only records without changing canonical routes',()=>{
 const canonical=[{id:'kanto:route-1',region:'Kanto',name:'Route 1'},{id:'hoenn:lost-cave',region:'Hoenn',name:'Lost Cave'}];
 const snapshot={areas:['Route 1','Lost Cave',' lost cave ','Bond Bridge'],source:'https://example.org/reference',snapshotDate:'2026-07-31'};
 const refs=L.publicReferenceAreas(canonical,'Kanto',snapshot);
 a.deepEqual(refs.map(x=>x.id),['reference:kanto:lost-cave','reference:kanto:bond-bridge']);
 a.equal(canonical.length,2);a.equal(refs[0].referenceOnly,true);a.deepEqual(refs[0].connections,[]);a.deepEqual(refs[0].items,[]);a.deepEqual(refs[0].trainers,[]);
 a.equal(refs[0].source.date,snapshot.snapshotDate);
 const idx=new Map([[16,{id:16,name:'Pidgey',locations:[]}]]);
 const d={...D,displayEncounterRows:()=>[{region_name:'Kanto',location_name:'Lost Cave',location_name_full:'Lost Cave · room 1',type:'Grass'}]};
 const result=L.publicAreaEncounterIndex([...canonical,...refs],idx,d);
 a.equal(result.byRoute.size,1);a.equal(result.byRoute.has(refs[0].id),true);a.equal(result.byRoute.has(canonical[1].id),false);
 const search=require('../v5-area-browser.js');
 a.equal(search.areaSearch(search.makeIndex([...canonical,...refs]),'lost cave','Kanto')[0].area.id,refs[0].id);
});

test('actual area browse directory reconciles all current public encounter keys without changing canonical routes',()=>{
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
 const root=path.join(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
 const routes=vm.runInNewContext(read('v5-route-data.js')+';V5Routes');
 const html=read('index.html'),start=html.indexOf('const names=`')+13,end=html.indexOf('`',start);
 const names=html.slice(start,end).trim().split(/\s+/).map(n=>n.replace(/_/g,' '));
 const dex=require('../v5-starter-dex.js'),browser=require('../v5-area-browser.js'),snapshot=require('../v5-kanto-encounter-snapshot.js');
 const all=browser.areaBrowseRoutes(routes,L,snapshot);
 const audit=L.publicAreaEncounterIndex(all,dex.build(names,[],routes),dex);
 a.equal(audit.unmatched.size,0);a.equal(audit.ambiguous.size,0);
 for(const id of ['reference:unova:guidance-chamber','reference:unova:trial-chamber','reference:sinnoh:honey-tree']){
  a.equal(routes.some(r=>r.id===id),false);a.equal(all.find(r=>r.id===id).referenceOnly,true);a.equal(audit.byRoute.has(id),true);
 }
});

test('Lost Tower historical leads preserve unknown numerical rates, levels and horde sizes',()=>{
 const dex=require('../v5-starter-dex.js');
 for(const id of [41,42,92,198,200,355,353]){
  const rows=dex.displayEncounterRows({id,name:'Species',locations:[]}).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Lost Tower');
  a.equal(rows.length,1);
  const row=rows[0],record=dex.encounterConditionRecord(row);
  a.deepEqual(record.rarity,{morning:null,day:null,night:null});
  a.deepEqual(record.hordes,[]);
  a.equal(row.min_level??null,null);
  a.equal(row.max_level??null,null);
  a.match(dex.publicEncounterSources(row)[0],/forums\.pokemmo\.com/);
  a.deepEqual(dex.displayEncounterRows({id,name:'Species',locations:[{type:'Imported'}]}),[{type:'Imported'}]);
 }
});

test('empty encounter audit exactly matches the current public directory and runtime classifications',()=>{
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
 const root=path.join(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
 const routes=vm.runInNewContext(read('v5-route-data.js')+';V5Routes');
 const html=read('index.html'),start=html.indexOf('const names=`')+13,end=html.indexOf('`',start);
 const names=html.slice(start,end).trim().split(/\s+/).map(n=>n.replace(/_/g,' '));
 const dex=require('../v5-starter-dex.js'),browser=require('../v5-area-browser.js'),snapshot=require('../v5-kanto-encounter-snapshot.js');
 const all=browser.areaBrowseRoutes(routes,L,snapshot),index=L.publicAreaEncounterIndex(all,dex.build(names,[],routes),dex);
 const empty=all.filter(r=>!index.byRoute.has(r.id)),audit=read('ENCOUNTER-EMPTY-AREA-AUDIT-20261208.md');
 const key=(region,name)=>JSON.stringify([region,name]);
 const expected=new Map();
 for(const line of audit.split('\n')){
  const match=line.match(/^\| ([^|]+) \| ([^|]+) \| (unverified|source-no-wild|story-or-special-review|source-unavailable) \|/);
  if(!match)continue;
  const k=key(match[1],match[2]);
  a.equal(expected.has(k),false,'Duplicate audit area '+k);
  expected.set(k,match[3]);
 }
 a.equal(expected.size,empty.length);
 const counts={};
 for(const r of empty){
  const k=key(r.region,r.name),status=browser.encounterGapStatus(r,{pokemon:[]});
  a.equal(expected.get(k),status,'Audit classification mismatch '+k);
  counts[status]=(counts[status]||0)+1;
  a.equal(browser.encounterGapStatus(r,{pokemon:[{rows:[{}]}]}),'listed');
 }
 for(const status of ['unverified','source-no-wild','story-or-special-review','source-unavailable']){
  const m=audit.match(new RegExp('^- '+status+': (\\d+)$','m'));
  a.ok(m,'Missing audit count '+status);
  a.equal(Number(m[1]),counts[status]||0);
 }
 a.equal(index.unmatched.size,0);
 a.equal(index.ambiguous.size,0);
});

test('exact encounter handoff distinguishes public National identity and imported internal ID, requires evidence and rejects duplicate keys',()=>{
 const publicRow={id:null,nationalId:95,name:'Onix',referenceOnly:true,rows:[{source:'Public encounter snapshot · 2026-07-31',sources:['https://example.org/encounter']}]};
 const importedRow={id:9095,name:'Onix',rows:[{source:'Imported Pokédex'}]};
 const pseudo={id:null,name:'Onix',nationalId:95,rows:[{source:'Area source — lure reference'}]};
 const q={pokemon:[publicRow,importedRow,pseudo]};
 const pub=L.dexEncounterReferenceKey({id:95,name:'Onix',locations:[]}),imp=L.dexEncounterReferenceKey({id:95,name:'Onix',locations:[{}],imported:{id:9095,name:'Onix'}});
 a.deepEqual(JSON.parse(pub),['public',95,'Onix']);a.deepEqual(JSON.parse(imp),['imported',9095,'Onix']);
 a.equal(L.resolveEncounterReference(q,pub),publicRow);a.equal(L.resolveEncounterReference(q,imp),importedRow);
 a.equal(L.resolveEncounterReference(q,'["imported",95,"Onix"]'),null);
 a.equal(L.resolveEncounterReference(q,'["public",95,"onix"]'),null);
 a.equal(L.resolveEncounterReference({pokemon:[publicRow,{...publicRow}]},pub),null);
 a.equal(L.resolveEncounterReference({pokemon:[pseudo]},pub),null);
 a.equal(L.resolveEncounterReference({pokemon:[{...publicRow,rows:[{source:'Public reviewed encounter reference',sources:[]}]}]},pub),null);
 a.equal(L.resolveEncounterReference({pokemon:[{...importedRow,rows:[{source:'Area source — lure reference'}]}]},imp),null);
 a.equal(L.resolveEncounterReference({pokemon:[{...importedRow,referenceOnly:true}]},imp),null);
 a.equal(L.dexEncounterReferenceKey({id:95,name:'Onix',locations:[{}]}),null);
 a.equal(L.areaEncounterReferenceKey({id:null,nationalId:95,name:'Onix',referenceOnly:true,rows:{}}),null);
 a.equal(L.resolveEncounterReference({pokemon:{}},pub),null);
});
test('all actual encounter-only public species pairs resolve their exact reviewed row without creating a local dex ID',()=>{
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
 const root=path.join(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
 const routes=vm.runInNewContext(read('v5-route-data.js')+';V5Routes'),html=read('index.html'),start=html.indexOf('const names=`')+13,end=html.indexOf('`',start);
 const names=html.slice(start,end).trim().split(/\s+/).map(n=>n.replace(/_/g,' '));
 const dex=require('../v5-starter-dex.js'),browser=require('../v5-area-browser.js'),snapshot=require('../v5-kanto-encounter-snapshot.js');
 const all=browser.areaBrowseRoutes(routes,L,snapshot),I=dex.build(names,[],routes),reference=L.publicAreaEncounterIndex(all,I,dex);
 const directory=all.filter(r=>r.referenceOnly);let count=0;
 for(const r of directory){
  const q=L.mergePublicAreaReferences({pokemon:[],ot:0,seen:0,items:[]},r,reference);
  for(const row of q.pokemon){
   const key=L.dexEncounterReferenceKey(I.get(row.nationalId));a.ok(key,r.id+' '+row.name);
   a.equal(L.resolveEncounterReference(q,key),row);
   a.equal(row.id,null);a.equal(row.ot,false);count++;
  }
 }
 a.equal(directory.length,3);a.equal(count,25);
});
