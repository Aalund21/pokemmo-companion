const test=require('node:test'),a=require('node:assert/strict'),{build}=require('../tools/trainer-evidence-queue.cjs');
const t=(id,team,extra={})=>({id,name:id,team,...extra});
const r=(id,trainers)=>({id,region:'Unova',name:id,source:{revision:'https://example.test/rev'},trainers});
const o=(areaId,id,extra={})=>({id:'obj-'+id,areaId,kind:'battle',classification:'mandatory',targets:[['trainers',id]],sourceIds:['source'],...extra});
const ref=objectives=>({objectives,sources:{source:{url:'https://example.test/story'}}});
test('mandatory rows first; unknown classification never called optional',()=>{const x=build([r('a',[t('a1',[{level:7}]),t('a2',[{level:8}])])],ref([o('a','a2')]));a.equal(x.rows[0].trainerId,'a2');a.equal(x.rows[1].classification,'not classified here');a.equal(x.summary.missingSpeciesSlots,2);a.equal(x.rows[0].objectives[0].evidence[0],'https://example.test/story');});
test('same trainer ID in two areas stays scoped',()=>{const x=build([r('a',[t('x',[{level:7}])]),r('b',[t('x',[{level:7}])])],ref([o('b','x')]));a.equal(x.rows[0].areaId,'b');a.equal(x.summary.mandatoryContexts,1);});
test('missing exact targets stay unresolved',()=>{const x=build([r('a',[])],ref([o('a','missing'),o('a','unmapped',{targets:[]})]));a.equal(x.summary.unmappedMandatory,2);a.equal(x.rows.length,0);});
test('selected starter variant scope and size are preserved',()=>{const x=build([r('a',[t('x',[{level:9}],{teamVariants:[{starter:'Water',team:[{species:'Pikachu',level:8}]},{starter:'Fire',species:[null]}]})])],ref([]));a.equal(x.rows.length,1);a.equal(x.rows[0].starter,'Fire');a.equal(x.rows[0].slots[0].listedLevel,9);});
test('unresolved stage remains a gap even when named',()=>{const x=build([r('a',[t('x',[{species:'Pikachu',level:8}],{stageUnresolved:true})])],ref([]));a.equal(x.rows.length,1);a.equal(x.rows[0].stageUnresolved,true);});
test('duplicate starter variants cannot be marked complete',()=>{const v={starter:'Fire',team:[{species:'Pikachu',level:8}]};const x=build([r('a',[t('x',[],{teamVariants:[v,v]})])],ref([]));a.equal(x.rows.length,2);a.ok(x.rows.every(r=>r.rosterUnresolved));});
test('duplicate area and trainer IDs are flagged without guessing',()=>{a.throws(()=>build([r('a',[]),r('a',[])],ref([])),/Duplicate area/);const x=build([r('a',[t('x',[{level:7}]),t('x',[{level:7}])])],ref([o('a','x')]));a.equal(x.issues.length,1);a.equal(x.unmapped.length,1);});

test('blank, whitespace and non-string species remain missing',()=>{const x=build([r('a',[t('x',[{species:' ',level:5},{species:42,level:6},{species:'',level:7}])])],ref([]));a.equal(x.summary.missingSpeciesSlots,3);a.equal(x.rows[0].slots.length,3);});
test('malformed variant list does not crash or fall back to generic roster',()=>{for(const teamVariants of [{starter:'Fire'},[null],[{}],[{starter:' '}],[,]]){const x=build([r('a',[t('x',[{species:'Pikachu',level:5}],{teamVariants})])],ref([]));a.equal(x.rows.length,1);a.equal(x.rows[0].rosterUnresolved,true);a.equal(x.rows[0].rosterIssue,'Malformed starter variant reference');}});
test('conflicting detailed and summary starter rosters stay unresolved',()=>{const x=build([r('a',[t('x',[{level:5}],{teamVariants:[{starter:'Fire',team:[{species:'Pikachu',level:5}],species:['Patrat']}]})])],ref([]));a.equal(x.rows[0].rosterIssue,'Conflicting detailed and summary starter rosters');});
test('malformed detailed roster never falls back to summary',()=>{for(const team of [{},[null],[,],[]]){const x=build([r('a',[t('x',[{level:5}],{teamVariants:[{starter:'Fire',team,species:['Pikachu']}]})])],ref([]));a.equal(x.rows[0].rosterIssue,'Invalid detailed starter roster');}});
test('ambiguous trainer IDs produce no actionable roster row',()=>{const x=build([r('a',[t('x',[{level:5}]),t('x',[{species:'Pikachu',level:6}])])],ref([o('a','x')]));a.equal(x.rows.length,0);a.equal(x.issues.length,1);a.equal(x.unmapped.length,1);});
test('sparse base roster stays explicitly unresolved',()=>{const x=build([r('a',[t('x',[,])])],ref([]));a.equal(x.rows[0].rosterIssue,'Invalid or empty source roster');});
test('missing or invalid levels are independent from species gaps',()=>{const x=build([r('a',[t('x',[{species:'Pikachu',level:0},{species:'Patrat',level:101}])])],ref([]));a.equal(x.summary.missingSpeciesSlots,0);a.equal(x.rows[0].slots.filter(s=>s.levelMissing).length,2);});

test('required early Unova Plasma cards preserve ambiguous Dreamyard and unique Castelia source',()=>{
 const routes=[require('../routes/unova-dreamyard.json'),require('../routes/unova-castelia-city.json')];
 const targetIds=[
  ['npc:unova:dreamyard:grunt-1','npc:unova:dreamyard:grunt-2'],
  ['npc:unova:castelia-city:team-plasma-grunt']
 ];
 const expected=[/Striaton Gym.*Cut.*both Grunts.*Fennel/,/Gym Street.*before challenging Burgh.*Ghetsis/];
 for(const [i,area] of routes.entries()){
  const entries=area.trainers.filter(t=>targetIds[i].includes(t.id));
  a.deepEqual(entries.map(t=>t.id),targetIds[i]);
  for(const t of entries){
   a.match(t.location,expected[i]);a.ok(t.source.startsWith('https://'));
   a.equal(t.rematchListed,false);
   if(i===0){a.ok(t.team.every(p=>p.species===null));a.match(t.rewardStatus,/not verified|verify in game/);}
   else{a.deepEqual(t.team.map(p=>[p.species,p.level]),[['Sandile',17],['Sandile',17]]);a.match(t.source,/oldid=67226$/);a.match(t.teamStatus,/source-listed species and levels.*not independently verified/);a.match(t.rewardStatus,/current payout and eligibility may differ/);}
  }
 }
});
