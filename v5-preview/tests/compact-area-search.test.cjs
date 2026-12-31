const test=require('node:test'),a=require('node:assert/strict'),{makeIndex,areaSearch,trainerSearch,itemSearch,encounterSummary,areaConnections,accessLabel,npcSearch,progressRows,pendingRunRows,blockedNotes,exitReviewLabel,encounterCoverage,encounterGapStatus}=require('../v5-area-browser.js');
const i=makeIndex([
 {id:'kanto:route-12',name:'Route 12',region:'Kanto'},{id:'kanto:route-1',name:'Route 1',region:'Kanto'},
 {id:'unova:route-1',name:'Route 1',region:'Unova'},{id:'kanto:route-10',name:'Route 10',region:'Kanto'},
 {id:'kanto:pokemon-tower',name:'Pokémon Tower',region:'Kanto'},{id:'kanto:route-100',name:'Route 100',region:'Kanto'}]);
test('area search puts exact route numbers first, with natural numeric sorting',()=>{
 for(const q of ['Route 1','route1','R1','1'])a.deepEqual(areaSearch(i,q,'Kanto').map(x=>[x.area.name,x.rank]),[['Route 1',0],['Route 10',1],['Route 12',1],['Route 100',1]]);
 a.deepEqual(areaSearch(i,'Route 1','Unova').map(x=>x.area.id),['unova:route-1']);
 a.equal(areaSearch(i,'Route 1').filter(x=>x.rank===0).length,2);
});
test('normalizes accents, supports case-insensitive partial area search, and respects empty regions',()=>{
 a.equal(areaSearch(i,'POKEMON tow','Kanto')[0].area.name,'Pokémon Tower');
 a.equal(areaSearch(i,'tower','Unova').length,0);
 a.equal(areaSearch(i,'','Sinnoh').length,0);
});

test('trainer name tokens and floor filters combine without inventing locations',()=>{
 const rows=[{id:'a',name:'Gym Leader Brock',floor:'1F'},{id:'b',name:'Lass Janice',floor:'B1F'},{id:'c',name:'Lass Sally'}];
 a.deepEqual(trainerSearch(rows,'brock gym').map(t=>t.id),['a']);
 a.deepEqual(trainerSearch(rows,'LASS','B1F').map(t=>t.id),['b']);
 a.deepEqual(trainerSearch(rows,'lass').map(t=>t.id),['b','c']);
 a.deepEqual(trainerSearch(rows,'brock','B1F'),[]);
});

test('item filters retain independent completion and alternative-choice states',()=>{
 const rows=[{item:{name:'TM - Rock Tomb'},done:true},{item:{name:'Moon Stone'},done:false},{item:{name:'Helix Fossil'},excluded:true},{item:{name:'Dome Fossil'},done:true,conflict:true}];
 a.deepEqual(itemSearch(rows,'rock tm','done').map(x=>x.item.name),['TM - Rock Tomb']);
 a.deepEqual(itemSearch(rows,'','remaining').map(x=>x.item.name),['Moon Stone']);
 a.deepEqual(itemSearch(rows,'fossil','review').map(x=>x.item.name),['Helix Fossil','Dome Fossil']);
 a.equal(itemSearch(rows,'','done').length,1);
});

test('compact encounter details preserve known ranges, hordes and uncertainty',()=>{
 a.equal(encounterSummary({method:'grass',levelMin:5,levelMax:10,location:'Route 1',hordes:[3,5],season:'Summer',source:'Imported Pokédex',conditions:[{key:'weather',value:'rain'}]},['season']),'grass · Lv 5–10 · Route 1 · Hordes ×3 / ×5 · Summer · weather: rain · Imported Pokédex');
 a.equal(encounterSummary({levelMin:7,conditions:[{key:'lure',value:false}]}),'Method unknown · Min Lv 7');
 a.equal(encounterSummary({}),'Method unknown · Level unknown');
});

test('compact connections preserve directionality and distinct unknown access',()=>{
 const aToB={from:'a',to:'b',direction:'East',requires:['Surf','Cut']},cToA={from:'c',to:'a',direction:'South',requires:null},missing={from:'a',to:null,requires:[]};
 const z=areaConnections({edges:[aToB,cToA,missing]},'a');
 a.deepEqual(z.out,[aToB,missing]);a.deepEqual(z.incoming,[cToA]);
 a.equal(accessLabel(aToB),'Listed: Surf + Cut');
 a.equal(accessLabel(cToA),'Field requirements unknown');
 a.equal(accessLabel(missing),'No field move listed');
});

test('trainer progress filters preserve name and floor constraints',()=>{
 const rows=[{id:'a',name:'Lass Janice',floor:'1F',done:true},{id:'b',name:'Lass Sally',floor:'1F',done:false},{id:'c',name:'Lass Ann',floor:'2F',done:true}];
 a.deepEqual(trainerSearch(rows,'lass','1F','done').map(t=>t.id),['a']);
 a.deepEqual(trainerSearch(rows,'lass','1F','remaining').map(t=>t.id),['b']);
 a.deepEqual(trainerSearch(rows,'ann','1F','all'),[]);
});

test('NPC search finds linked gift names and service text without inventing identities',()=>{
 const rows=[{id:'a',name:'Professor',kind:'Gift',location:'Lab',role:'Talk to receive',linked:[{name:'Everstone'}]},{id:'b',name:'Clerk',kind:'Shop',location:'Mart'}];
 a.deepEqual(npcSearch(rows,'everstone lab').map(x=>x.id),['a']);
 a.deepEqual(npcSearch(rows,'shop').map(x=>x.id),['b']);
 a.deepEqual(npcSearch(rows,'unknown'),[]);
});

test('area progress keeps repeatables separate and retains unknown empty totals',()=>{
 a.deepEqual(progressRows({trainers:4,trainersDone:1,itemObjectives:3,itemObjectivesDone:2,repeatable:1,repeatableCollected:0}).map(({kind,done,total})=>[kind,done,total]),[['trainers',1,4],['items',2,3],['repeatable',0,1]]);
 a.equal(progressRows({trainers:0,trainersDone:0,itemObjectives:0,itemObjectivesDone:0,repeatable:0,repeatableCollected:0})[0].total,0);
});

test('required-only filters never silently treat unknown objectives as optional',()=>{
 const trainers=[{id:'a',name:'Lass A',classification:'required'},{id:'b',name:'Lass B',classification:'optional'},{id:'c',name:'Lass C',classification:'unknown'}];
 a.deepEqual(trainerSearch(trainers,'lass','','remaining','required').map(x=>x.id),['a']);
 a.deepEqual(trainerSearch(trainers,'','','all','optional').map(x=>x.id),['b']);
 const items=trainers.map(x=>({item:{name:x.name},classification:x.classification}));
 a.deepEqual(itemSearch(items,'','remaining','unknown').map(x=>x.item.name),['Lass C']);
});

test('run focus prioritizes required and unresolved objectives without treating deferred or optional skips as completed',()=>{
 const rows=[{key:'o',state:'selected',classification:'optional'},{key:'u',state:'classification-review'},{key:'r',state:'access-review',required:true},{key:'d',state:'done',required:true},{key:'s',state:'skipped-optional'},{key:'a',state:'alternative-excluded'},{key:'later',state:'deferred'},{key:'c',state:'choice-conflict',required:true}];
 a.deepEqual(pendingRunRows(rows).map(x=>x.key),['r','c','u','o']);
});

test('blocked notes retain exact prerequisite names and independent reasons',()=>{
 const rows=[{key:'a',reason:'Earlier action',requires:['x','y']},{key:'a',reason:'Earlier action',requires:['x','y']},{key:'a',reason:'Story fact pending',requires:[]},{key:'b',reason:'Different target',requires:['z']}];
 a.deepEqual(blockedNotes(rows,'a',k=>({x:'First fight',y:'Gift'}[k]||'Unresolved prerequisite')),['Earlier action · First fight · Gift','Story fact pending']);
 a.deepEqual(blockedNotes(rows,'c',k=>k),[]);
});

test('exit requirements never imply actual passage',()=>{
 a.match(exitReviewLabel([]),/passage unverified/);
 a.match(exitReviewLabel([{requirement:'Surf',available:true}]),/passage unverified/);
 a.equal(exitReviewLabel([{requirement:'Surf',available:false,reason:'Badge not recorded'},{requirement:'Cut',available:true}]),'Surf: Badge not recorded');
});

test('encounter coverage counts only listed records and keeps unknowns separate',()=>{
 a.deepEqual(encounterCoverage({imported:false,pokemon:[{id:null,rows:[{method:null,levelMin:null,levelMax:10}]},{id:1,rows:[{method:'Grass',levelMin:2,levelMax:4}]}]}),{species:2,records:2,imported:false,referenceSpecies:0,unknownIdentity:1,unknownMethod:1,unknownLevel:1});
 a.equal(encounterCoverage({imported:true,pokemon:[]}).species,0);
});

test('collectible search combines recorded location, kind, floor and checklist without assigning unknown floors',()=>{
 const rows=[{item:{name:'HM - Defog',floor:'1F',location:'Item ball on first floor',kind:'item'},done:false,classification:'unknown'},{item:{name:'Rare Candy',floor:'2F',location:'Item ball',kind:'item'},done:true,classification:'optional'},{item:{name:'Potion',location:'Item ball',kind:'item'},done:false}];
 a.deepEqual(itemSearch(rows,'defog first','remaining','unknown','1F').map(x=>x.item.name),['HM - Defog']);
 a.deepEqual(itemSearch(rows,'item ball','all','all','2F').map(x=>x.item.name),['Rare Candy']);
 a.equal(itemSearch(rows,'potion','all','all','1F').length,0);
 a.equal(itemSearch(rows,'potion').length,1);
 a.equal(itemSearch(rows,'defog','done','all','1F').length,0);
});

test('area reference summaries preserve explicit morning/day/night rates without inventing enum percentages',()=>{
 a.match(encounterSummary({method:'Surf',rarity:['10%',99,'2.5%'],source:'Public encounter snapshot · 2026-07-31'}),/Morning 10%.*Night 2\.5%.*Public encounter snapshot/);
 a.doesNotMatch(encounterSummary({rarity:[99,'130%','Common']}),/99%|130%|Common/);
});

test('empty encounter coverage respects scoped source notes and never overrides present encounters',()=>{
 const empty={pokemon:[]},present={pokemon:[{id:null,referenceOnly:true,rows:[{method:'Grass'}]}]};
 a.equal(encounterGapStatus({id:'sinnoh:snowpoint-city'},empty),'source-no-wild');
 a.equal(encounterGapStatus({id:'hoenn:sky-pillar'},empty),'unverified');
 a.equal(encounterGapStatus({id:'unova:n-s-castle'},empty),'story-or-special-review');
 a.equal(encounterGapStatus({id:'sinnoh:pal-park'},empty),'source-unavailable');
 a.equal(encounterGapStatus({id:'sinnoh:lost-tower'},empty),'unverified');
 a.equal(encounterGapStatus({id:'sinnoh:snowpoint-city'},present),'listed');
 a.equal(encounterCoverage(present).unknownIdentity,0);
 a.equal(encounterCoverage(present).referenceSpecies,1);
});

test('historic forum absence reports retain a separate source and cannot suppress listed encounters',()=>{
 const {encounterGapStatus,encounterGapSource}=require('../v5-area-browser.js');
 const r={id:'sinnoh:fight-area',source:{url:'https://example.org/area'}};
 a.equal(encounterGapStatus(r,{pokemon:[]}),'source-no-wild');
 a.match(encounterGapSource(r),/forums\.pokemmo\.com/);
 a.equal(encounterGapStatus(r,{pokemon:[{rows:[{method:'Surf'}]}]}),'listed');
});

test('additional historical town absence reports are regional and yield to positive evidence',()=>{
 const {encounterGapStatus,encounterGapSource}=require('../v5-area-browser.js');
 for(const id of ['kanto:pewter-city','sinnoh:jubilife-city','unova:accumula-town','unova:nacrene-city','unova:nimbasa-city','unova:mistralton-city','unova:lacunosa-town']){
  const r={id,source:{url:'https://example.org/area'}};
  a.equal(encounterGapStatus(r,{pokemon:[]}),'source-no-wild');
  a.match(encounterGapSource(r),/forums\.pokemmo\.com/);
  a.equal(encounterGapStatus(r,{pokemon:[{rows:[{method:'Surf'}]}]}),'listed');
 }
 a.equal(encounterGapStatus({id:'hoenn:pewter-city'},{pokemon:[]}),'unverified');
});

test('scoped special acquisitions remain distinct from ordinary wild encounter absence',()=>{
 const {encounterGapStatus,encounterGapSource,encounterGapMessage}=require('../v5-area-browser.js');
 for(const [id,word] of [['hoenn:fortree-city','Kecleon'],['sinnoh:floaroma-meadow','Honey Tree'],['kanto:silph-co','Lapras']]){
  const r={id};
  a.equal(encounterGapStatus(r,{pokemon:[]}),'story-or-special-review');
  a.equal(encounterGapMessage(r,{pokemon:[]}).includes(word),true);
  a.match(encounterGapSource(r),/forums\.pokemmo\.com/);
  a.equal(encounterGapStatus(r,{pokemon:[{rows:[{}]}]}),'listed');
 }
 for(const id of ['kanto:lavender-town','sinnoh:oreburgh-city','unova:nuvema-town','unova:castelia-city','johto:goldenrod-city']){
  const r={id,source:{url:'https://pokemmo.shoutwiki.com/wiki/Goldenrod_City'}};
  a.equal(encounterGapStatus(r,{pokemon:[]}),'source-no-wild');
  a.equal(encounterGapStatus(r,{pokemon:[{rows:[{}]}]}),'listed');
  a.match(encounterGapSource(r),id==='johto:goldenrod-city'?/shoutwiki/:/forums\.pokemmo\.com/);
 }
});

test('scoped new sources preserve unknown path encounters and gifts',()=>{
 const {encounterGapStatus,encounterGapMessage,encounterGapSource}=require('../v5-area-browser.js');
 for(const [id,status,word,source] of [
  ['sinnoh:sandgem-town','source-no-wild','no wild','shoutwiki'],
  ['hoenn:littleroot-town','story-or-special-review','starter','shoutwiki'],
  ['hoenn:weather-institute','story-or-special-review','Castform','reddit'],
  ['sinnoh:spring-path','unverified','Sendoff Spring','mmobreeder'],
  ['unova:anville-town','unverified','not proof','pikammo']
 ]){
  const r={id,source:{url:'https://example.org'}};
  a.equal(encounterGapStatus(r,{pokemon:[]}),status);
  a.equal(encounterGapMessage(r,{pokemon:[]}).includes(word),true);
  a.equal(encounterGapSource(r).includes(source),true);
  a.equal(encounterGapStatus(r,{pokemon:[{rows:[{}]}]}),'listed');
 }
});

test('facility reports render scoped notices without suppressing positive encounter rows',()=>{
 const {encounterGapStatus,encounterGapNotice}=require('../v5-area-browser.js');
 const esc=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;'),link=(url,label)=>url+' '+label;
 for(const [id,status,word] of [
 ['hoenn:trainer-hill','source-unavailable','blocked'],
 ['sinnoh:battle-frontier','source-unavailable','introductory'],
 ['unova:poke-transfer-lab','source-unavailable','transfer feature'],
 ['unova:black-city','unverified','Older reports']]){
  const r={id},q={pokemon:[]};
  a.equal(encounterGapStatus(r,q),status);
  const html=encounterGapNotice(r,q,esc,link);
  a.equal(html.includes(word),true);
  a.equal(html.includes('Encounter review source'),true);
  a.equal(encounterGapNotice(r,{pokemon:[{rows:[{}]}]},esc,link),'');
 }
 a.equal(encounterGapNotice({id:'unverified-example'},{pokemon:[]},esc,link).includes('Encounter review source'),false);
});

test('Oldale and Johto Lighthouse use explicit historical reports without overriding positive evidence',()=>{
 const {encounterGapStatus,encounterGapSource,encounterGapNotice}=require('../v5-area-browser.js');
 for(const id of ['hoenn:oldale-town','johto:glitter-lighthouse']){
  const r={id},q={pokemon:[]};
  a.equal(encounterGapStatus(r,q),'source-no-wild');
  a.match(encounterGapSource(r),/forums\.pokemmo\.com/);
  a.equal(encounterGapNotice(r,q,String,(url,label)=>url+' '+label).includes('not independently verified'),true);
  a.equal(encounterGapStatus(r,{pokemon:[{rows:[{}]}]}),'listed');
 }
 a.equal(encounterGapStatus({id:'kanto:glitter-lighthouse'},{pokemon:[]}),'unverified');
});

test('story and seasonal special notices do not invent a wild pool or current sighting',()=>{
 const {encounterGapStatus,encounterGapSource,encounterGapNotice}=require('../v5-area-browser.js');
 for(const [id,word,source] of [
 ['unova:n-s-castle','Zekrom','support.pokemmo.com'],
 ['sinnoh:hallowed-tower','Odd Keystone','forums.pokemmo.com'],
 ['sinnoh:distortion-world','boss battle','forums.pokemmo.com'],
 ['sinnoh:spear-pillar','not an active sighting','forums.pokemmo.com']]){
  const r={id},q={pokemon:[]};
  a.equal(encounterGapStatus(r,q),'story-or-special-review');
  a.equal(encounterGapNotice(r,q,String,(url,label)=>url+' '+label).includes(word),true);
  a.equal(encounterGapSource(r).includes(source),true);
  a.equal(encounterGapNotice(r,{pokemon:[{rows:[{}]}]},String,()=>''),'');
 }
});

test('unverified areas explain source scope without manufacturing no-wild claims',()=>{
 const {encounterGapStatus,encounterGapMessage,encounterGapNotice}=require('../v5-area-browser.js');
 for(const [id,word] of [
 ['hoenn:mauville-city','New Mauville'],['hoenn:verdanturf-town','TM Charm'],
 ['johto:global-terminal','three floors'],['johto:goldenrod-radio-tower','trainer teams'],
 ['johto:goldenrod-tunnel','NPC services'],['johto:indigo-plateau','Johto Elite Four'],
 ['kanto:indigo-plateau','Kanto Elite Four'],['sinnoh:floaroma-town','Floaroma Meadow'],
 ['unova:pokemon-league',"N's Castle"],['unova:skyarrow-bridge','story access gate'],
 ['unova:tubeline-bridge','biker event']]){
  const r={id},q={pokemon:[]};
  a.equal(encounterGapStatus(r,q),'unverified');
  a.equal(encounterGapMessage(r,q).includes(word),true);
  a.equal(encounterGapNotice(r,{pokemon:[{rows:[{}]}]},String,()=>''),'');
 }
});

test('region-qualified area searches work before or after the name without overriding the selected region',()=>{
 for(const q of ['Unova Route 1','route1 unova','UNOVA · R1','Unova 1'])a.deepEqual(areaSearch(i,q).map(x=>x.area.id),['unova:route-1']);
 a.deepEqual(areaSearch(i,'Kanto Pokémon Tower').map(x=>x.area.id),['kanto:pokemon-tower']);
 a.equal(areaSearch(i,'Kanto Route 1','Unova').length,0);
 a.equal(areaSearch(i,'Kanto Route 1 Unova').length,0);
 a.equal(areaSearch(i,'Kanto').length,5);
 a.equal(areaSearch(i,'Sinnoh').length,0);
 a.deepEqual(areaSearch(i,'Unova Route 1','Unova').map(x=>x.area.id),['unova:route-1']);
});

test('compact item card status distinguishes historical marks from current collection and mutually exclusive choices',()=>{
 const {itemCardState}=require('../v5-area-browser.js'),R=require('../v5-route-tools.js');
 const old={id:'old',name:'Ether',kind:'hidden',reportedUnavailable:true},now={id:'now',name:'Ether',kind:'hidden'},left={id:'left',name:'Helix',kind:'item',choiceGroup:'fossil'},right={id:'right',name:'Dome',kind:'item',choiceGroup:'fossil'};
 const route={id:'fixture',items:[old,now,left,right]},key=JSON.stringify([route.id,'items',old.id]),check={[key]:true};
 const view=(item,checks)=>itemCardState({item,...R.completion(route,'items',item,checks)});
 a.deepEqual(view(old,{}),{historical:true,status:'Reported unavailable',canMark:false,canUndo:false});
 a.deepEqual(view(old,check),{historical:true,status:'Prior mark recorded',canMark:false,canUndo:true});
 a.deepEqual(view(now,check),{historical:false,status:'Not marked collected',canMark:true,canUndo:false});
 a.equal(view(right,{[JSON.stringify([route.id,'items',left.id])]:true}).status,'Other choice selected');
 a.equal(view(right,{[JSON.stringify([route.id,'items',left.id])]:true}).canMark,false);
 a.deepEqual(check,{[key]:true});
});

test('all source-listed NPC reward and prerequisite links resolve only exact current compact item cards',()=>{
 const fs=require('node:fs'),R=require('../v5-route-tools.js'),{resolveCompactCollectible}=require('../v5-area-browser.js');
 const routes=JSON.parse(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 const totals={npcLinks:0,exactNpcLinks:0,prerequisites:0,exactPrerequisites:0,rewardUses:0,exactRewardUses:0},unresolved=[];
 for(const r of routes){
  for(const n of R.npcInteractionCards(r))for(const i of n.linked){
   totals.npcLinks++;const hit=resolveCompactCollectible(routes,i.key);
   if(hit){totals.exactNpcLinks++;a.equal(hit.area,r);a.equal(hit.record.id,i.id);a.equal(hit.record.name,i.name);}
   else unresolved.push([r.id,i.id]);
  }
  for(const i of r.items){
   for(const x of R.npcRewardPrerequisites(routes,r.id,i.id,{})){
    totals.prerequisites++;const hit=resolveCompactCollectible(routes,x.key);
    a.ok(hit,x.key);a.equal(hit.area.id,x.areaId);a.equal(hit.record.name,x.name);totals.exactPrerequisites++;
   }
   for(const x of R.npcRewardUses(routes,r.id,i.id,{})){
    totals.rewardUses++;const hit=resolveCompactCollectible(routes,x.key);
    a.ok(hit,x.key);a.equal(hit.area.id,x.areaId);a.equal(hit.record.name,x.name);totals.exactRewardUses++;
   }
  }
 }
 a.deepEqual(totals,{npcLinks:456,exactNpcLinks:452,prerequisites:19,exactPrerequisites:19,rewardUses:19,exactRewardUses:19});
 a.deepEqual(unresolved.sort(),[['hoenn:mauville-city','doll'],['kanto:pewter-city','museum-seismic'],['unova:route-15','max-elixir'],['unova:route-6','leaf-reward']].sort());
 const r=routes.find(r=>r.id==='sinnoh:oreburgh-gate'),i=r.items.find(i=>i.id==='rock-smash'),key=JSON.stringify([r.id,'items',i.id]);
 a.equal(resolveCompactCollectible(routes,key).record,i);
 for(const bad of [JSON.stringify([r.id,'trainers',r.trainers[0].id]),JSON.stringify([r.id,'items',i.name]),' '+key,'not JSON',JSON.stringify(['johto:route-30','items',i.id])])a.equal(resolveCompactCollectible(routes,bad),null);
 for(const patch of [{identityUnknown:true},{reportedUnavailable:true},{stageUnresolved:true},{derived:true}]){
  a.equal(resolveCompactCollectible([{...r,items:[{...i,...patch}]}],key),null);
 }
 a.equal(resolveCompactCollectible([{...r,items:[i,i]}],key),null);
 a.equal(resolveCompactCollectible([r,r],key),null);
});

test('coverage item references choose compact current identity or explicit unresolved source review',()=>{
 const fs=require('node:fs'),R=require('../v5-route-tools.js'),{resolveCompactCollectible,checkpointReferenceLabel}=require('../v5-area-browser.js');
 const routes=JSON.parse(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 const counts={eligible:0,sourceReview:0};
 for(const r of R.evidenceAudit(routes).rows)for(const issue of r.issues.filter(x=>x.category==='items')){
  const target=R.checkpoint(routes,JSON.stringify([r.id,'items',issue.id]));a.ok(target);
  const exact=resolveCompactCollectible(routes,target.key);
  if(exact){counts.eligible++;a.equal(checkpointReferenceLabel(routes,target),'Open reference');a.equal(exact.record,target.entry);}
  else{counts.sourceReview++;a.equal(checkpointReferenceLabel(routes,target),'Review source details');a.ok(target.entry.identityUnknown||target.entry.reportedUnavailable);}
 }
 a.deepEqual(counts,{eligible:2021,sourceReview:32});
});
