'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs'),C=require('../v5-challenge.js'),E=require('../v5-story-evidence.js'),T=require('../v5-route-tools.js'),R=require('../v5-guide-arrival-references.js'),Q=require('../v5-map-npc-card.js'),{generatedFixture}=require('./unova-gate-arrival-fixtures.cjs');
const raw=fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'),routes=JSON.parse(raw.trim().replace(/^const V5Routes=/,'').replace(/;$/,'')),ref=require('../beta-npc-references.cjs').createReferenceIndex(raw);
const source=routes.find(r=>r.id==='unova:route-3'),destination=routes.find(r=>r.id==='unova:nacrene-city'),target={handoff:destination},key=JSON.stringify([source.id,'items','awakening']),run=C.newRun({id:'synthetic-exit',name:'Synthetic departure test',at:10,mode:'completion'},100);
const record=E.record([],run,source,T,C,{objective:key,kind:'item-collected',actionCompleted:true,confirmed:true,at:20,evidence:'Synthetic observed pickup only'},100);
const depart=(h,opts={})=>C.guideMapDepartureReference(opts.run||run,opts.route||source,opts.target||target,h,opts.completed||new Set([key]),100);
test('departure references require the current run’s unique last actually confirmed native pickup',()=>{
 assert.equal(depart(record),key);
 for(const h of [[],[{...record[0],at:101}],[{...record[0],runId:'other'}],[{...record[0],areaId:'unova:route-2'}],[{...record[0],kind:'trainer-victory'}],[{...record[0],source:'imported'}],[{...record[0],evidence:''}],[record[0],{...record[0],at:21}],[record[0],{...record[0],areaId:'unova:wellspring-cave',objective:'other',at:21}],[record[0],{...record[0],objective:'other',at:20}]])assert.equal(depart(h),null);
 assert.equal(depart(record,{completed:new Set()}),null);
 assert.equal(depart(record,{run:{...run,storyGuideVisits:[{runId:run.id,areaId:'unova:wellspring-cave',at:25,confirmed:true}]}}),null);
 for(const target of [{handoff:destination,advisoryHandoff:true},{handoff:destination,travelHandoff:true},{handoff:destination,done:true},{handoff:{...destination,connections:[]}},{handoff:routes.find(r=>r.id==='unova:striaton-city')}])assert.equal(depart(record,{target}),null);
 for(const value of [{requires:['Surf']},{requires:null},{repeat:true},{identityUnknown:true},{stageUnresolved:true},{reportedUnavailable:true},{choiceGroup:'x'},{derived:true}])assert.equal(depart(record,{route:{...source,items:source.items.map(i=>i.id==='awakening'?{...i,...value}:i)}}),null);
 for(const edge of [{requires:null},{requires:['Surf']},{conditional:true},{oneWay:true},{referenceOnly:true}])assert.equal(depart(record,{route:{...source,connections:source.connections.map(c=>c.name===destination.name?{...c,...edge}:c)}}),null);
 assert.equal(depart(record,{route:{...source,items:[...source.items,source.items.find(i=>i.id==='awakening')]}}),null);
});
test('the canonical reference API and shared registry agree on all four gate directions and eleven pickup descriptors',()=>{
 let count=0;
 for(const g of R.unovaGates)for(const [from,to] of [[g[0][0],g[3][0]],[g[3][0],g[0][0]]]){
  const a=routes.find(r=>r.region==='Unova'&&r.name===from),b=routes.find(r=>r.region==='Unova'&&r.name===to),data=ref(from,'Unova');
  const link=R.unovaGateRoutePair(a,b);assert.deepEqual(data.guideGateExits,[link]);
  for(const i of data.collectibles){
   const k=JSON.stringify([a.id,'items',i.id]),descriptor=Q.guideObjectiveDescriptor(data,k);
   if(R.unovaGateDeparture(from,to,k,data,descriptor)){count++;assert.deepEqual(i.requires,[]);}
  }
 }
 assert.equal(count,11);assert.equal(ref('Nuvema Town','Unova').guideGateExits,undefined);
 const a=ref('Route 3','Unova'),desc=Q.guideObjectiveDescriptor(a,key);
 assert(R.unovaGateDeparture('Route 3','Nacrene City',key,a,desc));
 for(const data of [{...a,guideGateExits:[]},{...a,guideGateExits:[...a.guideGateExits,...a.guideGateExits]},{...a,requestedArea:'Route 2'},{...a,routeId:'unova:route-2'},{...a,collectibles:a.collectibles.map(i=>i.id==='awakening'?{...i,requires:null}:i)}])assert.equal(R.unovaGateDeparture('Route 3','Nacrene City',key,data,desc),false);
 for(const d of [{...desc,kind:'rooms'},{...desc,section:'322'},{...desc,referenceMapOnly:true},{...desc,sharedMembers:[{}]},{...desc,expected:'interaction'}])assert.equal(R.unovaGateDeparture('Route 3','Nacrene City',key,a,d),false);
 // Canonical inputs can be formatted differently; parse and rebuild exact JSON.
 const changed=routes.map(r=>r.id===source.id?{...r,connections:r.connections.filter(e=>e.name!==destination.name)}:r);
 const missing=require('../beta-npc-references.cjs').createReferenceIndex('const V5Routes='+JSON.stringify(changed)+';');
 assert.equal(missing('Route 3','Unova').guideGateExits,undefined);assert.equal(missing('Nacrene City','Unova').guideGateExits,undefined);
});
test('generated hosted catalog has a source pickup-to-gate reference, without claiming actual walking tiles',async()=>{
 const c=await generatedFixture(true),g=R.reviewedGuideGate(c,'Route 3','Nacrene City'),v=g.first.v,descriptor=Q.guideObjectiveDescriptor(ref('Route 3','Unova'),key);
 const m=Q.guideObjectiveMarker(descriptor,v.zone,v.markers);
 assert.equal(m.key,'321:actor:31');assert.equal(v.referenceWalks.length,1);
 const walk=v.referenceWalks[0];assert.equal(walk.from,g.first.m.key);assert.equal(walk.to,m.key);
 assert.deepEqual(walk.points[0],[7.5,54.5]);assert.deepEqual(walk.points.at(-1),[20.5,54.5]);
});
