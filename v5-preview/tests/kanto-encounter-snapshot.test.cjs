const test=require('node:test');
const a=require('node:assert/strict');
const K=require('../v5-kanto-encounter-snapshot.js');
const D=require('../v5-starter-dex.js');
const all=()=>Array.from({length:649},(_,i)=>D.displayEncounterRows({id:i+1,locations:[]}).map(row=>({id:i+1,row}))).flat().filter(x=>x.row.region_name==='Kanto');
const date='2026-07-31';
test('pinned Kanto public source preserves the full 77-area manifest and exact source windows',()=>{
 a.deepEqual(K.counts,{raw:7478,uniqueSourceWindows:7478,grouped:4024,duplicateSourceWindows:0,areas:77});
 a.equal(K.snapshotDate,date);a.equal(K.sourceBlob,'9143246557aacc36bd1c8e3c0ea87015be09dfd3');
 a.equal(K.rows.length,4024);a.equal(K.rows.reduce((n,r)=>n+r.source_seasons.length,0),7478);
 a.equal(new Set(K.rows.map(r=>r.location_name)).size,77);
 a.ok(K.rows.every(r=>r.reference_snapshot_date===date&&r.referenceSources.includes(K.source)&&r.min_level<=r.max_level));
 for(const name of ['Cerulean Cave','Safari Zone','Victory Road','Diglett\'s Cave','Mt. Ember','Lost Cave','Icefall Cave','Pattern Bush','Three Isle Port','Tanoby Ruins','Scufib Chamber','Weepth Chamber'])a.ok(K.areas.includes(name),name);
 for(let i=1;i<=25;i++)a.ok(K.areas.includes('Route '+i));
 const keys=new Set();for(const [id,rs] of Object.entries(K.byId))for(const r of rs)for(const season of r.source_seasons){
 const key=JSON.stringify([id,r.location_id,r.form,r.type,r.min_level,r.max_level,r.is_horde_3x,r.is_horde_5x,r.rarity_flags,r.reference_rate_tokens,season]);
 a.ok(!keys.has(key),key);keys.add(key);
 }a.equal(keys.size,7478);
});
test('merged Kanto coverage retains reviewed rows and adds only uncovered windows',()=>{
 const rows=all(),snapshot=rows.filter(x=>x.row.reference_snapshot_date),old=rows.filter(x=>!x.row.reference_snapshot_date);
 a.equal(rows.length,4059);a.equal(snapshot.length,2481);a.equal(old.length,1578);
 a.equal(new Set(rows.map(x=>x.row.location_name)).size,77);a.equal(new Set(old.map(x=>x.row.location_name)).size,36);
 a.equal(new Set(snapshot.map(x=>x.row.location_name)).size,58);
 a.equal(snapshot.filter(x=>x.row.condition_lure).length,75);
 a.equal(snapshot.filter(x=>!x.row.condition_lure).length,2406);
 a.ok(snapshot.every(x=>D.publicEncounterSources(x.row).includes(K.source)));
 for(const [id,rs] of Object.entries(K.byId)){
 const curated=D.displayEncounterRows({id:Number(id),locations:[]}).filter(r=>!r.reference_snapshot_date);
 const add=K.supplement(Number(id),curated);
 a.deepEqual(add,D.displayEncounterRows({id:Number(id),locations:[]}).filter(r=>r.region_name==='Kanto'&&r.reference_snapshot_date));
 }
 const example=K.rows.find(r=>!r.condition_lure&&r.source_seasons.length===1&&r.source_seasons[0]!=='Any'&&r.form<0);
 const id=Number(Object.keys(K.byId).find(k=>K.byId[k].includes(example)));
 const reviewed={...example,rarity_day:'1%',reference_snapshot_date:undefined};
 const added=K.supplement(id,[reviewed]);a.ok(!added.includes(example));
 const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
});
test('Kanto snapshot preserves forms, ambiguous rooms, Safari and unquantified lure restrictions',()=>{
 const lure=K.rows.filter(r=>r.condition_lure);a.ok(lure.length>0);
 a.ok(lure.every(r=>r.rarity_morning===null&&r.rarity_day===null&&r.rarity_night===null));
 a.equal(K.rows.filter(r=>r.form>=0).length,32);
 a.equal(K.rows.filter(r=>r.condition_room_id).length,314);
 a.equal(K.rows.filter(r=>r.condition_safari).length,191);
 a.ok(K.rows.some(r=>r.location_name==='Altering Cave'&&r.condition_rotation));
 const rated=K.rows.find(r=>r.rarity_day&&r.reference_snapshot_date);
 const record=D.encounterConditionRecord(rated);
 a.ok(record.conditions.some(c=>c.key==='condition_snapshot'));
 a.equal(D.encounterWindow(record,{time:'day'}).status,'review');
});
