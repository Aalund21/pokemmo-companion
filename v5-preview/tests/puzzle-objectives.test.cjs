const test=require('node:test'),assert=require('node:assert/strict'),P=require('../v5-puzzle-objectives.js');
const ship=require('../routes/hoenn-abandoned-ship.json'),silph=require('../routes/kanto-silph-co.json'),ice=require('../routes/johto-ice-path.json'),tower=require('../routes/hoenn-mirage-tower.json'),ruins=require('../routes/sinnoh-solaceon-ruins.json');
test('ship key targets only show checkpoints through selected key rather than all rooms',()=>{
 const early=P.plan(ship,'item:b1f-locked-rooms-room-1-key-2'),scanner=P.plan(ship,'item:b1f-locked-rooms-scanner-6');
 assert.equal(early.steps.length,3);assert.equal(scanner.steps.length,7);assert.equal(early.steps.some(x=>x.includes('Scanner')),false);assert.equal(scanner.routable,false);
 assert.equal(P.plan(ship,'item:captain-s-office-storage-key-1').status,'target-location-only');
});
test('exact item and trainer identities keep unrelated objectives separate',()=>{
 assert.equal(P.plan(silph,'item:5f-card-key').steps.length,1);
 assert.equal(P.plan(silph,'trainer:npc:kanto:silph-co:11f-boss-giovanni').steps.length,1);
 assert.equal(P.plan(ice,'item:waterfall').steps.length,2);
 assert.equal(P.plan(ice,'item:iron').status,'target-location-only');
 assert.equal(P.plan(ruins,'item:hm-defog').steps.length,7);
 assert.equal(P.plan(ruins,'item:fire-stone').steps.length,0);
});
test('choices remain alternative and connections do not become verified exits',()=>{
 const q=P.plan(tower,'item:4f-root-fossil');assert.equal(q.target.choiceGroup,'summit-fossil');
 assert.equal(P.render(tower,q.target.id).includes('Alternative reward'),true);
 assert.equal(P.plan(tower,'connection:0').routable,false);
 assert.equal(P.plan(ship,'item:unknown'),null);
 assert.equal(P.choices({...ship,items:[ship.items[0],ship.items[0]]}).some(x=>x.id==='item:'+ship.items[0].id),false);
});

test('recorded key acquisitions annotate exact checkpoints without inferring room access or removing movement',()=>{
 const k=id=>JSON.stringify([ship.id,'items',id]);
 const checks={[k('b1f-locked-rooms-room-1-key-2')]:true,[k('b1f-locked-rooms-room-4-key-4')]:true};
 const q=P.plan(ship,'item:b1f-locked-rooms-scanner-6',checks);
 assert.equal(q.steps.length,7);assert.equal(q.recordedAcquisitions,2);
 assert.equal(q.details[2].recordedAcquisition,true);assert.equal(q.details[3].requiresRecheck,true);assert.equal(q.details[0].recordedAcquisition,false);
 assert.equal(q.targetStatus,'not-recorded');assert.equal(q.routable,false);
 assert.equal(P.render(ship,q.target.id,checks).includes('confirm current possession or access'),true);
 assert.equal(P.plan(ship,'item:b1f-locked-rooms-room-1-key-2',checks).targetStatus,'recorded-complete');
 assert.equal(P.plan(ship,q.target.id,{[JSON.stringify(['other-area','items','b1f-locked-rooms-room-1-key-2'])]:true}).recordedAcquisitions,0);
});
test('alternate reward records and conflicts are distinct from completion',()=>{
 const claw=JSON.stringify([tower.id,'items','4f-claw-fossil']),root=JSON.stringify([tower.id,'items','4f-root-fossil']);
 assert.equal(P.plan(tower,'item:4f-root-fossil',{[claw]:true}).targetStatus,'alternative-recorded');
 assert.equal(P.plan(tower,'item:4f-root-fossil',{[claw]:true,[root]:true}).targetStatus,'conflicting-choice');
 assert.equal(P.plan(tower,'item:4f-root-fossil',{[root]:true}).targetStatus,'recorded-complete');
 assert.equal(P.plan(tower,'connection:0',{[root]:true}).targetStatus,'not-tracked');
 assert.equal(P.render(tower,'item:4f-root-fossil',{[claw]:true}).includes('Another reward in this choice group'),true);
});
test('previously collected repeatable targets and trainer records do not imply current access',()=>{
 const item={...ship.items[0],repeat:'daily'},r={...ship,items:[item,...ship.items.slice(1)]};
 assert.equal(P.plan(r,'item:'+item.id,{[JSON.stringify([r.id,'items',item.id])]:true}).targetStatus,'previously-collected-repeatable');
 const id='npc:kanto:silph-co:11f-boss-giovanni';
 assert.equal(P.plan(silph,'trainer:'+id,{[JSON.stringify([silph.id,'trainers',id])]:true}).targetStatus,'recorded-complete');
});

const Tools=require('../v5-route-tools.js'),Tile=require('../v5-tile-path.js');
const hmEntries=[{region:'Hoenn',ability:'Dive',location:'Mossdeep City',badgeName:'Mind',status:'candidate',sources:['table']},{region:'Kanto',ability:'Dive',location:'Wrong region',status:'candidate'}];
const context=(records,checks={})=>({tools:Tools,snapshot:Tile.regionalAccess(records,checks),hmEntries});
test('objective access uses real regional rules and gives acquisition references without unlocking routes',()=>{
 const id='item:b1f-locked-rooms-scanner-6',record={region:'Hoenn',ability:'Dive',acquired:true,confirmed:true,badge:'gym6',story:''};
 const q=P.plan(ship,id,{},context([record]));
 assert.equal(q.access.status,'Listed field access missing');assert.equal(q.access.guidance[0][0].location,'Mossdeep City');assert.equal(q.access.guidance[0][0].badge,'Mind');
 assert.equal(q.access.guidance[0][0].missing.includes('Badge not recorded'),true);
 const met=P.plan(ship,id,{},context([record],{'Hoenn:gym6':true}));
 assert.equal(met.access.status,'Listed field access met');assert.equal(met.routable,false);
 assert.equal(P.plan(ship,id,{},context([{...record,region:'Kanto'}],{'Kanto:gym6':true})).access.status,'Listed field access missing');
 assert.equal(P.render(ship,id,{},context([record])).includes('Candidate acquisition: Mossdeep City'),true);
});
test('alternative requirement sets and unknown item conditions remain separate',()=>{
 const item={...ship.items[0],requires:[],alternativeRequires:[['Dive'],['Card Key']]};
 const route={...ship,items:[item,...ship.items.slice(1)]},id='item:'+item.id;
 const q=P.plan(route,id,{},context([]));
 assert.equal(q.access.options.length,2);assert.equal(q.access.guidance[1][0].kind,'other-requirement');
 assert.equal(P.render(route,id,{},context([])).includes('Check item, equipment or story condition separately'),true);
 assert.equal(P.plan(route,id,{},context([{region:'Hoenn',ability:'Dive',acquired:true,confirmed:true}])).access.status,'Listed field access met');
 const unknown={...route,items:[{...item,requirementsUnknown:true},...route.items.slice(1)]};
 assert.equal(P.plan(unknown,id,{},context([])).access.status,'Requirements unknown');
 assert.equal(P.plan(route,id,{},{tools:Tools,snapshot:null,hmEntries}).access.status,'Not evaluated');
});
test('connection objectives use exact connection requirement records',()=>{
 const q=P.plan(ship,'connection:0',{},context([]));
 assert.equal(q.access.status,'Listed field access missing');assert.equal(q.routable,false);
 assert.equal(P.plan(ship,'connection:0',{},context([{region:'Hoenn',ability:'Surf',acquired:true,confirmed:true}])).access.status,'Listed field access met');
});

test('acquisition area uses exact regional reference identity, not guessed nearby locations',()=>{
 const routes=[{id:'hoenn:mossdeep-city',region:'Hoenn',name:'Mossdeep City'},{id:'kanto:other',region:'Kanto',name:'Mossdeep City'},{id:'unova:celestial-tower',region:'Unova',name:'Celestial Tower'}];
 assert.equal(P.acquisitionArea('Hoenn','Mossdeep City',routes).id,'hoenn:mossdeep-city');
 assert.equal(P.acquisitionArea('Johto','Mossdeep City',routes),null);
 assert.equal(P.acquisitionArea('Hoenn','Mossdeep City area',routes),null);
 assert.equal(P.acquisitionArea('Unova','Celestial Tower rooftop',routes).id,'unova:celestial-tower');
 assert.equal(P.acquisitionArea('Hoenn','Mossdeep City',[...routes,routes[0]]),null);
 const ctx={...context([]),routes};
 const q=P.plan(ship,'item:b1f-locked-rooms-scanner-6',{},ctx);
 assert.equal(q.access.guidance[0][0].acquisitionArea.referenceOnly,true);
 assert.equal(q.routable,false);
 assert.equal(P.render(ship,q.target.id,{},ctx).includes('data-puzzle-acquisition="hoenn:mossdeep-city"'),true);
});

test('acquisition chains compare field-filtered and unrestricted directional references independently',()=>{
 const area=(id,name,connections=[])=>({id,name,region:'Hoenn',connections,throughReview:[]});
 const edge=(name,requires)=>({name,requires});
 const start=area('start','Start',[edge('Goal',['Dive']),edge('Middle',[])]),middle=area('middle','Middle',[edge('Goal',[])]),goal=area('goal','Goal');
 const ctx={tools:Tools,routes:[start,middle,goal],snapshot:{byRegion:{Hoenn:[]}}};
 const q=P.acquisitionApproaches(start,{id:'goal',region:'Hoenn'},ctx);
 assert.equal(q.outbound.length,2);assert.equal(q.outbound[0].areas.join(','),'start,middle,goal');
 assert.equal(q.outbound[1].missing.join(','),'Dive');assert.equal(q.returning.length,0);assert.equal(q.routable,false);
 assert.equal(P.acquisitionApproaches(start,{id:'start',region:'Hoenn'},ctx).status,'same-area-reference');
 assert.equal(P.acquisitionApproaches(start,{id:'goal',region:'Kanto'},ctx),null);
});
test('unknown field requirements are not promoted into filtered acquisition chains',()=>{
 const start={id:'start',name:'Start',region:'Hoenn',connections:[{name:'Goal',requires:null}]},goal={id:'goal',name:'Goal',region:'Hoenn',connections:[]};
 const ctx={tools:Tools,routes:[start,goal],snapshot:{byRegion:{Hoenn:[]}}};
 const q=P.acquisitionApproaches(start,{id:'goal',region:'Hoenn'},ctx);
 assert.equal(q.outbound.length,1);assert.equal(q.outbound[0].mode,'unrestricted-reference');assert.equal(q.outbound[0].unknownRequirements,true);
 assert.equal(P.acquisitionApproaches(start,{id:'goal',region:'Hoenn'},{...ctx,snapshot:null}).outbound[0].missing,null);
 assert.equal(P.acquisitionApproaches(start,{id:'goal',region:'Hoenn'},{...ctx,routes:[start,goal,goal]}),null);
});

test('self-requiring acquisition candidate is flagged without declaring every approach impossible',()=>{
 const start={id:'s',name:'Start',region:'Hoenn',connections:[{name:'Goal',requires:['Dive']},{name:'Middle',requires:[]}]},middle={id:'m',name:'Middle',region:'Hoenn',connections:[{name:'Goal',requires:[]}]},goal={id:'g',name:'Goal',region:'Hoenn',connections:[]};
 const ctx={tools:Tools,routes:[start,middle,goal],snapshot:{byRegion:{Hoenn:[]}},hmEntries:[{region:'Hoenn',ability:'Dive',location:'Goal'}]};
 const q=P.dependencyReview(start,'Dive',ctx);
 assert.equal(q.root.options.length,2);assert.equal(q.root.options[0].fieldClear,true);
 assert.equal(q.root.options[1].candidateCycle,true);assert.equal(q.root.options[1].dependencies[0].cycle.join(','),'Dive,Dive');assert.equal(q.routable,false);
});
test('indirect dependencies flag candidate cycles, return-only access never becomes an acquisition dependency',()=>{
 const area=(id,name,connections)=>({id,name,region:'Hoenn',connections});
 const start=area('s','Start',[{name:'Dive Town',requires:['Surf']},{name:'Surf Town',requires:['Dive']}]),d=area('d','Dive Town',[{name:'Start',requires:['Dive']}]),s=area('b','Surf Town',[]);
 const ctx={tools:Tools,routes:[start,d,s],snapshot:{byRegion:{Hoenn:[]}},hmEntries:[{region:'Hoenn',ability:'Dive',location:'Dive Town'},{region:'Hoenn',ability:'Surf',location:'Surf Town'}]};
 const q=P.dependencyReview(start,'Dive',ctx);
 assert.equal(q.root.options[0].dependencies[0].ability,'Surf');
 assert.equal(q.root.options[0].dependencies[0].options[0].dependencies[0].cycle.join(','),'Dive,Surf,Dive');
 const clear=P.dependencyReview(start,'Dive',{...ctx,snapshot:{byRegion:{Hoenn:['Surf']}}});
 assert.equal(clear.root.options[0].fieldClear,true);assert.equal(clear.root.options[0].dependencies.length,0);
});
test('dependency search is bounded and missing acquisition references stay unresolved',()=>{
 const start={id:'s',name:'Start',region:'Hoenn',connections:[]},ctx={tools:Tools,routes:[start],snapshot:{byRegion:{Hoenn:[]}},hmEntries:[]};
 assert.equal(P.dependencyReview(start,'Unknown',ctx).root.status,'acquisition-unresolved');
 const names=Array.from({length:8},(_,i)=>'Ability'+i),dest=names.map((n,i)=>({id:'d'+i,name:'Town'+i,region:'Hoenn',connections:[]}));
 const origin={...start,connections:dest.map((d,i)=>({name:d.name,requires:[names[(i+1)%names.length]]}))};
 const q=P.dependencyReview(origin,names[0],{...ctx,routes:[origin,...dest],hmEntries:names.map((n,i)=>({region:'Hoenn',ability:n,location:dest[i].name}))});
 assert.equal(q.truncated,true);assert.equal(q.reviewedNodes,4);
});

test('combined prerequisite itinerary sequences acquisitions before dependent travel and evaluates return',()=>{
 const area=(id,name,connections)=>({id,name,region:'Hoenn',connections});
 const start=area('s','Start',[{name:'Surf Town',requires:[]},{name:'Dive Town',requires:['Surf']}]),surf=area('a','Surf Town',[{name:'Dive Town',requires:['Surf']}]),dive=area('b','Dive Town',[{name:'Start',requires:['Dive']}]);
 const ctx={tools:Tools,routes:[start,surf,dive],snapshot:{byRegion:{Hoenn:[]}},hmEntries:[{region:'Hoenn',ability:'Dive',location:'Dive Town'},{region:'Hoenn',ability:'Surf',location:'Surf Town'}]};
 const q=P.prerequisiteItinerary(start,[{ability:'Dive'},{ability:'Surf'}],ctx);
 assert.equal(q.status,'conditional-itineraries');assert.equal(q.plans[0].stops.map(s=>s.area.name).join(','),'Surf Town,Dive Town');assert.equal(q.plans[0].hops,3);assert.equal(q.plans[0].conditional,true);assert.equal(q.routable,false);assert.equal(ctx.snapshot.byRegion.Hoenn.length,0);
 const blocked=P.prerequisiteItinerary(start,[{ability:'Dive'},{ability:'Unknown'}],ctx);assert.equal(blocked.status,'acquisition-unresolved');
});
test('co-located prerequisites are grouped; missing return connections stay unresolved',()=>{
 const start={id:'s',name:'Start',region:'Hoenn',connections:[{name:'Town',requires:[]}]},town={id:'t',name:'Town',region:'Hoenn',connections:[{name:'Start',requires:['Dive']}]};
 const ctx={tools:Tools,routes:[start,town],snapshot:{byRegion:{Hoenn:[]}},hmEntries:[{region:'Hoenn',ability:'Dive',location:'Town'},{region:'Hoenn',ability:'Surf',location:'Town'}]};
 const q=P.prerequisiteItinerary(start,[{ability:'Dive'},{ability:'Surf'}],ctx);
 assert.equal(q.plans[0].stops.length,1);assert.equal(q.plans[0].stops[0].abilities.length,2);assert.equal(q.plans[0].stops[0].requiresActualConfirmation,true);
 assert.equal(P.prerequisiteItinerary(start,[{ability:'Dive'},{ability:'Surf'}],{...ctx,routes:[start,{...town,connections:[]}]}).status,'no-complete-source-itinerary');
});
test('alternative requirement sets are kept separate in itinerary analysis',()=>{
 const item={...ship.items[0],requires:[],alternativeRequires:[['Dive','Surf'],['Card Key']]},route={...ship,items:[item,...ship.items.slice(1)]};
 const q=P.plan(route,'item:'+item.id,{},context([]));
 assert.equal(q.access.itineraries.length,2);assert.equal(q.access.itineraries[0].status,'unresolved');assert.equal(q.access.itineraries[1],null);
});

test('each bounded puzzle acquisition review builds one fresh regional graph, preserving every directed access query',()=>{
 const area=(id,name,connections)=>({id,name,region:'Hoenn',connections});
 const start=area('s','Start',[{name:'Surf Town',requires:[]},{name:'Dive Town',requires:['Surf']}]),surf=area('a','Surf Town',[{name:'Dive Town',requires:['Surf']}]),dive=area('b','Dive Town',[{name:'Start',requires:['Dive']}]);
 let builds=0,queries=0;
 const tools={...Tools,connections(rs){builds++;return Tools.connections(rs)},referencePathFromConnections(g,f,t,o){queries++;return Tools.referencePathFromConnections(g,f,t,o)},referencePath(){throw Error('Rebuilt graph unnecessarily')}};
 const ctx={tools,routes:[start,surf,dive],snapshot:{byRegion:{Hoenn:[]}},hmEntries:[{region:'Hoenn',ability:'Dive',location:'Dive Town'},{region:'Hoenn',ability:'Surf',location:'Surf Town'}]},fallback={...ctx,tools:{referencePath:Tools.referencePath}};
 const option=[{ability:'Dive'},{ability:'Surf'}];
 assert.deepEqual(P.acquisitionApproaches(start,{id:'b',region:'Hoenn'},ctx),P.acquisitionApproaches(start,{id:'b',region:'Hoenn'},fallback));
 assert.equal(builds,1);assert.equal(queries,4);
 assert.deepEqual(P.prerequisiteItinerary(start,option,ctx),P.prerequisiteItinerary(start,option,fallback));
 assert.equal(builds,2);assert.ok(queries>4);
 dive.connections=[]; // The next independent review must see the changed return.
 assert.equal(P.prerequisiteItinerary(start,option,ctx).status,'no-complete-source-itinerary');assert.equal(builds,3);
 assert.equal(P.acquisitionApproaches(start,{id:'b',region:'Kanto'},ctx),null);assert.equal(builds,3);
 assert.equal(P.acquisitionApproaches(start,{id:'s',region:'Hoenn'},ctx).status,'same-area-reference');assert.equal(builds,3);
});
