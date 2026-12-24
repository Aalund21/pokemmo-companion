const {test}=require('node:test'),assert=require('node:assert/strict');
const L=require('../v5-locations.js'),A=require('../v5-route-tools.js');
const route={id:'kanto:route-21',region:'Kanto',name:'Route 21',items:[{id:'h',name:'Pearl',kind:'hidden',requires:['Surf']},{id:'a',name:'Gift A',kind:'gift',choiceGroup:'g',requires:[]},{id:'b',name:'Gift B',kind:'gift',choiceGroup:'g',requires:[]},{id:'r',name:'Berry',kind:'item',repeat:'Daily',requires:null}],trainers:[],encounterSectors:[{name:'North',lure:[{species:'Poliwrath',level:38,method:'Surfing'}]}]};
const species=[{id:60,name:'Poliwag',obtainable:true,locations:[{region_name:'Kanto',location_name:'Route 21',location_name_full:'Route 21 North',type:'Surfing',min_level:10,max_level:12,weather:'Rain',season:'Summer',rarity_day:'Common',is_horde_3x:true},{region_name:'Hoenn',location_name:'Route 21',type:'Grass'}]},{id:62,name:'Poliwrath',obtainable:true,locations:[]},{id:1,name:'Bulbasaur',locations:[{region_name:'Kanto',location_name:'Route 210',type:'Grass'}]}];
const checks={[JSON.stringify([route.id,'items','h'])]:true,[JSON.stringify([route.id,'items','a'])]:true};
test('local encounter groups use exact region and base or full area; preserve conditions and source-only lure',()=>{const q=L.areaCollection(route,species,{60:{seen:true}},checks,A);assert.equal(q.pokemon.length,2);assert.equal(q.pokemon.find(p=>p.id===60).rows.length,1);assert.equal(q.pokemon.find(p=>p.id===60).rows[0].conditions[0].value,'Rain');assert.deepEqual(q.pokemon.find(p=>p.id===60).rows[0].hordes,[3]);assert.equal(q.pokemon.find(p=>p.id===62).rows[0].location,'North');assert.equal(q.seen,1);assert.equal(q.ot,0);assert.equal(q.missing,2);});
test('missing imports retain source lure rows without inventing IDs or completion',()=>{const q=L.areaCollection(route,undefined,{},checks,A);assert.equal(q.imported,false);assert.equal(q.pokemon.length,1);assert.equal(q.untracked,1);assert.equal(q.missing,0);assert.equal(q.pokemon[0].id,null);});
test('shared item checks retain alternate and repeatable semantics',()=>{const q=L.areaCollection(route,species,{},checks,A);assert.equal(q.hidden,1);assert.equal(q.hiddenDone,1);assert.equal(q.objectives.itemObjectives,2);assert.equal(q.objectives.itemObjectivesDone,2);assert.equal(q.objectives.repeatable,1);assert.equal(q.objectives.repeatableCollected,0);assert.equal(q.items.find(x=>x.item.id==='b').excluded,true);assert.equal(q.items.find(x=>x.item.id==='r').access.status,'Requirements unknown');assert.deepEqual(L.filterAreaCollection(q,{itemStatus:'remaining'}).items.map(x=>x.item.id),['r']);});
test('missing, seen and OT filters do not use ownership or encounter count as a proxy',()=>{const q=L.areaCollection(route,species,{60:{ot:true}},checks,A);assert.equal(q.seen,1);assert.equal(q.ot,1);assert.deepEqual(L.filterAreaCollection(q,{dex:'missing'}).pokemon.map(x=>x.id),[62]);assert.deepEqual(L.filterAreaCollection(q,{dex:'ot'}).pokemon.map(x=>x.id),[60]);assert.equal(L.filterAreaCollection(q,{method:'Grass'}).pokemon.length,0);});

test('area horde choices filter individual encounter rows without affecting item or completion counts',()=>{
 const rows=[
  {region_name:'Kanto',location_name:'Route 21',type:'Grass',is_horde_5x:true},
  {region_name:'Kanto',location_name:'Route 21',type:'Fishing'},
  {region_name:'Hoenn',location_name:'Route 21',type:'Fishing',is_horde_5x:true},
 ];
 const q=L.areaCollection(route,[{...species[0],locations:[species[0].locations[0],...rows]},...species.slice(1)],{},checks,A);
 const get=(horde,filters={})=>L.filterAreaCollection(q,{horde,...filters});
 assert.deepEqual(get('any').pokemon.map(p=>[p.id,p.rows.map(r=>r.hordes)]),[[60,[[3],[5]]]]);
 assert.deepEqual(get('3').pokemon[0].rows.map(r=>r.method),['Surfing']);
 assert.deepEqual(get('5').pokemon[0].rows.map(r=>r.method),['Grass']);
 assert.equal(get('any',{method:'Fishing'}).pokemon.length,0);
 assert.equal(get('5',{season:'Summer'}).pokemon.length,0);
 assert.equal(get('all').pokemon.length,2);
 assert.deepEqual(get('any').items,get('all').items);
 assert.equal(q.missing,2);
});

test('challenge collection batch reuses assignments and species indexes across areas without retaining progress between readers',()=>{
 const second={id:'hoenn:route-21',region:'Hoenn',name:'Route 21',items:[],trainers:[],encounterSectors:[]};
 const routes=[route,second];let locationReads=0;
 const data=species.map(p=>{const records=p.locations;return {...p,get locations(){locationReads++;return records}}});
 const dex={60:{seen:true}},assignment=L.encounterAssignments(routes,data,[]);
 const expected=routes.map(r=>L.areaCollection(r,data,dex,checks,A,assignment));
 locationReads=0;const collect=L.createAreaCollectionReader(routes,data,[],dex,checks,A),setupReads=locationReads;assert.ok(setupReads>0);
 assert.deepEqual(routes.map(collect),expected);assert.deepEqual(routes.map(collect),expected);assert.equal(locationReads,setupReads);
 const updated=L.createAreaCollectionReader(routes,data,[],{60:{ot:true}},{},A);
 assert.equal(updated(route).hiddenDone,0);assert.equal(updated(second).ot,1);assert.equal(collect(second).ot,0);
 assert.equal(collect(route).hiddenDone,1);
});
test('reported absent items retain prior saved flags but cannot count toward current collection or routes',()=>{
 const archived={id:'old',name:'Pearl',kind:'hidden',requires:[],reportedUnavailable:true,availabilityReviewed:'2026-04',availabilitySource:'https://forums.pokemmo.com/example',availabilityNote:'Reported absent in the April 2026 review.'};
 const r={...route,items:[...route.items,archived]},k=JSON.stringify([r.id,'items',archived.id]),old={...checks,[k]:true},before=JSON.stringify(old);
 const q=L.areaCollection(r,species,{},old,A),normal=L.areaCollection(route,species,{},checks,A);
 assert.deepEqual(q.objectives,normal.objectives);
 assert.equal(q.hidden,normal.hidden);assert.equal(q.hiddenDone,normal.hiddenDone);
 assert.deepEqual(q.items,normal.items);assert.equal(q.historicalItems.length,1);assert.equal(q.historicalItems[0].recorded,true);
 assert.deepEqual(L.routeProgress(r,old),L.routeProgress(route,checks));
 assert.deepEqual(L.collectionReadiness(r,old,A,{byRegion:{Kanto:['Surf']}}),L.collectionReadiness(route,checks,A,{byRegion:{Kanto:['Surf']}}));
 assert.equal(A.completion(r,'items',archived,old).routeAllowed,false);
 assert.equal(A.completion(r,'items',archived,old).done,true);
 assert.deepEqual(A.summary([r],old),A.summary([route],checks));
 assert.deepEqual(A.acquisition([r],'Pearl').map(x=>x.item.id),['h']);
 assert(!A.accessItems([r]).some(x=>x.item.id==='old'));
 assert.throws(()=>A.setCompletion(r,'items','old',old,true),/historical item reference/i);
 assert.equal(A.setCompletion(r,'items','old',old,false)[k],false);
 assert.equal(JSON.stringify(old),before);
});
