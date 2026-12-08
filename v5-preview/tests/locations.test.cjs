const test=require('node:test');const A=require('../v5-locations.js');
function tests(A){const p={id:1,name:'Test'},q={id:2,name:'Other',obtainable:false},key=JSON.stringify(['Test','Route Z']),idx={places:new Map([[key,[{species:p,record:{type:'Grass',season:'Any',is_horde_3x:true}},{species:p,record:{type:'Grass',season:'Winter'}},{species:q,record:{type:'Surf',season:'Any'}}]],[JSON.stringify(['Else','Route Z']),[{species:p,record:{type:'Grass'}}]]])},r={id:'test',items:[{id:'a'},{id:'b'}],trainers:[{id:'c'}]},ok=x=>{if(!x)throw Error('Assertion failed')};ok(A.browse(idx).length===2);ok(A.browse(idx,{region:'Test'})[0].species===2);ok(A.encounters(idx,key).length===3);ok(A.encounters(idx,key,{method:'Surf'})[0].species.id===2);ok(A.encounters(idx,key,{horde:'3'}).length===1);ok(A.encounters(idx,key,{season:'Winter'}).length===1);ok(A.encounters(idx,key,{query:'missing'}).length===0);const k=A.checkKey(r,'items','a');ok(A.routeProgress(r,{[k]:true}).items.done===1);ok(A.routeProgress(r,{[k]:true}).trainers.done===0);let bad=false;try{A.checkKey(r,'items','bad')}catch{bad=true}ok(bad);return 10}
test('location filters and independent route checkpoints',()=>tests(A));

const assert=require('node:assert/strict');
test('encounter assignment indexes preserve duplicate, stale, region and source-order semantics',()=>{
 const key=(region,base,full='')=>JSON.stringify([region.toLowerCase(),base.toLowerCase(),full.toLowerCase()]);
 const location=(region_name,location_name)=>({region_name,location_name,type:'Grass'});
 const routes=[{id:'a',region:'Kanto',name:'Route 1'},{id:'b',region:'Kanto',name:'Route 1'},{id:'c',region:'Unova',name:'Route 1'},{id:'d',region:'Unova',name:'Route 2'},{id:'d',region:'Kanto',name:'Route 2'},{id:'e',region:'Kanto',name:'Route 3'}];
 const k1=key('Kanto','Route 1'),k2=key('Kanto','Route 2'),k3=key('Kanto','Route 3'),ku=key('Unova','Route 1'),missing=key('Kanto','Removed');
 const species=[{id:1,locations:[location('Kanto','Route 1'),location('Kanto','Route 2'),location('Kanto','Route 3'),location('Unova','Route 1')]},{id:2,locations:[location('Kanto','Route 2')]}];
 const link=(key,routeId,confirmed=true,evidence='Synthetic evidence')=>({key,routeId,confirmed,evidence});
 const links=[link(k1,'b'),link(k2,'d'),link(k3,'e'),link(k3,'e'),link(ku,'a'),link(missing,'a'),link(missing,'a')];
 const out=A.encounterAssignments(routes,species,links);
 assert.deepEqual([...out.byKey],[[k1,'b'],[k2,'d']]);
 assert.deepEqual(out.stale,[k3,ku,missing]);
 assert.deepEqual([...out.byRoute.get('d').keys()],[1,2]);
 assert.equal(out.byRoute.get('b').get(1)[0],species[0].locations[0]);
 const automatic=A.encounterAssignments(routes,species,[]);
 assert.equal(automatic.byKey.has(k1),false);
 assert.equal(automatic.byKey.get(k3),'e');
 assert.equal(automatic.byKey.get(ku),'c');
 assert.deepEqual(automatic.stale,[]);
 const rejected=A.encounterAssignments(routes,species,[link(k3,'e',false),link(ku,'c',true,' ')]);
 assert.deepEqual(rejected.stale,[k3,ku]);
 assert.equal(rejected.byKey.has(k3),false);
 assert.equal(rejected.byKey.has(ku),false);
});
test('encounter assignment link key reads grow with links rather than audit rows times links',()=>{
 const count=200,routes=[],species=[{id:1,locations:[]}],links=[];let reads=0;
 for(let i=0;i<count;i++){const name='Synthetic '+i,key=JSON.stringify(['unova',name.toLowerCase(),'']);routes.push({id:'r'+i,region:'Unova',name});species[0].locations.push({region_name:'Unova',location_name:name,type:'Grass'});links.push({get key(){reads++;return key},routeId:'r'+i,confirmed:true,evidence:'Synthetic'});}
 const result=A.encounterAssignments(routes,species,links);
 assert.equal(result.byKey.size,count);assert.equal(result.byRoute.size,count);assert.deepEqual(result.stale,[]);
 assert.ok(reads<=count*3,'at most 3 key reads per link, got '+reads);
});

test('area collection filtering evaluates each candidate encounter once and preserves personal and item filters',()=>{
 let reads=0;
 const grass={get method(){reads++;return 'Grass'},season:'Summer',hordes:[5],conditions:[{key:'weather',value:'Rain'}]};
 const surf={get method(){reads++;return 'Surf'},season:'Summer',hordes:[3],conditions:[]};
 const winter={get method(){reads++;return 'Grass'},season:'Winter',hordes:[5],conditions:[{key:'weather',value:'Rain'}]};
 const q={pokemon:[{id:1,name:'Sample One',seen:true,ot:false,rows:[grass,surf,winter]},{id:2,name:'Sample Two',seen:true,ot:true,rows:[grass]},{id:null,name:'Sample Unknown',seen:false,ot:false,rows:[grass]}],
 items:[{item:{id:'a',kind:'hidden',floor:'2F'},done:false,excluded:false},{item:{id:'b',kind:'hidden',floor:'2F'},done:true},{item:{id:'c',kind:'hidden'},done:false},{item:{id:'d',kind:'gift',floor:'2F'},done:false}]};
 const options={dex:'missing',query:'  SAMPLE  ',method:'Grass',season:'Summer',horde:'5',condition:'weather',items:'hidden',itemStatus:'remaining',itemFloor:'2F',itemAccess:'met',readiness:{rows:[{item:{id:'a'},status:'met'}]}};
 // Method filter reads each of three rows once. The sole passing row is also
 // inspected by encounterTags for the weather condition (one additional read).
 const result=A.filterAreaCollection(q,options);
 assert.equal(reads,4);
 reads=0;
 assert.deepEqual(A.filterAreaCollection(q,{...options,condition:'all'}).pokemon.map(p=>p.id),[1]);
 assert.equal(reads,3);
 assert.deepEqual(result.pokemon.map(p=>p.id),[1]);assert.deepEqual(result.pokemon[0].rows,[grass]);
 assert.notEqual(result.pokemon[0],q.pokemon[0]);assert.notEqual(result.pokemon[0].rows,q.pokemon[0].rows);
 assert.deepEqual(result.items.map(x=>x.item.id),['a']);
 assert.deepEqual(A.filterAreaCollection(q,{dex:'ot'}).pokemon.map(p=>p.id),[2]);
 assert.deepEqual(A.filterAreaCollection(q,{dex:'unknown'}).pokemon.map(p=>p.id),[null]);
 assert.deepEqual(A.filterAreaCollection(q,{dex:'unseen'}).pokemon,[]);
 assert.deepEqual(A.filterAreaCollection(q,{query:'   '}).pokemon.map(p=>p.id),[1,2,null]);
 assert.deepEqual(A.filterAreaCollection(q,{itemFloor:'@unknown'}).items.map(x=>x.item.id),['c']);
 assert.equal(q.pokemon[0].rows.length,3);
});
