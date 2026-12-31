'use strict';
// Offline reference coverage and blank production-observation template.
// It cannot activate a region, accept observations, or certify a map.
const story=require('./story-catalog.cjs');
const cards=require('./card-catalog.cjs');
const encounters=require('./encounter-catalog.cjs');
const identities=require('../../beta-region-identity.cjs');
const assert=require('node:assert/strict');
const groups=[
 ['story','areas','area',story],['story','links','link',story],['story','steps','objective',story],
 ['card','battles','battle',cards],['card','interactions','acquisition',cards],['card','services','service',cards],
 ['encounter','extraAreas','secondary-area',encounters],['encounter','wildPools','wild-pool',encounters],
 ['encounter','swarmEncounters','swarm',encounters],['encounter','memoryLinkEncounters','memory-link',encounters],
 ['encounter','grottos','grotto',encounters],['encounter','staticEncounters','static',encounters]
];
const battleKinds=new Set(['battle','gym','tournament-attempt','league-attempt','champion']);
const label=id=>id.slice('unova2:'.length).split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' ');
const sourceFor=(catalog,id)=>{const s=catalog.sources[id];assert(s?.url,'Missing source '+id);return {id,url:s.url,kind:s.kind};};
const reviewFields={
 area:['area identity','map section identity','accessible conditions','terrain/artwork rights'],
 'secondary-area':['area identity','actual availability','access conditions'],
 link:['origin section','exit/approach tile','destination section','arrival tile','direction/access gate','observation of traversal'],
 objective:['required or optional','trigger and prerequisites','completion signal','next objective','approach tile or moving NPC appearance'],
 battle:['actor and location','actual opponent/team','battle format','reward and progression','scaling or rematch distinction'],
 acquisition:['actor/landmark','item or species','quantity/cost and conditions','repeatability','exact pickup/interaction tile'],
 service:['actor/landmark','function','offers and price','availability and conditions'],
 'wild-pool':['area/section','method','season/time and requirements','species/form/levels','rates supported by official or in-game Dex evidence'],
 swarm:['actual event availability','date/time and area','species/form and eligibility','encounter method and rate'],
 'memory-link':['actual feature availability','species and area','trigger and repeat rules','nature, IVs and shiny rule'],
 grotto:['actual location/access','regeneration behavior','species and item outcomes','rates supported by appropriate source'],
 static:['species/form and location','catchable or forced','prerequisites','repeat/return rules','actual held item or other mechanics']
};
const releaseGates=[
 ['official-production','Official staff production announcement, dated version and supported regions. PTS does not satisfy this.'],
 ['identity-isolation','Confirm Unova 2 entry and labels; existing BW1 Continue, profiles, checklist keys, imports, maps and saved progress remain untouched.'],
 ['aspertia-opening','Verify starter, Hugh, Town Maps, ranch, Herdier, first Gym entry, battle roster, reward, level cap and departure in order.'],
 ['driftveil-pwt','Verify Clay clearance and first PWT actual opponent order, format, prize, consecutive win, loss, interruption and retry behavior.'],
 ['remaining-main-story','Check each of the 60 reference objectives in production, including optional/removed/reordered distinctions; verify eight badges and League attempt, finale and any required post-champion dialogue.'],
 ['map-geometry','Confirm rights-cleared terrain, section IDs, floors, warps, collision, field abilities, entry/arrival/adjacent interaction tiles and moving NPC references; never draw lines from coarse links alone.'],
 ['content-verification','Compare actual NPC/trainer cards, gifts, costs, encounter pools, Hidden Grotto regeneration, event availability and legendary rules. Do not promote original version or shiny mechanics by default.'],
 ['mobile-desktop','Exercise actual mobile Safari and desktop guide, map, Pokédex and profile workflows; verify fit, touch targets, path visibility, completion undo and interrupted run recovery.'],
 ['release-pipeline','Review exact latest private-beta head/base/tree and full release CI, check existing five regions for regressions, then approved private-beta deployment and exact live health. Never merge main.']
].map(([id,requirement])=>({id,requirement,status:'not-verified',evidence:[]}));
function buildAudit(){
 assert.deepEqual(identities.live.map(r=>r.id),['kanto','johto','hoenn','sinnoh','unova']);
 assert.equal(identities.liveRegionById('unova2'),null);
 for(const m of [story,cards,encounters])assert.equal(m.counts.productionVerified,0);
 const areas=new Map(),records=[],sourceUsage=new Map(),recordKeys=new Set();
 const ensure=id=>{assert(/^unova2:[a-z0-9-]+$/.test(id),'Invalid audit area '+id);if(!areas.has(id))areas.set(id,{id,label:label(id),storyArea:false,encounterSecondary:false,cardSecondary:false,counts:{area:0,link:0,objective:0,battle:0,acquisition:0,service:0,'secondary-area':0,'wild-pool':0,swarm:0,'memory-link':0,grotto:0,static:0},verifiedProduction:0});return areas.get(id);};
 for(const a of story.catalog.areas){const r=ensure(a.id);r.storyArea=true;r.label=a.label;}
 for(const a of encounters.catalog.extraAreas){const r=ensure(a.id);r.encounterSecondary=true;r.label=a.label;}
 for(const a of [...cards.catalog.battles,...cards.catalog.interactions,...cards.catalog.services])if(!ensure(a.area).storyArea)ensure(a.area).cardSecondary=true;
 for(const [group,key,type,module] of groups){
  for(const r of module.catalog[key]){
   const area=type==='link'?r.from:type==='area'||type==='secondary-area'?r.id:r.area;
   const id=type==='link'?r.from+'>'+r.to+':'+r.mode:r.id;
   const auditId=group+':'+type+':'+id;
   assert(!recordKeys.has(auditId),'Duplicate audit key '+auditId);recordKeys.add(auditId);
   const row=ensure(area);row.counts[type]++;
   const source=sourceFor(module.catalog,r.source);
   assert.equal(source.kind,'mainline');
   const usageKey=source.url;
   if(!sourceUsage.has(usageKey))sourceUsage.set(usageKey,{url:source.url,records:0,groups:new Set()});
   const usage=sourceUsage.get(usageKey);usage.records++;usage.groups.add(group);
   records.push({auditId,type,area,candidateId:id,label:r.label||r.name||r.species||r.landmark||r.method||id,source, ...(type==='link'?{destination:r.to,mode:r.mode}:{}), ...(r.objective?{objective:r.objective}:{}),...(r.sectionHint?{sectionHint:r.sectionHint}:{}),...(r.requirements?{candidateRequirements:[...r.requirements]}:{}),status:'not-verified',needed:reviewFields[type],observations:[]});
  }
 }
 const linked=new Map();
 for(const r of records)if(r.objective){
  assert(story.catalog.steps.some(s=>s.id===r.objective&&s.area===r.area),'Wrong cross-catalog objective '+r.auditId);
  if(!linked.has(r.objective))linked.set(r.objective,[]);
  linked.get(r.objective).push(r.auditId);
 }
 const objectives=story.catalog.steps.map((s,index)=>({order:index+1,id:s.id,area:s.area,label:s.label,kind:s.kind,candidateBattleOrStaticRecords:linked.get(s.id)||[],status:'not-verified',walkingPath:'not-verified'}));
 const mandatoryBattles=objectives.filter(s=>battleKinds.has(s.kind));
 const unlinked=mandatoryBattles.filter(s=>s.candidateBattleOrStaticRecords.length===0);
 return {
  schemaVersion:1,region:'unova2',releaseState:'prerelease',activationAllowed:false,
  scope:'Original candidate inventory only; not a completeness denominator or a production checklist for players.',
  counts:{story:story.counts,cards:cards.counts,encounters:encounters.counts,distinctAreaReferences:areas.size,secondaryAreaUnion:[...areas.values()].filter(a=>!a.storyArea).length,mandatoryBattleObjectives:mandatoryBattles.length,mandatoryBattleObjectivesWithBattleOrStaticCandidate:mandatoryBattles.length-unlinked.length,objectiveDirectBattleOrStaticLinks:linked.size,observationRows:records.length,uniqueCandidateSourceUrls:sourceUsage.size,productionVerified:0,walkingPathsVerified:0},
  habitatReference:{source:sourceFor(encounters.catalog,encounters.catalog.habitatReference.source),areasWithPoolCandidates:encounters.counts.habitatAreasWithPoolCandidates,scope:"Original listed area identity coverage only, not method completeness or PokeMMO verification.",nonlistedAreaReferences:encounters.catalog.habitatReference.nonlistedAreaReferences},
  ptsMilestones:story.catalog.ptsMilestones.map(s=>({...s,source:sourceFor(story.catalog,s.source)})),gates:releaseGates,
  gaps:{unlinkedBattleObjectives:unlinked.map(s=>s.id),encounterSourceConflicts:'Abundant Shrine rippling-fishing original candidate uses RotomLabs 40/40/20; Bulbapedia 40/20/20 totals 80%, Serebii 60/30/10 differs. Verify production rather than treating any original table as authoritative. Floccesy Ranch grass rates corroborated across sources; original Riolu lower level and fishing rates differ between references. Underground Ruins Boldore: slot detail and Serebii/RotomLabs support levels 54-56, while Bulbapedia lists 54-55. Clay Tunnel fishing: detailed slots and RotomLabs support Poliwag/Basculin 60/40 and rippling Poliwhirl/Basculin/Poliwrath 55/40/5, instead of Bulbapedia/Serebii 70/30 and 65/30/5. Verify both methods in production. Seaside Cave and Wellspring Cave have similar fishing-rate conflicts: area tables support the retained 60/40 and 55/40/5 candidates, while Serebii gives 70/30 and 65/30/5. Nature Preserve, Pinwheel Forest and Village Bridge original fishing: area tables and RotomLabs agree on ordinary 60/40 and rippling 40/40/20; Serebii instead gives 70/30 and 60/30/10. Nature Preserve ordinary Surf candidate levels 45-60 agree with RotomLabs; the walkthrough and Serebii give 40-60. Pinwheel Grotto dedicated table gives levels 55-59 rather than the area table 55-60. Routes 2, 3 and 18 dedicated Grotto tables give levels 55-59 versus the area pages 55-60. Route 3 fishing sources disagree (retained 60/40 and 40/40/20 versus 70/30 and 60/30/10); Route 18 retains Finneon/Horsea/Corsola 55/40/5 and rippling Horsea/Lumineon/Seadra/Kingdra 40/40/15/5 rather than Serebii 65/30/5 and 60/30/5/5. Route 11 ordinary fishing W2 Blue-Striped Basculin levels are 40-50 in the area table but 40-60 in RotomLabs; retain the area candidate pending production. Route 13 discrete Tangela, Pelipper and Absol levels follow the area table rather than filling gaps in the ranges. Dedicated Grotto tables for Routes 6, 7, 9, 22 and 23 use upper levels 29, 34, 39, 44 and 54; their area pages list 30, 35, 40, 45 and 55 respectively. Wetland source conflict: Moor of Icirrus rippling Surf is 95% Stunfisk and 5% Seismitoad in RotomLabs and Serebii, rather than the area table that includes 30% Palpitoad. Original Route 8/Moor/Icirrus fishing retained 60/40 normal and 40/40/20 rippling rates (RotomLabs/area table), versus Serebii 70/30 and 60/30/10. Detailed original slots and RotomLabs agree on Seismitoad and Whiscash seasonal level bands; area tables flatten to level 60. These remain original references only.',route13:'Two original level ranges conflict between sources; production evidence needed.',secondaryContent:'Optional original areas, mechanics, shops, facilities, NPCs, items and encounters are not fully catalogued; zero production verification.',mapGeometry:'No exact walking paths, collision tiles, or current-game warps verified by this catalog.'},
  areas:[...areas.values()].sort((a,b)=>a.label.localeCompare(b.label)),objectives,
  sourceUsage:[...sourceUsage.values()].map(r=>({...r,groups:[...r.groups].sort()})).sort((a,b)=>a.url.localeCompare(b.url)),
  observationTemplate:{instructions:'Record only authorized ordinary gameplay observations or official public sources, with dated version and exact candidate ID; note mismatches, absence or changed identity. Keep raw private content and personal data out. This export cannot promote any record.',fields:['candidateId','productionVersion','date','sourceOrObservationReference','status (matches/changed/absent/inconclusive)','specificObservedFacts','reviewer'],rows:records}
 };
}
if(require.main===module)process.stdout.write(JSON.stringify(buildAudit(),null,2)+'\n');
module.exports={buildAudit};
