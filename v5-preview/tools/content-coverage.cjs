/* Offline inventory of committed map references only. No imported data, game files, or network. */
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.join(__dirname,'..','routes');
const list=x=>Array.isArray(x)?x:[];
const text=x=>typeof x==='string'&&x.trim().length>0;
const missingSpecies=(row)=>!text(row?.species);
const collectionKeys={
 itemCheckpoints:'items',trainerCheckpoints:'trainers',separateNpcReferences:'npcs',
 namedConnections:'connections',encounterSectorSummaries:'encounterSectors',
 specialEncounterReferences:'specialEncounters',storyEncounterReferences:'storyEncounters',
 shopLists:'shopReferences',exchangeReferences:'exchangeReferences',
 sourceItemCrossReferences:'sourceItemReferences',randomRewardPools:'randomRewardPools'
};

function inventory(rows){
 if(!Array.isArray(rows))throw Error('Expected committed route rows');
 const regions={},areas=[],seen=new Set();
 for(const r of [...rows].sort((a,b)=>String(a?.id).localeCompare(String(b?.id),'en'))){
  if(!text(r?.id)||!text(r.region)||!text(r.name)||seen.has(r.id))throw Error('Missing or duplicate canonical area identity: '+r?.id);
  seen.add(r.id);
  const trainers=list(r.trainers),baseSlots=trainers.flatMap(t=>list(t.team)),rematchStages=trainers.flatMap(t=>list(t.rematchStages)),rematchSlots=rematchStages.flatMap(t=>list(t.team));
  const counts=Object.fromEntries(Object.entries(collectionKeys).map(([n,k])=>[n,list(r[k]).length]));
  Object.assign(counts,{
   areas:1,
   externalReferenceOnlyMaps:Number(r.map?.status==='external-reference-only'),
   areasWithoutEncodedMapCoordinates:Number(r.map?.coordinates==null),
   unknownConnectionRequirements:list(r.connections).filter(x=>x.requires==null).length,
   itemCheckpointsWithIdentityFlag:list(r.items).filter(x=>x.identityUnknown===true).length,
   itemCheckpointsWithUnknownRequirements:list(r.items).filter(x=>x.requirementsUnknown===true||x.requires==null).length,
   trainerCheckpointsWithoutListedBaseTeam:trainers.filter(x=>!list(x.team).length).length,
   listedBaseTeamSlots:baseSlots.length,
   listedBaseSlotsWithUnknownSpecies:baseSlots.filter(missingSpecies).length,
   listedBaseSlotsWithNoMoveList:baseSlots.filter(x=>!list(x.moves).length).length,
   trainerCheckpointsWithStarterVariantRows:trainers.filter(x=>list(x.teamVariants).some(v=>text(v.starter))).length,
   listedRematchStages:rematchStages.length,
   listedRematchSlotsWithUnknownSpecies:rematchSlots.filter(missingSpecies).length,
   areasWithoutCommittedNonbattleNpcRows:Number(counts.separateNpcReferences===0),
   areasWithoutCommittedSectorSummary:Number(counts.encounterSectorSummaries===0)
  });
  const region=regions[r.region]??={};
  for(const [k,v] of Object.entries(counts))region[k]=(region[k]??0)+v;
  areas.push({areaId:r.id,region:r.region,name:r.name,sourceUrl:r.source?.url??null,sourceRevision:r.source?.revision??null,...counts});
 }
 const totals={};
 for(const counts of Object.values(regions))for(const [k,v] of Object.entries(counts))totals[k]=(totals[k]??0)+v;
 return {scope:'committed route reference rows only',completeness:'not measured against an authoritative game-wide catalog',
  encounterScope:'sector summaries and separately documented special/story rows; not a full wild encounter table',
  catalogScope:'Private user-imported Pokémon and item catalogs are deliberately not read or counted',
  mapScope:'Coordinate and map-status counts are evidence gaps, not a measure of private atlas coverage',
  totals,regions:Object.fromEntries(Object.entries(regions).sort(([a],[b])=>a.localeCompare(b,'en'))),areas};
}
function committedRows(){
 return fs.readdirSync(ROOT).filter(n=>n.endsWith('.json')).map(name=>{
  const r=JSON.parse(fs.readFileSync(path.join(ROOT,name),'utf8'));
  if(typeof r.id!=='string'||r.id.replace(':','-')+'.json'!==name)throw Error('Canonical filename does not match area ID: '+name);
  return r;
 });
}
if(require.main===module){
 const args=process.argv.slice(2);
 if(args.length&&(args.length!==1||args[0]!=='--areas'))throw Error('Usage: node v5-preview/tools/content-coverage.cjs [--areas]');
 const report=inventory(committedRows());
 if(!args.length)delete report.areas;
 console.log(JSON.stringify(report,null,2));
}
module.exports={inventory,committedRows};
