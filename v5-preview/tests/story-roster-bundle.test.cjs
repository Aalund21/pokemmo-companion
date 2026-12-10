const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),O=require('../v5-story-opponents.js');
test('all ordinary bundled initial trainer references support strict scope; known special formats and post-story-only opponents are rejected',()=>{
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const errors=[],regions=new Set();let checks=0;
 for(const route of routes){regions.add(route.region);for(const trainer of route.trainers||[]){
  const variants=trainer.teamVariants||[];
  for(const starter of variants.length?variants.map(v=>v.starter):['']){
   checks++;
   try{O.scope(route,trainer,{...trainer,team:trainer.team||[],battleStageId:'initial'},starter,'synthetic compatibility audit');}
   catch(e){errors.push(route.id+' / '+trainer.id+' / '+starter+': '+e.message);}
  }
 }}
 assert.equal(regions.size,5);
 assert.ok(checks>0);
 // Four special encounters require phase or partner evidence; three post-story opponents have no initial story battle.
 const expected=[
  'sinnoh:stark-mountain / npc:sinnoh:stark-mountain:commander-jupiter / : Post-story opponent is not an initial storyline battle',
  'sinnoh:stark-mountain / npc:sinnoh:stark-mountain:commander-mars / : Post-story opponent is not an initial storyline battle',
  'unova:pokemon-league / npc:unova:pokemon-league:champion-alder / : Post-story opponent is not an initial storyline battle',
  'johto:bell-tower / npc:johto:bell-tower:roof-ho-oh-boss-encounter / : Special battle requires phase- or partner-specific evidence scope',
  'johto:team-rocket-hq / npc:johto:team-rocket-hq:b1f-executive-ariana / : Special battle requires phase- or partner-specific evidence scope',
  'sinnoh:spear-pillar / npc:sinnoh:spear-pillar:commander-mars / : Special battle requires phase- or partner-specific evidence scope',
  'sinnoh:spear-pillar / npc:sinnoh:spear-pillar:commander-jupiter / : Special battle requires phase- or partner-specific evidence scope'
 ];
 assert.deepEqual(errors.sort(),expected.sort());
});
