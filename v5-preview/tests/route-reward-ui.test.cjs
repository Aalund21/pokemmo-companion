const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/../v5-route-reward-ui.js','utf8'),ui=fs.readFileSync(__dirname+'/../v5-route-library-ui.js','utf8'),html=fs.readFileSync(__dirname+'/../index.html','utf8');
test('reward factory loads before route library, and battle link registration stays at its original lifecycle point',()=>{
 assert.ok(html.indexOf('src="v5-route-reward-ui.js"')>=0&&html.indexOf('src="v5-route-reward-ui.js"')<html.indexOf('src="v5-route-library-ui.js"'));
 const listeners=[],factory=vm.runInNewContext(source+'\nV5RouteRewardUI',{document:{addEventListener:(kind,fn)=>listeners.push([kind,fn])}});
 const api=factory({A:{},rs:[],checks:()=>({}),prefs:()=>({})});
 assert.equal(listeners.length,4);api.registerBattleRewardLinks();assert.equal(listeners.length,5);assert.ok(listeners.every(([kind,fn])=>kind==='click'&&typeof fn==='function'));
 assert.ok(ui.indexOf('}=V5RouteRewardUI(')<ui.indexOf('function otherFixedInteractionRefs('));assert.ok(ui.indexOf('registerBattleRewardLinks();')>ui.indexOf('function areaCollectPanel('));assert.ok(ui.indexOf('registerBattleRewardLinks();')<ui.indexOf('function referenceItemPanel('));
 assert.match(ui,/const \{npcRouteButton,[^}]+\}=V5RouteRewardUI\(/);
 for(const name of ['npcRouteButton','npcPrerequisitePanel','npcRewardUsePanel','pokemonRewardRequestPanel','collectibleMilestonePanel','battleRewardPanel','nonbattleNPCPanel','trainerRewardPanel','ownedRequestCandidatePanel'])assert.equal(typeof api[name],'function');
});
test('reward links reject stale and malformed payloads without bypassing their own evidence lookup',()=>{
 const handlers=[],opened=[],r={id:'unova:sample'}, checks=()=>({}),context={
  document:{addEventListener:(kind,fn)=>handlers.push(fn)},sub:'Route library',
  window:{v5OpenRequestedSpecies:name=>opened.push(name),v5OpenAreaCheckpoint:key=>opened.push(key)}
 };
 const factory=vm.runInNewContext(source+'\nV5RouteRewardUI',context);
 factory({A:{
  pokemonRewardRequests:(_,area,item)=>area===r.id&&item==='gift'?[{species:['Munna']}]:[],
  npcTradeReferences:(_,area)=>area===r.id?[{id:'trade',input:'Petilil',output:'Cottonee'}]:[],
  npcRewardUses:(_,area,item)=>area===r.id&&item==='gift'?[{key:'use'}]:[],
  npcRewardPrerequisites:(_,area,item)=>area===r.id&&item==='gift'?[{key:'prerequisite'}]:[],
  npcInteractionCards:route=>route===r?[{id:'npc',linked:[{id:'gift',key:'linked'}]}]:[],
  trainerRewardReferences:(route,id)=>route===r&&id==='trainer'?[{key:'battle'}]:[]
 },rs:[r],checks,prefs:()=>({id:r.id})}).registerBattleRewardLinks();
 const cases=[
  ['pokemonRewardSpecies','data-pokemon-reward-species',[r.id,'gift','Munna'],'Munna'],
  ['npcTradeSpecies','data-npc-trade-species',[r.id,'trade','output','Cottonee'],'Cottonee'],
  ['npcRewardUse','data-npc-reward-use',[r.id,'gift','use'],'use'],
  ['npcPrerequisite','data-npc-prerequisite',[r.id,'gift','prerequisite'],'prerequisite'],
  ['npcLinkedItem','data-npc-linked-item',['npc','gift'],'linked'],
  ['battleRewardLink','data-battle-reward-link',[r.id,'trainers','trainer','battle'],'battle']
 ];
 const click=(key,attr,raw)=>{for(const fn of handlers)fn({target:{closest:s=>s==='['+attr+']'?{dataset:{[key]:raw}}:null}})};
 for(const [key,attr,tuple,expected] of cases){
  const good=JSON.stringify(tuple);
  for(const bad of ['{','null',JSON.stringify(tuple.slice(1)),JSON.stringify([...tuple,'extra']),JSON.stringify([...tuple.slice(0,-1),42]),JSON.stringify(['stale',...tuple.slice(1)]),JSON.stringify([...tuple.slice(0,-1),'wrong target'])])click(key,attr,bad);
  context.sub='Map';click(key,attr,good);context.sub='Route library';
  assert.deepEqual(opened,[],key);
  click(key,attr,good);assert.deepEqual(opened.splice(0),[expected],key);
 }
});

test('both owned-candidate panels use the same imported records and breeding exclusions',()=>{
 const projects=[{id:'saved-plan'}],records=[{id:'owned-1'}],species=[{name:'Munna'}],calls=[],reads=[];
 const factory=vm.runInNewContext(source+'\nV5RouteRewardUI',{
  document:{addEventListener(){}},esc:String,V:()=>({drafts:{savedBreedingPlansV5:projects}}),
  v5Data:kind=>{reads.push(kind);return kind==='owned'?{records}:species},
  V5Optimizer:{
   consumedParents:plans=>{assert.equal(plans,projects);return {owned:new Set(['used'])}},
   reservationIndex:plans=>{assert.equal(plans,projects);return {owned:new Set(['reserved'])}}
  }
 });
 const api=factory({A:{
  pokemonRewardRequests:()=>[{species:['Munna']}],
  npcTradeCandidates:(_,area,id,data,options)=>{calls.push({area,id,data,options});return {status:'manual-review',notice:'Trade needs review'}},
  pokemonRequestCandidates:(_,area,id,data,names,options)=>{assert.equal(names,species);calls.push({area,id,data,options});return {status:'manual-review',notice:'Request needs review'}}
 },rs:[],checks:()=>({}),prefs:()=>({})});
 const r={id:'unova:sample'};
 assert.equal(api.ownedTradeCandidatePanel(r,{id:'trade'}),'');
 assert.equal(api.ownedRequestCandidatePanel(r,{id:'gift'}),'<p>Request needs review</p>');
 assert.deepEqual(reads,['owned','owned','species']);
 assert.deepEqual(calls.map(c=>[c.area,c.id]),[[r.id,'trade'],[r.id,'gift']]);
 for(const c of calls){
  assert.equal(c.data,records);
  assert.deepEqual(JSON.parse(JSON.stringify(c.options)),{consumedIds:['used'],reservedIds:['reserved']});
 }
});
