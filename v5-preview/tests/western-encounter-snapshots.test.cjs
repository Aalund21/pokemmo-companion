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
