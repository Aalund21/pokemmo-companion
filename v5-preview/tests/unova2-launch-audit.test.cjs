'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {buildAudit}=require('../prerelease/unova2/launch-audit.cjs');
const a=buildAudit();
test('acceptance inventory counts records rather than inferring a complete region',()=>{
 assert.equal(a.counts.story.steps,60);assert.equal(a.counts.story.links,72);
 assert.equal(a.counts.cards.battles,476);assert.equal(a.counts.cards.interactions,787);
 assert.equal(a.counts.encounters.wildRows,1350);assert.equal(a.counts.encounters.grottos,20);
 assert.equal(a.counts.distinctAreaReferences,103);assert.equal(a.counts.secondaryAreaUnion,32);
 assert.equal(a.counts.observationRows,1943);assert.equal(a.counts.uniqueCandidateSourceUrls,107);
 assert.match(a.scope,/not a completeness denominator/);
});
test('all 33 original mandatory battle objectives have at least one explicit same-area candidate',()=>{
 assert.equal(a.counts.mandatoryBattleObjectives,33);
 assert.equal(a.counts.mandatoryBattleObjectivesWithBattleOrStaticCandidate,33);
 assert.deepEqual(a.gaps.unlinkedBattleObjectives,[]);
 const rows=new Map(a.observationTemplate.rows.map(r=>[r.auditId,r]));
 for(const o of a.objectives)for(const id of o.candidateBattleOrStaticRecords){
  const r=rows.get(id);assert.equal(r.objective,o.id);assert.equal(r.area,o.area);
 }
 assert(a.objectives.find(o=>o.id.endsWith(':kyurem-battle')).candidateBattleOrStaticRecords.every(id=>rows.get(id).type==='static'));
});
test('gate template and source inventory cannot imply production readiness',()=>{
 assert.equal(a.activationAllowed,false);assert.equal(a.releaseState,'prerelease');
 assert.equal(a.counts.productionVerified,0);assert.equal(a.counts.walkingPathsVerified,0);
 assert(a.gates.every(g=>g.status==='not-verified'&&g.evidence.length===0));
 assert(a.objectives.every(o=>o.status==='not-verified'&&o.walkingPath==='not-verified'));
 assert(a.ptsMilestones.every(m=>m.evidence==='pts-feature-only'&&m.source.kind==='pts'));
 assert.deepEqual(a.ptsMilestones.map(m=>m.published),['2026-09-19','2026-10-27']);
});
test('every observation is uniquely keyed with exact original source and no fabricated verification',()=>{
 const rows=a.observationTemplate.rows;
 assert.equal(new Set(rows.map(r=>r.auditId)).size,rows.length);
 assert(rows.every(r=>r.area.startsWith('unova2:')&&r.source.kind==='mainline'&&r.source.url.startsWith('https://')&&r.status==='not-verified'&&r.observations.length===0&&r.needed.length));
 assert.equal(a.sourceUsage.reduce((n,r)=>n+r.records,0),rows.length);
 for(const r of rows.filter(r=>r.type==='link'))assert(r.destination.startsWith('unova2:')&&r.needed.includes('arrival tile'));
 assert(a.areas.every(r=>r.verifiedProduction===0));
});
test('secondary candidates stay separate and overlap is counted only once',()=>{
 const secondary=a.areas.filter(r=>!r.storyArea);
 assert.equal(secondary.filter(r=>r.encounterSecondary).length,24);
 assert.equal(secondary.filter(r=>r.cardSecondary).length,31);
 assert.equal(secondary.filter(r=>r.encounterSecondary&&r.cardSecondary).length,23);
 assert(a.areas.find(r=>r.id==='unova2:nuvema-town').cardSecondary);
 assert(!a.areas.find(r=>r.id==='unova2:nuvema-town').storyArea);
 assert.match(a.gaps.encounterSourceConflicts,/80%/);
});
test('audit is deterministic and does not accept inputs that promote candidates',()=>{
 assert.deepEqual(buildAudit(),a);
 assert.equal(buildAudit({productionVerified:true,activationAllowed:true}).activationAllowed,false);
});

test('special conditional encounters have own blank observations and original habitat area coverage is not release readiness',()=>{
 const rows=a.observationTemplate.rows;
 assert.equal(rows.filter(r=>r.type==='swarm').length,23);
 assert.equal(rows.filter(r=>r.type==='memory-link').length,14);
 assert.equal(a.habitatReference.areasWithPoolCandidates,57);
 assert.match(a.habitatReference.scope,/not method completeness/);
 assert(a.areas.find(r=>r.id==='unova2:route-8').counts.swarm===1);
 assert(a.areas.find(r=>r.id==='unova2:desert-resort').counts['memory-link']===5);
 assert(rows.filter(r=>['swarm','memory-link'].includes(r.type)).every(r=>r.status==='not-verified'&&r.observations.length===0));
});

test('launch evidence retains reviewed original floor hints without certifying geometry',()=>{
 const rows=a.observationTemplate.rows;
 const get=id=>rows.find(r=>r.candidateId===id);
 assert.equal(get('unova2:chargestone-cave:pool:dust').sectionHint,'1F');
 assert.equal(get('unova2:chargestone-cave:pool:basement-dust').sectionHint,'B1F and B2F');
 assert.equal(get('unova2:reversal-mountain:pool:main').sectionHint,'B1F Ranger chamber');
 assert.equal(get('unova2:chargestone-cave:pool:basement-dust').status,'not-verified');
 assert.equal(a.counts.walkingPathsVerified,0);
});

test('late cave original-record observations preserve floor labels without certifying walking paths',()=>{
 const rows=a.observationTemplate.rows;
 const selected=rows.filter(r=>r.type==='wild-pool'&&['unova2:giant-chasm','unova2:relic-castle','unova2:victory-road'].includes(r.area));
 assert.equal(selected.length,52);
 assert(selected.every(r=>r.sectionHint&&r.status==='not-verified'&&r.observations.length===0));
 assert.equal(a.counts.walkingPathsVerified,0);
});

test('postgame encounter review exports room hints and flags original table conflicts, without production verification',()=>{
 const selected=a.observationTemplate.rows.filter(r=>r.type==='wild-pool'&&['unova2:dragonspiral-tower','unova2:clay-tunnel','unova2:underground-ruins'].includes(r.area));
 assert.equal(selected.length,20);
 assert(selected.every(r=>r.sectionHint&&r.status==='not-verified'&&r.observations.length===0));
 assert.match(a.gaps.encounterSourceConflicts,/Underground Ruins Boldore/);
 assert.match(a.gaps.encounterSourceConflicts,/55\/40\/5/);
 assert.equal(a.counts.walkingPathsVerified,0);
});

test('tower and coastal cave observations retain room and source without claiming production presence',()=>{
 const selected=a.observationTemplate.rows.filter(r=>r.type==='wild-pool'&&['unova2:celestial-tower','unova2:seaside-cave','unova2:wellspring-cave','unova2:twist-mountain'].includes(r.area));
 assert.equal(selected.length,20);assert(selected.every(r=>r.sectionHint&&r.status==='not-verified'&&r.observations.length===0));
 assert.match(a.gaps.encounterSourceConflicts,/Seaside Cave and Wellspring Cave/);
 const mesprit=a.observationTemplate.rows.find(r=>r.candidateId==='unova2:celestial-tower:static:mesprit');
 assert.equal(mesprit.source.id,'celestial-tower');assert.equal(mesprit.status,'not-verified');assert.equal(a.counts.walkingPathsVerified,0);
});


test('blank production observations preserve original access predicates without promoting them',()=>{
 const rows=a.observationTemplate.rows,enc=require('../prerelease/unova2/encounter-catalog.cjs').catalog;
 for(const collection of [enc.wildPools,enc.grottos,enc.memoryLinkEncounters,enc.staticEncounters,enc.swarmEncounters])for(const candidate of collection){
  const row=rows.find(r=>r.candidateId===candidate.id);assert(row);
  assert.deepEqual(row.candidateRequirements,candidate.requirements);
  assert.equal(row.status,'not-verified');assert.deepEqual(row.observations,[]);
 }
 const selected=rows.filter(r=>r.type==='wild-pool'&&['unova2:desert-resort','unova2:pinwheel-forest','unova2:nature-preserve','unova2:village-bridge'].includes(r.area));
 assert.equal(selected.length,26);assert(selected.every(r=>r.sectionHint&&r.source.kind==='mainline'));
 assert.match(a.gaps.encounterSourceConflicts,/Nature Preserve, Pinwheel Forest and Village Bridge/);
 assert.equal(a.counts.productionVerified,0);assert.equal(a.counts.walkingPathsVerified,0);
});


test('southeastern blank observations retain reviewed access and distinct room hints',()=>{
 const rows=a.observationTemplate.rows,get=id=>rows.find(r=>r.candidateId===id);
 const selected=rows.filter(r=>r.type==='wild-pool'&&['unova2:route-2','unova2:route-3','unova2:route-18','unova2:dreamyard'].includes(r.area));
 assert.equal(selected.length,20);
 assert(selected.every(r=>r.sectionHint&&r.candidateRequirements.includes('original-hall-of-fame')&&r.status==='not-verified'));
 assert.deepEqual(get('unova2:route-18:pool:fishing').candidateRequirements,['original-hall-of-fame','original-super-rod','surf']);
 assert.equal(get('unova2:dreamyard:pool:basement-dark').sectionHint,'Basement');
 assert(get('unova2:dreamyard:static:latios').candidateRequirements.includes('cut'));
 assert.match(a.gaps.encounterSourceConflicts,/Route 18 retains Finneon/);
 assert.equal(a.counts.productionVerified,0);assert.equal(a.counts.walkingPathsVerified,0);
});

test('eastern original encounter observations preserve scoped access and sources as unverified candidates',()=>{
 const rows=a.observationTemplate.rows,get=id=>rows.find(r=>r.candidateId===id);
 const selected=rows.filter(r=>r.type==='wild-pool'&&['unova2:abundant-shrine','unova2:route-11','unova2:route-13','unova2:route-14','unova2:route-15','unova2:route-16'].includes(r.area));
 assert.equal(selected.length,34);assert(selected.every(r=>r.sectionHint&&r.status==='not-verified'&&r.source.kind==='mainline'));
 assert.deepEqual(get('unova2:abundant-shrine:pool:fishing').candidateRequirements,['original-hall-of-fame','original-super-rod','surf','waterfall']);
 assert.equal(get('unova2:route-13:pool:dark-grass').sectionHint,'Offshore island dark grass');
 assert.match(a.gaps.encounterSourceConflicts,/Route 11 ordinary fishing W2/);
 assert.equal(a.counts.productionVerified,0);assert.equal(a.counts.walkingPathsVerified,0);
});

test('opening-region launch observations carry candidate locality and access without promoting PTS or original data',()=>{
 const rows=a.observationTemplate.rows,get=id=>rows.find(r=>r.candidateId===id);
 const areas=['route-19','route-20','floccesy-ranch','virbank-complex','castelia-sewers','castelia-empty-lot','route-4','route-5','lostlorn-forest','relic-passage'].map(x=>'unova2:'+x);
 const selected=rows.filter(r=>r.type==='wild-pool'&&areas.includes(r.area));
 assert.equal(selected.length,61);assert(selected.every(r=>r.sectionHint&&r.status==='not-verified'&&r.source.kind==='mainline'));
 assert.deepEqual(get('unova2:route-20:pool:dark-grass').candidateRequirements,['original-basic-badge']);
 assert.deepEqual(get('unova2:lostlorn-forest:pool:dark-grass').candidateRequirements,['surf','waterfall']);
 assert.deepEqual(get('unova2:relic-passage:pool:middle-fishing').candidateRequirements,['original-hall-of-fame','original-super-rod','original-quake-badge']);
 assert.equal(get('unova2:relic-passage:pool:south-walking').sectionHint,'Castelia Sewers entrance chamber');
 assert.equal(a.counts.productionVerified,0);assert.equal(a.counts.walkingPathsVerified,0);
});

test('late route localities and story-gated encounters stay unverified in observation export',()=>{
 const rows=a.observationTemplate.rows,get=id=>rows.find(r=>r.candidateId===id);
 const areas=['route-6','route-7','route-9','route-12','route-21','route-22','route-23','undella-town','undella-bay','humilau-city'].map(x=>'unova2:'+x);
 const selected=rows.filter(r=>r.type==='wild-pool'&&areas.includes(r.area));
 assert.equal(selected.length,46);assert(selected.every(r=>r.sectionHint&&r.status==='not-verified'&&r.source.kind==='mainline'));
 assert.deepEqual(get('unova2:route-23:pool:grass').candidateRequirements,['original-ghetsis-defeated']);
 assert.deepEqual(get('unova2:route-23:grotto:river').candidateRequirements,['original-ghetsis-defeated']);
 assert.deepEqual(get('unova2:route-22:static:terrakion').candidateRequirements,['original-wave-badge']);
 assert.match(a.gaps.encounterSourceConflicts,/Routes 6, 7, 9, 22 and 23/);
 assert.equal(a.counts.productionVerified,0);assert.equal(a.counts.walkingPathsVerified,0);
});

test('all original wild-pool observations have locality but none has production or walking verification',()=>{
 const selected=a.observationTemplate.rows.filter(r=>r.type==='wild-pool');
 assert.equal(selected.length,339);assert(selected.every(r=>r.sectionHint&&r.source.kind==='mainline'&&r.status==='not-verified'&&r.observations.length===0));
 assert.match(a.gaps.encounterSourceConflicts,/Moor of Icirrus rippling Surf is 95% Stunfisk/);
 assert.equal(a.counts.productionVerified,0);assert.equal(a.counts.walkingPathsVerified,0);
});
