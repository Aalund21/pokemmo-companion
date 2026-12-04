const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const H=require('../v5-field-healers.js');
const files=fs.readdirSync(path.join(__dirname,'../routes')).filter(f=>f.endsWith('.json'));
const canonical=new Map(files.map(f=>require('../routes/'+f)).map(r=>[r.id,r]));
const list=H.list(),get=id=>list.find(x=>x.id===id);
const doctor=get('doctor-jerry');
const base={policy:'include-reviewed-field',scope:'fictional-character-a',patch:'fictional-patch',resource:'pp'};
const reviewed={scope:base.scope,patch:base.patch,healerId:doctor.id,areaId:doctor.areaId,currentAccess:true,trainerVictory:true,geometryReviewed:true,mapRevision:'r1',currentMapRevision:'r1',repeatable:true,requiresBattleNow:false,restores:{hp:true}};
test('all five regions: every reference resolves to a canonical area and supplied trainer IDs are exact',()=>{
  assert.deepEqual(new Set(list.map(r=>r.region)),new Set(['kanto','johto','hoenn','sinnoh','unova']));
  assert.equal(new Set(list.map(r=>r.id)).size,list.length);
  for(const r of list){assert.ok(canonical.has(r.areaId),r.areaId);assert.ok(r.sources.length&&r.sources.every(s=>s.url.startsWith('https://')&&s.note));assert.equal(r.precision,'area-reference');
    if(r.trainerId)assert.ok(canonical.get(r.areaId).trainers.some(t=>t.id===r.trainerId),r.trainerId);
  }
});
test('strict center-only never includes field sources; references do not invent geometry',()=>{
  for(const row of list){assert.equal(H.assess(row,{...base,policy:'center-only',check:reviewed}),'excluded');assert.equal(row.x,undefined);assert.equal(row.y,undefined)}
  assert.equal(H.assess(doctor,base),'review');
});
test('trainer victory and actual resource effects must both be verified',()=>{
  assert.equal(H.assess(doctor,{...base,check:reviewed}),'review');
  assert.equal(H.assess(doctor,{...base,resource:'hp',check:{...reviewed,trainerVictory:false}}),'locked');
  assert.equal(H.assess(doctor,{...base,resource:'hp',check:reviewed}),'eligible');
  assert.equal(H.assess(doctor,{...base,resource:'hp',check:{...reviewed,requiresBattleNow:true}}),'review');
});
test('character, patch, map revision and area mismatch block automatic routes',()=>{
  for(const delta of [{scope:'other-character'},{patch:'older'},{currentMapRevision:'r2'},{areaId:'unova:route-4'},{geometryReviewed:'true'},{repeatable:false}])
    assert.equal(H.assess(doctor,{...base,resource:'hp',check:{...reviewed,...delta}}),'review');
});
test('Card Key independent of trainer victories and temporary healers never feed farming',()=>{
  const r=get('silph-healer'),check={...reviewed,healerId:r.id,areaId:r.areaId};
  assert.equal(H.assess(r,{...base,resource:'hp',check}),'locked');
  assert.equal(H.assess(r,{...base,resource:'hp',check:{...check,cardKey:true}}),'eligible');
  for(const id of ['anne-cabin','eterna-cheryl','castle-anthea'])assert.equal(H.assess(get(id),base),'story-only');
});
test('same-name areas and caller mutations cannot rewrite source data',()=>{
  assert.equal(H.list('unova:route-7').length,1);assert.equal(H.list('kanto:route-7').length,0);
  H.list('unova:route-7')[0].sources[0].url='example';
  assert.match(H.list('unova:route-7')[0].sources[0].url,/^https:/);
});
