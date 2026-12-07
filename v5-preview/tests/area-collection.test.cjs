const {test}=require('node:test'),assert=require('node:assert/strict');
const L=require('../v5-locations.js'),A=require('../v5-route-tools.js');
const route={id:'kanto:route-21',region:'Kanto',name:'Route 21',items:[{id:'h',name:'Pearl',kind:'hidden',requires:['Surf']},{id:'a',name:'Gift A',kind:'gift',choiceGroup:'g',requires:[]},{id:'b',name:'Gift B',kind:'gift',choiceGroup:'g',requires:[]},{id:'r',name:'Berry',kind:'item',repeat:'Daily',requires:null}],trainers:[],encounterSectors:[{name:'North',lure:[{species:'Poliwrath',level:38,method:'Surfing'}]}]};
const species=[{id:60,name:'Poliwag',obtainable:true,locations:[{region_name:'Kanto',location_name:'Route 21',location_name_full:'Route 21 North',type:'Surfing',min_level:10,max_level:12,weather:'Rain',season:'Summer',rarity_day:'Common',is_horde_3x:true},{region_name:'Hoenn',location_name:'Route 21',type:'Grass'}]},{id:62,name:'Poliwrath',obtainable:true,locations:[]},{id:1,name:'Bulbasaur',locations:[{region_name:'Kanto',location_name:'Route 210',type:'Grass'}]}];
const checks={[JSON.stringify([route.id,'items','h'])]:true,[JSON.stringify([route.id,'items','a'])]:true};
test('local encounter groups use exact region and base or full area; preserve conditions and source-only lure',()=>{const q=L.areaCollection(route,species,{60:{seen:true}},checks,A);assert.equal(q.pokemon.length,2);assert.equal(q.pokemon.find(p=>p.id===60).rows.length,1);assert.equal(q.pokemon.find(p=>p.id===60).rows[0].conditions[0].value,'Rain');assert.deepEqual(q.pokemon.find(p=>p.id===60).rows[0].hordes,[3]);assert.equal(q.pokemon.find(p=>p.id===62).rows[0].location,'North');assert.equal(q.seen,1);assert.equal(q.ot,0);assert.equal(q.missing,2);});
test('missing imports retain source lure rows without inventing IDs or completion',()=>{const q=L.areaCollection(route,undefined,{},checks,A);assert.equal(q.imported,false);assert.equal(q.pokemon.length,1);assert.equal(q.untracked,1);assert.equal(q.missing,0);assert.equal(q.pokemon[0].id,null);});
test('shared item checks retain alternate and repeatable semantics',()=>{const q=L.areaCollection(route,species,{},checks,A);assert.equal(q.hidden,1);assert.equal(q.hiddenDone,1);assert.equal(q.objectives.itemObjectives,3);assert.equal(q.objectives.itemObjectivesDone,2);assert.equal(q.items.find(x=>x.item.id==='b').excluded,true);assert.equal(q.items.find(x=>x.item.id==='r').access.status,'Requirements unknown');assert.deepEqual(L.filterAreaCollection(q,{itemStatus:'remaining'}).items.map(x=>x.item.id),['r']);});
test('missing, seen and OT filters do not use ownership or encounter count as a proxy',()=>{const q=L.areaCollection(route,species,{60:{ot:true}},checks,A);assert.equal(q.seen,1);assert.equal(q.ot,1);assert.deepEqual(L.filterAreaCollection(q,{dex:'missing'}).pokemon.map(x=>x.id),[62]);assert.deepEqual(L.filterAreaCollection(q,{dex:'ot'}).pokemon.map(x=>x.id),[60]);assert.equal(L.filterAreaCollection(q,{method:'Grass'}).pokemon.length,0);});


test('any documented horde preserves only matching encounter rows and combines with other filters',()=>{
 const row=(method,hordes,season=null)=>({method,hordes,season,conditions:[]});
 const q={items:[],pokemon:[
  {id:1,name:'Mixed',seen:false,ot:false,rows:[row('Grass',[]),row('Grass',[3],'Summer'),row('Surfing',[5],'Winter')]},
  {id:2,name:'Single',seen:false,ot:false,rows:[row('Grass',[])]},
  {id:3,name:'Both',seen:true,ot:true,rows:[row('Grass',[3,5],'Summer')]},
  {id:4,name:'Unknown',seen:false,ot:false,rows:[{method:'Grass',conditions:[]}]}
 ]};
 const any=L.filterAreaCollection(q,{horde:'any'});
 assert.deepEqual(any.pokemon.map(p=>p.id),[1,3]);
 assert.deepEqual(any.pokemon[0].rows.map(r=>r.hordes),[[3],[5]]);
 assert.deepEqual(L.filterAreaCollection(q,{horde:'any',method:'Grass',season:'Summer',dex:'missing'}).pokemon.map(p=>p.id),[1]);
 assert.deepEqual(L.filterAreaCollection(q,{horde:'5'}).pokemon[0].rows.map(r=>r.hordes),[[5]]);
 assert.deepEqual(L.filterAreaCollection(q,{horde:'3'}).pokemon[0].rows.map(r=>r.hordes),[[3]]);
 assert.equal(L.filterAreaCollection(q,{horde:'all'}).pokemon.length,4);
 assert.equal(q.pokemon[0].rows.length,3);
});
