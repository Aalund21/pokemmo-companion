const test=require('node:test');const a=require('node:assert/strict');const D=require('../v5-starter-dex.js');
const modules=[require('../v5-johto-encounter-snapshot.js'),require('../v5-hoenn-encounter-snapshot.js'),require('../v5-sinnoh-encounter-snapshot.js')];
const expected={"Johto":{"raw":6062,"uniqueSourceWindows":6062,"grouped":3472,"duplicateSourceWindows":0,"areas":56,"species":191,"unquantifiedRows":92},"Hoenn":{"raw":5484,"uniqueSourceWindows":5484,"grouped":2916,"duplicateSourceWindows":0,"areas":68,"species":183,"unquantifiedRows":100},"Sinnoh":{"raw":7365,"uniqueSourceWindows":7365,"grouped":3977,"duplicateSourceWindows":0,"areas":64,"species":223,"unquantifiedRows":126}};
for(const S of modules){
 test(S.region+' pinned directory and source windows',()=>{
  const e=expected[S.region];a.equal(S.areas.length,e.areas);a.equal(S.rows.length,e.grouped);a.equal(new Set(S.rows.map(r=>r.location_name)).size,e.areas);
  a.equal(S.rows.reduce((n,r)=>n+r.source_seasons.length,0),e.uniqueSourceWindows);
  const keys=new Set();for(const [id,rows] of Object.entries(S.byId))for(const r of rows){a.equal(r.region_name,S.region);a.ok(r.min_level<=r.max_level);a.ok(r.referenceSources.includes(S.source));a.ok(r.source_location_name_full);for(const season of r.source_seasons){const k=JSON.stringify([id,r.location_name,r.source_location_name_full,r.location_id,r.form,r.source_method,r.min_level,r.max_level,r.is_horde_3x,r.is_horde_5x,r.rarity_flags,r.reference_rate_tokens,season]);a.ok(!keys.has(k));keys.add(k);}for(const [i,t] of r.reference_rate_tokens.entries())if(!/^\d+(?:\.\d+)?%$/.test(t))a.equal(r[['rarity_morning','rarity_day','rarity_night'][i]],null);}
  a.equal(keys.size,e.uniqueSourceWindows);
 });
 test(S.region+' fallback preserves curated rows, source links and imports',()=>{
  const areas=new Set();for(let id=1;id<=649;id++){const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name===S.region);const curated=rows.filter(r=>!r.reference_snapshot_date),added=rows.filter(r=>r.reference_snapshot_date);a.deepEqual(added,S.supplement(id,curated));for(const r of rows)areas.add(r.location_name);for(const r of added)a.ok(D.publicEncounterSources(r).includes(S.source));const imported=[{region_name:S.region,location_name:'Imported'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);}
  for(const area of S.areas)a.ok(areas.has(area),area);
  const [id,rows]=Object.entries(S.byId).find(([id,rs])=>rs.length);const r=rows[0];const reviewed={...r,reference_snapshot_date:undefined};a.ok(!S.supplement(Number(id),[reviewed]).includes(r));
 });
}

for(const S of modules){
 test(S.region+' exact form-zero aliases preserve distinct rates and explicit forms',()=>{
  let count=0;
  for(const [id,rows] of Object.entries(S.byId))for(const row of rows){
   if(row.form!==0)continue;count++;
   const reviewed={...row,form:undefined,condition_form:undefined};
   a.ok(!S.supplement(Number(id),[reviewed]).includes(row));
   const changed={...reviewed,rarity_day:row.rarity_day==='1%'?'2%':'1%'};
   a.ok(S.supplement(Number(id),[changed]).includes(row));
   const otherForm={...reviewed,form:1,condition_form:'Source form ID 1'};
   a.ok(S.supplement(Number(id),[otherForm]).includes(row));
   const seasons=row.source_seasons.filter(s=>s!=='Any');
   if(seasons.length>1){
    const first={...reviewed,season:seasons[0]};
    const left=S.supplement(Number(id),[first]).find(r=>r.location_id===row.location_id&&r.form===row.form&&r.source_method===row.source_method&&r.min_level===row.min_level&&r.max_level===row.max_level&&r.is_horde_3x===row.is_horde_3x&&r.is_horde_5x===row.is_horde_5x&&r.rarity_flags===row.rarity_flags&&r.reference_rate_tokens===row.reference_rate_tokens);
    a.deepEqual(left?.source_seasons,seasons.slice(1));
   }
  }
  a.ok(count>0);
 });
}
test('Sinnoh Route 201 Bidoof does not repeat the six reviewed windows',()=>{
 const rows=D.displayEncounterRows({id:399,locations:[]}).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Route 201');
 a.equal(rows.filter(r=>!r.reference_snapshot_date).length,6);
 a.equal(rows.filter(r=>r.reference_snapshot_date).length,0);
});

test('Sinnoh exact area aliases preserve differing rates, other zones and ambiguous rooms',()=>{
 const S=modules.find(s=>s.region==='Sinnoh');
 const aliases={'Mt. Coronet':{'Center':'Centre','North Mountainside':'North Slope','South Mountainside':'South Slope'},'Stark Mountain':{'Inner':'Inside'},'Great Marsh':Object.fromEntries(Array.from({length:6},(_,i)=>['Area '+(i+1),'Zone '+(i+1)]))};
 let count=0;
 for(const [id,rows] of Object.entries(S.byId))for(const row of rows){
  const sub=aliases[row.location_name]?.[row.condition_subarea];if(!sub)continue;count++;
  const reviewed={...row,condition_subarea:sub};
  a.ok(!S.supplement(id,[reviewed]).includes(row));
  a.ok(S.supplement(id,[{...reviewed,rarity_day:row.rarity_day==='1%'?'2%':'1%'}]).includes(row));
  a.ok(S.supplement(id,[{...reviewed,condition_subarea:sub+' other'}]).includes(row));
 }
 a.equal(count,350);
 const entry=Object.entries(S.byId).find(([id,rows])=>rows.some(r=>r.location_name==='Lake Verity'&&r.condition_room_id));
 const [id,rows]=entry,room=rows.find(r=>r.location_name==='Lake Verity'&&r.condition_room_id);
 a.ok(S.supplement(id,[{...room,condition_subarea:undefined,condition_room_id:undefined}]).includes(room));
});

test('Johto and Hoenn explicit translations preserve conflicting rates and distinct floors',()=>{
 const cases=[['Johto',{'Burned Tower':{'1F':'RDC','B1F':'Ss1'},'Mt. Silver Cave':{'Northern Room':'North Room','Southern Room':'South Room'}},102],['Hoenn',{'New Mauville':{'Interior':'Inside'}},7]];
 for(const [region,aliases,expected] of cases){
  const S=modules.find(s=>s.region===region);let count=0;
  for(const [id,rows] of Object.entries(S.byId))for(const row of rows){
   const sub=aliases[row.location_name]?.[row.condition_subarea];if(!sub)continue;count++;
   const review={...row,condition_subarea:sub};
   a.ok(!S.supplement(id,[review]).includes(row));
   a.ok(S.supplement(id,[{...review,rarity_day:row.rarity_day==='1%'?'2%':'1%'}]).includes(row));
   a.ok(S.supplement(id,[{...review,condition_subarea:sub+' other'}]).includes(row));
  }
  a.equal(count,expected);
 }
 for(const [region,area,sub,other] of [['Johto','Sprout Tower','2F','1er (source floor)'],['Johto','Union Cave','B1F','1F'],['Hoenn','Sky Pillar','1F','2F']]){
  const S=modules.find(s=>s.region===region),[id,rows]=Object.entries(S.byId).find(([id,rows])=>rows.some(r=>r.location_name===area&&r.condition_subarea===sub));
  const row=rows.find(r=>r.location_name===area&&r.condition_subarea===sub);
  a.ok(S.supplement(id,[{...row,condition_subarea:other}]).includes(row));
 }
});
