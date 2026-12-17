const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.join(__dirname,'..'),read=file=>fs.readFileSync(path.join(dir,file),'utf8');
const nodeApi=require('../v5-route-tools.js');
const dataFiles=['v5-route-npc-leads.js','v5-route-npc-services.js','v5-route-reward-evidence.js'];
const routes=vm.runInNewContext(read('v5-route-data.js')+'\nV5Routes;');
const plain=value=>JSON.parse(JSON.stringify(value));
function results(api){
 const regionData=Object.fromEntries([...new Set(routes.map(r=>r.region))].map(region=>[region,{gyms:Array.from({length:8},(_,i)=>'Gym '+i)}]));
 return {
  areas:routes.map(r=>({
   id:r.id,
   cards:api.npcInteractionCards(r),
   service:api.npcServiceNotes(r),
   trades:api.npcTradeReferences(routes,r.id),
   items:r.items.map(i=>[
    api.npcRewardPrerequisites(routes,r.id,i.id),
    api.npcRewardUses(routes,r.id,i.id),
    api.pokemonRewardRequests(routes,r.id,i.id),
    api.collectibleMilestoneRequirements(routes,r.id,i.id,regionData),
    api.sourceRewardCondition(r,i.id),
    api.battleRewardPrerequisites(r,i.id)
   ]),
   trainers:r.trainers.map(t=>[api.trainerRewardReferences(r,t.id),api.trainerRematchRewardLeads(r,t.id)])
  })),
  unresolved:api.unresolvedGiftReferences(routes),
  acquisition:api.npcAcquisitionDirectory(routes)
 };
}
test('reference factories load before the browser consumer and match Node for all packaged areas',()=>{
 const html=read('index.html'),consumer=html.indexOf('src="v5-route-tools.js"');
 assert.ok(consumer>=0);
 const context=vm.createContext({});
 for(const file of dataFiles){
  const position=html.indexOf('src="'+file+'"');
  assert.ok(position>=0&&position<consumer,file);
  vm.runInContext(read(file),context,{filename:file});
 }
 const browserApi=vm.runInContext(read('v5-route-tools.js')+'\nV5RouteTools;',context);
 assert.deepEqual(Object.keys(browserApi),Object.keys(nodeApi));
 const before=JSON.stringify(routes),expected=results(nodeApi);
 assert.ok(expected.areas.some(r=>r.cards.some(c=>c.derived)));
 assert.ok(expected.areas.some(r=>r.trades.length));
 assert.ok(expected.areas.some(r=>r.service.length));
 assert.deepEqual(plain(results(browserApi)),plain(expected));
 assert.equal(JSON.stringify(routes),before);
});
test('reference factory instances are isolated and retain source identifiers',()=>{
 for(const file of dataFiles){
  const factory=require('../'+file),first=factory(),second=factory();
  assert.deepEqual(first,second);
  for(const name of Object.keys(first)){
   assert.notEqual(first[name],second[name],name);
   assert.ok(Object.keys(first[name]).length,name);
  }
 }
 const {regionalNpcItemLeads}=require('../v5-route-npc-leads.js')();
 const row=regionalNpcItemLeads[0];
 assert.ok(row.areaId&&row.id&&row.source&&row.items.length);
 regionalNpcItemLeads.pop();
 assert.equal(require('../v5-route-npc-leads.js')().regionalNpcItemLeads.length,regionalNpcItemLeads.length+1);
});
