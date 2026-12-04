const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),O=require('../v5-story-opponents.js');
test('all bundled initial trainer and starter variant references remain compatible with strict scope',()=>{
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
 assert.deepEqual(errors,[]);
});
