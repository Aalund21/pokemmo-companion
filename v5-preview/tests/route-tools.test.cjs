const test=require('node:test');const A=require('../v5-route-tools.js');
function tests(A){let r={id:'z',region:'R',name:'N',source:{url:'x',licenseUrl:'y'},items:[{id:'a',name:'Poké Ball',quantity:1},{id:'b',name:'Potion',quantity:null}],trainers:[{id:'t',name:'Test',listedReward:0}]};let ok=x=>{if(!x)throw Error('Assertion failed')};ok(A.validate([r]).length===1);ok(A.acquisition([r],'Poke Ball').length===1);ok(A.acquisition([r],'Poké').length===0);ok(A.summary([r],{[JSON.stringify(['z','items','a'])]:true}).itemsDone===1);ok(A.summary([r],{}).trainersDone===0);let bad=false;try{A.validate([r,r])}catch{bad=true}ok(bad);return 6}
test('route identity, acquisition matching and independent progress',()=>tests(A));

test('bundled route records retain unique IDs and new story rewards separately from rematches',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 A.validate(routes);
 const acc=routes.find(r=>r.id==='unova:accumula-town'),city=routes.find(r=>r.id==='unova:striaton-city');
 assert.equal(acc.items.length,1);assert.equal(acc.trainers[0].listedReward,380);assert.equal(acc.trainers[0].rematchListed,false);
 assert.equal(city.items.length,12);assert.equal(city.items.find(x=>x.name==='Oran Berry').quantity,3);assert.equal(city.items.find(x=>x.name==='Zinc').requires[0],'Surf');assert.equal(city.trainers[0].teamVariants.length,3);assert.equal(city.trainers[0].rematchListed,false);
 assert.equal(city.map.coordinates,null);assert.equal(A.summary(routes,{}).trainersDone,0);
});

test('source-listed regional chains preserve direction, missing destinations and field requirements',()=>{
 const assert=require('node:assert/strict'),route=(id,name,connections,region='Unova')=>({id,name,region,connections,source:{url:'https://example.com'}}),r=[route('a','A',[{name:'B',direction:'north',requires:['Surf']},{name:'Gap',direction:'west',requires:[]}]),route('b','B',[{name:'C',direction:'east',requires:[]}]),route('c','C',[]),route('other','Gap',[],'Kanto')];
 const g=A.connections(r);assert.equal(g.edges.length,3);assert.equal(g.missing.length,1);assert.equal(g.missing[0].name,'Gap');
 const chain=A.referencePath(r,'a','c');assert.equal(chain.steps.length,2);assert.deepEqual(chain.required,['Surf']);assert.equal(chain.steps[0].direction,'north');assert.equal(A.referencePath(r,'c','a').status,'No sourced chain');assert.equal(A.referencePath(r,'a','c',{available:[]}).status,'No sourced chain');assert.equal(A.referencePath(r,'a','c',{available:['Surf']}).status,'Source-listed chain');assert.equal(A.referencePath(r,'a','a').steps.length,0);
 const ambiguous=[...r,route('b2','B',[])];assert.equal(A.connections(ambiguous).edges[0].status,'Ambiguous destination');assert.equal(A.referencePath(ambiguous,'a','c').status,'No sourced chain');
});

test('explicit map checkpoint links preserve identity and never infer completion',()=>{
 const assert=require('node:assert/strict'),r={id:'r',region:'Unova',name:'Route 1',items:[{id:'a',name:'Potion',kind:'item'},{id:'b',name:'Potion',kind:'hidden'}],trainers:[{id:'t',name:'Trainer'}]},m={id:'m',region:'Unova',title:'Route 1',markers:[{kind:'Item',label:'Potion'},{kind:'Item',label:'Potion'},{kind:'Hidden item',label:'Potion'}]},key=JSON.stringify(['r','items','a']),hidden=JSON.stringify(['r','items','b']);
 assert.equal(A.checkpoint([r],key).entry.id,'a');assert.equal(A.checkpoint([r],'bad'),null);assert.equal(A.markerOptions([r],m,m.markers[0]).length,1);
 const linked=A.linkMarker([r],[m],'m',0,key);assert.equal(linked.routeCheckpoint,key);assert.equal(linked.collected,undefined);m.markers[0]=linked;
 assert.throws(()=>A.linkMarker([r],[m],'m',1,key),/already linked/);assert.throws(()=>A.linkMarker([r],[m],'m',1,hidden),/compatible/);
 assert.equal(A.mappedObjectives([r],[m],{})[0].done,false);assert.equal(A.mappedObjectives([r],[m],{[key]:true})[0].done,true);assert.equal(A.mappedObjectives([],[m],{[key]:true})[0].valid,false);
 assert.equal(A.linkMarker([r],[m],'m',0,'').routeCheckpoint,undefined);
});

test('objective coverage distinguishes missing, completed, reviewed and duplicate map links',()=>{
 const assert=require('node:assert/strict'),T=require('../v5-tile-path.js'),r={id:'r',region:'Unova',name:'Route',items:[{id:'a',name:'Potion',kind:'item'},{id:'b',name:'Stone',kind:'item'},{id:'c',name:'Ball',kind:'item'}],trainers:[]},key=id=>JSON.stringify(['r','items',id]);let g=T.create(2,2);g=T.edit(g,{col:0,row:0},'walk');const m={id:'m',region:'Unova',title:'Route',tileGrid:g,markers:[{kind:'Item',label:'Potion',x:.1,y:.1,routeCheckpoint:key('a')},{kind:'Item',label:'Stone',x:.9,y:.9,routeCheckpoint:key('b')}]};
 let q=A.objectiveCoverage([r],[m],{[key('c')]:true},T);assert.equal(q.regions[0].reviewed,1);assert.equal(q.regions[0].needsReview,1);assert.equal(q.regions[0].unmapped,1);assert.equal(q.regions[0].completed,1);assert.equal(q.rows[2].done,true);assert.equal(q.rows[2].status,'Not mapped');
 m.markers.push({...m.markers[0]});q=A.objectiveCoverage([r],[m],{[key('a')]:true},T);assert.equal(q.invalidLinks.length,2);assert.equal(q.rows[0].status,'Conflicting or invalid link');assert.equal(q.regions[0].reviewed,0);assert.equal(A.mappedObjectives([r],[m],{[key('a')]:true})[0].done,false);
});

test('cross-region walkthrough records cover all five regions and preserve distinct regional route identities',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 assert.equal(new Set(routes.map(r=>r.region)).size,5);
 const ids=['kanto:pallet-town','johto:new-bark-town','hoenn:littleroot-town','sinnoh:sandgem-town'],newRows=ids.map(id=>routes.find(r=>r.id===id));assert.equal(newRows.reduce((n,r)=>n+r.items.length,0),17);assert.equal(newRows.reduce((n,r)=>n+r.connections.length,0),8);
 assert.equal(newRows[0].trainers[0].teamVariants.length,3);assert.equal(newRows[1].items.find(x=>x.kind==='hidden').name,'Potion');assert.equal(newRows[2].items.find(x=>x.name==='Poké Ball').quantity,5);assert.equal(newRows[3].items.find(x=>x.name==='TM - Return').kind,'gift');
 for(const r of newRows){assert.equal(r.map.coordinates,null);const file=JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'));assert.equal(JSON.stringify(r),JSON.stringify(file))}
 const g=A.connections(routes);assert.equal(g.edges.find(x=>x.from==='kanto:pallet-town'&&x.name==='Route 1').to,'kanto:route-1');assert.notEqual(g.edges.find(x=>x.from==='kanto:pallet-town'&&x.name==='Route 1').to,'unova:route-1');
});

test('additional early-area data connects region-specific routes, documents shortcuts and keeps unknown trainers unresolved',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 const ids=['kanto:route-1','kanto:viridian-city','johto:route-29','hoenn:route-101','hoenn:oldale-town','sinnoh:jubilife-city'],added=ids.map(id=>routes.find(x=>x.id===id));
 assert.equal(added.reduce((n,r)=>n+r.items.length,0),22);assert.equal(added[1].items.filter(x=>x.id==='oak-parcel').length,1);assert.equal(added.reduce((n,r)=>n+r.items.filter(x=>x.id!=='oak-parcel').length,0),21);assert.equal(added.reduce((n,r)=>n+r.connections.length,0),18);assert.equal(added[1].connections.filter(c=>c.name==='Viridian Gym').length,1);assert.equal(added.reduce((n,r)=>n+r.trainers.length,0),7);
 assert.equal(A.referencePath(routes,'kanto:pallet-town','kanto:viridian-city').steps.length,2);assert.equal(A.referencePath(routes,'hoenn:littleroot-town','hoenn:oldale-town').steps.length,2);
 assert.equal(added[2].items.find(x=>x.repeat==='Daily').name,'Grn Apricorn');assert.equal(added[5].trainers.filter(t=>t.rematchListed).length,2);assert.equal(added[5].trainers.every(t=>t.team.every(p=>p.species===null)),true);assert.equal(added[1].items.find(x=>x.id==='dream-eater').alternativeRequires.length,2);
 for(const r of added){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}
});

test('item field access supports AND and OR requirements without inferring story access',()=>{
 const assert=require('node:assert/strict'),entry={requires:['Itemfinder'],alternativeRequires:[['Cut'],['Surf','Dive']]};
 assert.equal(A.requirementStatus(entry,null).status,'Not evaluated');
 assert.equal(A.requirementStatus(entry,['Itemfinder','Cut']).status,'Listed field access met');
 assert.equal(A.requirementStatus(entry,['Itemfinder','Surf']).status,'Listed field access missing');
 assert.deepEqual(A.requirementStatus(entry,['Itemfinder','Surf']).missing,[['Cut'],['Dive']]);
 assert.equal(A.requirementStatus(entry,['Cut']).status,'Listed field access missing');
 assert.equal(A.requirementStatus(entry,['Itemfinder','Surf','Dive']).status,'Listed field access met');
 assert.equal(A.requirementStatus({requires:[]},[]).status,'Listed field access met');
 assert.equal(A.requirementStatus({},[]).status,'Requirements unknown');
 assert.equal(A.requirementStatus({requires:[],alternativeRequires:[[]]},[]).status,'Requirements unknown');
 const r={id:'r',region:'Kanto',name:'Town',items:[{id:'a',name:'Stone',location:'West',...entry},{id:'b',name:'Berry',requires:[],repeat:'Daily'}]};
 assert.equal(A.accessItems([r],[],{filter:'repeatable'})[0].item.id,'b');
 assert.equal(A.accessItems([r],[],{filter:'missing'}).length,1);
 assert.equal(A.accessItems([r],[],{query:'West'}).length,1);
 assert.equal(A.accessItems([r],[],{region:'Hoenn'}).length,0);
});

test('connecting route records close verified regional gaps and preserve initial versus rematch rewards',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 const ids=['hoenn:route-102','hoenn:petalburg-city','sinnoh:route-202'],rows=ids.map(id=>routes.find(r=>r.id===id));assert.equal(rows.reduce((n,r)=>n+r.items.length,0),8);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),15);
 assert.equal(A.referencePath(routes,'hoenn:oldale-town','hoenn:petalburg-city').steps.length,2);assert.equal(A.referencePath(routes,'sinnoh:sandgem-town','sinnoh:jubilife-city').steps.length,2);
 const calvin=rows[0].trainers[0];assert.equal(calvin.listedReward,80);assert.equal(calvin.rematchStages.length,3);assert.equal(calvin.rematchStages[2].listedReward,656);assert.equal(calvin.rematchStages[2].team.length,4);assert.equal(rows[1].items.filter(x=>x.requires.includes('Surf')).length,3);assert.equal(rows[2].items[0].quantity,5);
 for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}
});

test('additional routes preserve regional identity, sourced battle variants and cached-source limitations',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 const ids=['kanto:route-2','hoenn:route-104','sinnoh:route-203','unova:route-2'],rows=ids.map(id=>routes.find(r=>r.id===id));
 assert.equal(rows.reduce((n,r)=>n+r.items.length,0),26);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),17);assert.equal(rows[1].trainers.flatMap(t=>t.rematchStages||[]).length,9);
 assert.equal(A.referencePath(routes,'unova:route-1','unova:striaton-city').steps.length,3);
 assert.equal(A.referencePath(routes,'kanto:viridian-city','kanto:route-2').steps[0].to,'kanto:route-2');
 assert.equal(rows[3].source.revision,rows[3].source.url);assert.equal(rows[2].trainers.find(t=>t.name==='Rival Barry').teamVariants.length,3);
 assert.equal(A.requirementStatus(rows[1].items.find(x=>x.id==='pond-potion'),['Surf']).status,'Listed field access met');
 for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}
});

test('forest and cave references preserve distinct exits and unresolved gift access',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 const ids=['johto:route-30','kanto:viridian-forest','hoenn:petalburg-woods','sinnoh:oreburgh-gate'],rows=ids.map(id=>routes.find(r=>r.id===id));
 assert.equal(rows.reduce((n,r)=>n+r.items.length,0),31);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),14);assert.equal(rows.flatMap(r=>r.trainers).flatMap(t=>t.rematchStages||[]).length,11);
 assert.equal(rows[0].trainers[0].rematchStages[0].team[0].level,100);assert.equal(rows[1].connections.length,2);assert.notEqual(rows[1].connections[0].direction,rows[1].connections[1].direction);
 assert.equal(rows[3].items.find(x=>x.id==='rock-smash').floor,'1F');assert.equal(A.requirementStatus(rows[3].items.find(x=>x.id==='rock-smash'),[]).status,'Listed field access met');assert.match(rows[3].items.find(x=>x.id==='rock-smash').note,/Earlier wiki table listed B1F/);assert.equal(A.requirementStatus(rows[3].items.find(x=>x.id==='focus-punch'),['Rock Smash','Surf']).status,'Listed field access missing');assert.equal(A.referencePath(routes,'sinnoh:jubilife-city','sinnoh:oreburgh-gate').steps.length,2);
 for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}
});

test('rematch stage selection never borrows initial battle species or starter variants',()=>{
 const assert=require('node:assert/strict'),trainer={id:'t',name:'Joey',listedReward:80,rematchListed:true,team:[{species:'Known',level:5}],teamVariants:[{starter:'A',species:['Known']}],rematchStages:[{stage:'Eight badges',team:[{species:null,level:100}],listedReward:1600}]},r={id:'r',name:'Route 30',region:'Johto',trainers:[trainer]};
 const stages=A.battleStages(trainer);assert.equal(stages.length,2);assert.equal(stages[0].listedReward,80);
 const b=A.selectBattleStage(trainer,'rematch:Eight badges');assert.equal(b.team[0].level,100);assert.equal(b.team[0].species,null);assert.equal(b.teamVariants.length,0);assert.equal(b.listedReward,1600);assert.equal(trainer.listedReward,80);
 assert.throws(()=>A.selectBattleStage(trainer,'rematch:Other'));assert.throws(()=>A.battleStages({...trainer,rematchStages:[...trainer.rematchStages,...trainer.rematchStages]}));
 assert.equal(A.trainerReferences([r],{filter:'stages',stage:'rematch:Eight badges'})[0].stages.length,1);assert.equal(A.trainerReferences([r],{region:'Kanto'}).length,0);assert.equal(A.trainerReferences([r],{query:'Route 30'}).length,1);assert.equal(A.trainerReferences([r],{filter:'unknown'}).length,0);
});

test('new city and Johto references close additional routes without inferring conflicting acquisition details',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 const ids=['johto:route-31','kanto:pewter-city','sinnoh:oreburgh-city'],rows=ids.map(id=>routes.find(r=>r.id===id));
 assert.equal(rows.reduce((n,r)=>n+r.items.length,0),20);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),7);
 assert.equal(A.referencePath(routes,'johto:route-30','johto:route-31').steps.length,1);assert.equal(A.referencePath(routes,'kanto:viridian-city','kanto:pewter-city').steps.length,2);assert.equal(A.referencePath(routes,'sinnoh:jubilife-city','sinnoh:oreburgh-city').steps.length,3);
 assert.equal(rows[0].trainers[0].rematchStages[0].listedReward,624);assert.equal(rows[0].items.find(x=>x.repeat==='Daily').name,'Blk Apricorn');assert.equal(A.requirementStatus(rows[1].items.find(x=>x.id==='museum-seismic'),['Cut']).status,'Requirements unknown');assert.equal(rows[2].items.filter(x=>x.kind==='hidden').length,2);
 for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}
});

test('Violet, Rustboro and Dreamyard preserve floor and source restrictions',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 const rows=['johto:violet-city','hoenn:rustboro-city','unova:dreamyard'].map(id=>routes.find(r=>r.id===id));
 assert.equal(rows.reduce((n,r)=>n+r.items.length,0),30);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),19);assert.equal(rows[2].items.filter(i=>i.id==='early-monkey-gift').length,1);
 assert.equal(A.referencePath(routes,'johto:route-31','johto:violet-city').steps.length,1);
 assert.equal(A.referencePath(routes,'hoenn:route-104','hoenn:rustboro-city').steps.length,1);
 assert.equal(A.referencePath(routes,'unova:striaton-city','unova:dreamyard').steps.length,1);
 assert.equal(rows[2].connections.length,1);assert.equal(rows[2].items.filter(x=>x.floor==='B1F').length,4);assert.equal(rows[2].trainers.filter(x=>x.floor==='B1F').length,7);
 assert.equal(A.requirementStatus(rows[0].items[0],[]).status,'Listed field access missing');assert.equal(rows[1].trainers[0].teamVariants.length,3);
 for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}
});

test('known split areas flag intermediate forest crossings and strict review excludes unverified shortcuts',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 let q=A.referencePath(routes,'hoenn:petalburg-city','hoenn:rustboro-city');assert.equal(q.throughWarnings.length,1);assert.equal(q.throughWarnings[0].via,'Petalburg Woods');const strict=A.referencePath(routes,'hoenn:petalburg-city','hoenn:rustboro-city',{avoidUnreviewedThrough:true});assert.equal(strict.status,'No sourced chain');assert.equal(strict.throughWarnings.length,0);assert.equal(strict.steps.length,0); // The former inland detour crosses the now-reviewed Route 103 water gate; strict mode excludes through-review crossings.
 const priorCoverage=routes.map(r=>r.id==='hoenn:route-103'?{...r,throughReview:[]}:r),historical=A.referencePath(priorCoverage,'hoenn:petalburg-city','hoenn:rustboro-city',{avoidUnreviewedThrough:true});assert.equal(historical.status,'Source-listed chain');assert.equal(historical.throughWarnings.length,0);assert.ok(historical.steps.length>q.steps.length);assert.ok(!historical.steps.some(e=>e.to==='hoenn:route-104'));assert.ok(historical.steps.some(e=>e.to==='hoenn:fiery-path'));assert.ok(historical.steps.some(e=>e.to==='hoenn:route-103'));const directOnly=routes.filter(r=>['hoenn:petalburg-city','hoenn:route-104','hoenn:rustboro-city'].includes(r.id));assert.equal(A.referencePath(directOnly,'hoenn:petalburg-city','hoenn:rustboro-city',{avoidUnreviewedThrough:true}).status,'No sourced chain');
 q=A.referencePath(routes,'kanto:viridian-city','kanto:pewter-city');assert.equal(q.throughWarnings[0].via,'Viridian Forest');assert.equal(q.throughWarnings[0].requires[0],'Cut');
 assert.equal(A.referencePath(routes,'kanto:route-2','kanto:pewter-city').throughWarnings.length,0);
 assert.equal(A.referencePath(routes,'hoenn:rustboro-city','hoenn:petalburg-city').throughWarnings.length,1);
});

// Historical identities from #206; new sourced references may grow independently.
const LEGACY_COVERAGE={"mine":[{"id":"sinnoh:oreburgh-mine","items":["rope","ball","potion"],"trainers":["npc:sinnoh:oreburgh-mine:mason","npc:sinnoh:oreburgh-mine:colin"]},{"id":"hoenn:route-116","items":["glasses","hp-up","leppa","repeat-ball","repel","sitrus","super","hidden-super"],"trainers":["npc:hoenn:route-116:joey","npc:hoenn:route-116:jose","npc:hoenn:route-116:karen","npc:hoenn:route-116:johnson","npc:hoenn:route-116:clark","npc:hoenn:route-116:devan","npc:hoenn:route-116:janice","npc:hoenn:route-116:jerry","npc:hoenn:route-116:sarah","npc:hoenn:route-116:dawson"]},{"id":"hoenn:rusturf-tunnel","items":["goods","strength","ether","ball"],"trainers":[]},{"id":"sinnoh:route-207","items":["dowsing","seeker","nw-ball","ne-ball","revive","super","great","candy","hidden-revive","timer","iron"],"trainers":["npc:sinnoh:route-207:anthony","npc:sinnoh:route-207:lauren","npc:sinnoh:route-207:justin","npc:sinnoh:route-207:austin","npc:sinnoh:route-207:kevin","npc:sinnoh:route-207:helen"]},{"id":"hoenn:route-103","items":["pp-up","potion"],"trainers":["npc:hoenn:route-103:rival","npc:hoenn:route-103:pete","npc:hoenn:route-103:isabelle","npc:hoenn:route-103:daisy","npc:hoenn:route-103:rhett","npc:hoenn:route-103:marcos","npc:hoenn:route-103:twins","npc:hoenn:route-103:miguel","npc:hoenn:route-103:andrew"]}],"regional":[{"id":"unova:route-6","items":["super","elixir","leaf-ground","leaf-reward","shiny","bug-buzz","silk","mushroom-lab","mushroom-cave"],"trainers":["npc:unova:route-6:scientist-william","npc:unova:route-6:pok-mon-ranger-shanti","npc:unova:route-6:parasol-lady-nicole","npc:unova:route-6:scientist-ron","npc:unova:route-6:scientist-maria","npc:unova:route-6:parasol-lady-tihana","npc:unova:route-6:pok-mon-ranger-richard"]},{"id":"johto:cherrygrove-city","items":["shoes","map-card","mystic","nugget-pond","nugget-cliff"],"trainers":[]},{"id":"hoenn:slateport-city","items":["scale","tooth","effort","full-heal","powder-jar","soothe","swagger","thief","torment"],"trainers":["npc:hoenn:slateport-city:grunt-1","npc:hoenn:slateport-city:grunt-2"]},{"id":"kanto:mt-moon","items":["parlyz","tiny-first","big-first","tiny-west","silk","potion","rare","rope","tiny-second","assurance","ether","moon-ground","big-third","revive","moon-hidden","dome","helix","antidote","tiny-exit"],"trainers":["npc:kanto:mt-moon:bug-catcher-kent","npc:kanto:mt-moon:lass-iris","npc:kanto:mt-moon:super-nerd-jovan","npc:kanto:mt-moon:bug-catcher-robby","npc:kanto:mt-moon:lass-miriam","npc:kanto:mt-moon:youngster-josh","npc:kanto:mt-moon:hiker-marcos","npc:kanto:mt-moon:grunt-1","npc:kanto:mt-moon:grunt-2","npc:kanto:mt-moon:grunt-3","npc:kanto:mt-moon:grunt-4","npc:kanto:mt-moon:super-nerd-miguel"]},{"id":"unova:celestial-tower","items":[],"trainers":[]},{"id":"sinnoh:floaroma-town","items":["sprayduck"],"trainers":[]},{"id":"sinnoh:ravaged-path","items":[],"trainers":[]}],"seasonal":[{"id":"kanto:cerulean-city","items":["bicycle","powder","rare","dig","softboiled","water-pulse"],"trainers":["npc:kanto:cerulean-city:team-rocket-grunt"]},{"id":"hoenn:route-117","items":["dawn","repel","revive"],"trainers":["npc:hoenn:route-117:triathlete-dylan","npc:hoenn:route-117:sr-and-jr-anna-meg","npc:hoenn:route-117:pok-mon-breeder-isaac","npc:hoenn:route-117:triathlete-maria","npc:hoenn:route-117:bug-maniac-derek","npc:hoenn:route-117:psychic-brandi","npc:hoenn:route-117:triathlete-melina","npc:hoenn:route-117:battle-girl-aisha","npc:hoenn:route-117:breeder-lydia"]},{"id":"sinnoh:route-205","items":["x-spdef","heal-ball","stardust","repel-s","super-s","cheri","pecha","oran","super-n","guard","repel-n"],"trainers":["npc:sinnoh:route-205:camper-jacob","npc:sinnoh:route-205:hiker-daniel","npc:sinnoh:route-205:aroma-lady-elizabeth","npc:sinnoh:route-205:camper-zackary","npc:sinnoh:route-205:picnicker-siena","npc:sinnoh:route-205:hiker-nicholas","npc:sinnoh:route-205:battle-girl-kelsey","npc:sinnoh:route-205:picnicker-karina","npc:sinnoh:route-205:fisherman-joseph","npc:sinnoh:route-205:fisherman-andrew","npc:sinnoh:route-205:fisherman-zachary"]},{"id":"unova:twist-mountain","items":["ultra","surf","revive","revive-west","full-heal","super","stardust-east","stardust-main","moon","hyper","ether","nugget","ether-hidden","pp-up","great","protein","flash-cannon","substitute","metal","iron","rare"],"trainers":["npc:unova:twist-mountain:hiker-terrell","npc:unova:twist-mountain:hiker-darrell","npc:unova:twist-mountain:ace-trainer-caroll","npc:unova:twist-mountain:battle-girl-sharon","npc:unova:twist-mountain:worker-brand","npc:unova:twist-mountain:worker-heath","npc:unova:twist-mountain:worker-rob","npc:unova:twist-mountain:worker-cairn","npc:unova:twist-mountain:doctor-hank","npc:unova:twist-mountain:hiker-neil","npc:unova:twist-mountain:black-belt-teppei","npc:unova:twist-mountain:worker-rich","npc:unova:twist-mountain:ace-trainer-jordan","npc:unova:twist-mountain:rival-cheren"]},{"id":"johto:national-park","items":[],"trainers":[]}],"landmarks":[{"id":"sinnoh:mt-coronet","items":["1f-1-energypowder-1","1f-1-revive-2","1f-1-stardust-3","1f-1-dawn-stone-4","1f-1-protein-5","1f-2-green-shard-1","1f-2-rare-candy-2","1f-2-green-shard-3","1f-2-max-potion-4","1f-2-stardust-5","1f-2-heal-powder-6","2f-max-repel-1","2f-red-shard-2","2f-escape-rope-3","2f-tm-rock-slide-4","2f-max-revive-5","2f-black-flute-6","3f-super-repel-1","3f-max-repel-2","snowy-exterior-star-piece-1","snowy-exterior-star-piece-2","snowy-exterior-max-potion-3","snowy-exterior-energy-root-4","snowy-exterior-energy-root-5","snowy-exterior-blue-shard-6","snowy-exterior-revival-herb-7","4f-1-yellow-shard-1","4f-1-heal-powder-2","4f-1-stardust-3","4f-1-sun-stone-4","4f-1-full-heal-5","4f-1-ultra-ball-6","4f-1-max-revive-7","4f-2-stone-plate-1","4f-2-adamant-orb-2","4f-2-lustrous-orb-3","4f-3-max-elixir-1","5f-full-restore-1","5f-rare-candy-2","upper-1f-1-energypowder-1","upper-1f-1-ice-heal-2","upper-1f-1-stardust-3","upper-1f-1-star-piece-4","upper-1f-1-escape-rope-5","upper-1f-1-tm-rock-polish-6","upper-1f-1-rare-candy-7","upper-1f-1-red-shard-8","upper-1f-1-tm-dragon-claw-9","upper-1f-1-nugget-10","b1f-ultra-ball-1","b1f-green-shard-2","b1f-soft-sand-3","b1f-blue-shard-4","b1f-light-clay-5","b1f-max-elixir-6","b1f-star-piece-7","b1f-revive-8","b1f-full-restore-9","b1f-rare-candy-10","upper-1f-2-yellow-shard-1","upper-1f-2-nevermeltice-2","upper-1f-2-nugget-3"],"trainers":["npc:sinnoh:mt-coronet:galactic-grunt-3f-a","npc:sinnoh:mt-coronet:galactic-grunt-3f-b","npc:sinnoh:mt-coronet:galactic-grunt-4f-a","npc:sinnoh:mt-coronet:galactic-grunt-4f-b","npc:sinnoh:mt-coronet:galactic-grunt-1f-summit-tunnel-a","npc:sinnoh:mt-coronet:galactic-grunt-1f-summit-tunnel-b","npc:sinnoh:mt-coronet:galactic-grunt-1f-summit-tunnel-c","npc:sinnoh:mt-coronet:galactic-grunt-5f-a","npc:sinnoh:mt-coronet:galactic-grunt-5f-b","npc:sinnoh:mt-coronet:galactic-grunt-6f-a"]},{"id":"johto:mt-mortar","items":["entrance-hyper-potion-1","entrance-moon-stone-2","entrance-dusk-stone-3","entrance-revive-4","lower-cave-south-max-repel-1","lower-cave-south-ultra-ball-2","lower-cave-south-max-potion-3","lower-cave-south-escape-rope-4","lower-cave-south-magmarizer-5","lower-cave-south-nugget-6","lower-cave-south-ultra-ball-7","lower-cave-south-protector-8","lower-cave-south-rare-candy-9","lower-cave-south-nugget-10","lower-cave-north-ether-1","lower-cave-north-iron-2","lower-cave-north-iron-ball-3","lower-cave-north-max-revive-4","basement-south-pp-up-1","basement-south-ultra-ball-2","basement-south-carbos-3","basement-south-full-restore-4","basement-south-max-ether-5","basement-south-hyper-potion-6","basement-north-max-revive-1","upper-cave-rare-candy-1","upper-cave-max-potion-2","upper-cave-hyper-potion-3","upper-cave-full-restore-4","upper-cave-hp-up-5","upper-cave-escape-rope-6","upper-cave-dragon-scale-7","upper-cave-elixir-8","upper-cave-full-heal-9","basement-tyrogue-1"],"trainers":["npc:johto:mt-mortar:maniac-harrison","npc:johto:mt-mortar:super-nerd-markus","npc:johto:mt-mortar:super-nerd-hugh","npc:johto:mt-mortar:black-belt-kiyo"]},{"id":"hoenn:mt-pyre","items":["1f-cleanse-tag-1","2f-spell-tag-1","3f-super-repel-1","4f-sea-incense-1","5f-lax-incense-1","6f-tm-hex-1","lower-exterior-approach-hyper-potion-1","lower-exterior-approach-tm-guard-swap-2","summit-great-ball-1","summit-leppa-berry-2","summit-magma-emblem-3","summit-rare-candy-4","summit-super-potion-5"],"trainers":["npc:hoenn:mt-pyre:pokemaniac-mark","npc:hoenn:mt-pyre:hex-maniac-leah","npc:hoenn:mt-pyre:black-belt-zander","npc:hoenn:mt-pyre:young-couple-dez-and-luke","npc:hoenn:mt-pyre:psychic-kayla","npc:hoenn:mt-pyre:pokemon-breeder-gabrielle","npc:hoenn:mt-pyre:psychic-william","npc:hoenn:mt-pyre:hex-maniac-tasha","npc:hoenn:mt-pyre:black-belt-atsushi","npc:hoenn:mt-pyre:hex-maniac-valerie","npc:hoenn:mt-pyre:psychic-cedric","npc:hoenn:mt-pyre:team-aqua-grunt-a","npc:hoenn:mt-pyre:team-aqua-grunt-b","npc:hoenn:mt-pyre:team-aqua-grunt-c","npc:hoenn:mt-pyre:team-aqua-grunt-d"]},{"id":"hoenn:abandoned-ship","items":["1f-pearl-string-1","b1f-dive-ball-1","b1f-escape-rope-2","b1f-tm-ice-beam-3","captain-s-office-storage-key-1","dive-area-revive-1","b1f-locked-rooms-luxury-ball-1","b1f-locked-rooms-room-1-key-2","b1f-locked-rooms-room-2-key-3","b1f-locked-rooms-room-4-key-4","b1f-locked-rooms-room-6-key-5","b1f-locked-rooms-scanner-6","b1f-locked-rooms-tm-rain-dance-7","lower-deck-water-stone-1"],"trainers":["npc:hoenn:abandoned-ship:beauty-thalia","npc:hoenn:abandoned-ship:youngster-demetrius","npc:hoenn:abandoned-ship:tuber-charlie","npc:hoenn:abandoned-ship:ruin-maniac-garrison","npc:hoenn:abandoned-ship:tuber-jani","npc:hoenn:abandoned-ship:young-couple-kira-dan","npc:hoenn:abandoned-ship:sailor-duncan"]},{"id":"unova:giant-chasm","items":["cave-big-mushroom-1","cave-star-piece-2","cave-star-piece-3","cave-tinymushroom-4","cave-star-piece-5","forest-elixir-1","forest-max-potion-2","forest-revive-3","forest-carbos-4","forest-tm-cosmic-power-5","forest-full-heal-6","forest-revive-7","forest-tm-psyshock-8"],"trainers":[]},{"id":"kanto:cerulean-cave","items":["1f-nugget-1","1f-max-elixir-2","1f-full-restore-3","b1f-max-revive-1","b1f-ultra-ball-2","2f-full-restore-1","2f-ultra-ball-2","2f-pp-up-3"],"trainers":[]},{"id":"johto:bell-tower","items":["3f-full-heal","4f-pp-up","4f-escape-rope","4f-ultra-ball","5f-rare-candy","6f-max-potion","6f-full-heal","7f-max-revive","8f-nugget","8f-full-restore","8f-carbos","9f-hp-up"],"trainers":["npc:johto:bell-tower:roof-ho-oh-boss-encounter"]},{"id":"johto:whirl-islands","items":[],"trainers":[]},{"id":"sinnoh:wayward-cave","items":["blue-shard","dusk-stone","escape-rope","great-ball","green-shard","grip-claw","max-ether","rare-candy","red-shard","revive","stardust","super-potion","tm-double-team","tm-dragonbreath","yellow-shard"],"trainers":[]},{"id":"johto:bellchime-trail","items":[],"trainers":[]},{"id":"sinnoh:spring-path","items":[],"trainers":[]}]};
function assertLegacyIds(a,rows,expected){a.equal(rows.length,expected.length);for(const e of expected){const found=rows.filter(r=>r.id===e.id);a.equal(found.length,1);for(const field of ['items','trainers']){const ids=found[0][field].map(x=>x.id);a.equal(new Set(ids).size,ids.length);for(const id of e[field])a.ok(ids.includes(id),e.id+' '+field+' missing '+id);}}}

test('new mine, tunnel and regional routes retain directional barriers and unresolved reward',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 const rows=['sinnoh:oreburgh-mine','hoenn:route-116','hoenn:rusturf-tunnel','sinnoh:route-207','hoenn:route-103'].map(id=>routes.find(r=>r.id===id));
 assertLegacyIds(assert,rows,LEGACY_COVERAGE.mine);assert.ok(rows[2].items.some(i=>i.id==='hm-defog'));
 assert.equal(rows[1].trainers.filter(t=>t.requires?.includes('Cut')).length,4);
 assert.deepEqual(Array.from(rows[0].items,x=>[x.id,x.floor]),[['rope','B2F'],['ball','B1F'],['potion','B2F']]);
 assert.equal(rows[2].source.revision,rows[2].source.url);
 assert.equal(A.requirementStatus(rows[2].items.find(x=>x.id==='strength'),[]).status,'Listed field access missing');
 assert.equal(A.requirementStatus(rows[3].items.find(x=>x.id==='iron'),['Surf','Strength']).status,'Listed field access missing');
 assert.equal(A.selectBattleStage(rows[4].trainers.find(x=>x.id.endsWith(':miguel')),'rematch:Postgame').listedReward,null);
 assert.equal(A.referencePath(routes,'hoenn:rustboro-city','hoenn:rusturf-tunnel').steps.length,2);
 for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}
});

test('new Johto and Unova records preserve cave floor uncertainty and known rival rosters',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 const rows=['johto:union-cave','johto:route-33','johto:azalea-town','unova:nacrene-city'].map(id=>routes.find(r=>r.id===id));
 assert.equal(rows.reduce((n,r)=>n+r.items.length,0),32);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),24);
 assert.equal(rows[0].items.filter(x=>x.floor==='B2F').length,3);assert.equal(A.requirementStatus(rows[0].items.find(x=>x.id==='elixir'),[]).status,'Requirements unknown');
 assert.equal(A.referencePath(routes,'johto:union-cave','johto:azalea-town').steps.length,2);assert.equal(A.referencePath(routes,'unova:striaton-city','unova:nacrene-city').steps.length,2);
 assert.equal(rows[2].trainers[0].teamVariants.length,3);assert.equal(rows[3].items.filter(x=>x.choiceGroup).length,3);assert.equal(rows[3].trainers.find(x=>x.name==='N').team[0].species,'Zorua');
 for(const r of [...rows,routes.find(r=>r.id==='unova:route-3')]){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}
});

test('alternative gift choices count once, preserve legacy conflicts and exclude unchosen alternatives from routing',()=>{
 const assert=require('node:assert/strict'),r={id:'r',name:'Town',region:'Unova',items:[{id:'a',name:'Seed',kind:'gift',choiceGroup:'gift'},{id:'b',name:'Water',kind:'gift',choiceGroup:'gift'},{id:'c',name:'Berry',kind:'item',repeat:'Daily'}],trainers:[]},key=id=>JSON.stringify(['r','items',id]),initial={};
 const checked=A.setCompletion(r,'items','a',initial,true);assert.equal(initial[key('a')],undefined);assert.equal(A.completion(r,'items',r.items[1],checked).excluded,true);assert.equal(A.completion(r,'items',r.items[1],checked).routeAllowed,false);
 assert.throws(()=>A.setCompletion(r,'items','b',checked,true),/previous alternative/);
 const s=A.completionSummary([r],checked);assert.equal(s.itemObjectives,1);assert.equal(s.itemObjectivesDone,1);assert.equal(s.choiceGroups,1);
 const conflict={...checked,[key('b')]:true};assert.equal(A.completionSummary([r],conflict).choiceConflicts,1);assert.equal(A.completionSummary([r],conflict).itemObjectivesDone,0);
 const fixed=A.setCompletion(r,'items','a',conflict,false);assert.equal(A.completion(r,'items',r.items[1],fixed).conflict,false);
 const m={id:'m',region:'Unova',title:'Town',markers:[{kind:'NPC',label:'Water',routeCheckpoint:key('b')}]};assert.equal(A.mappedObjectives([r],[m],checked)[0].routeAllowed,false);
 const berry=A.setCompletion(r,'items','c',fixed,true);assert.equal(A.completionSummary([r],berry).repeatableCollected,1);assert.equal(A.completion(r,'items',r.items[2],berry).repeatable,true);
});

test('completion totals keep same-named choices local and read every flag only once',()=>{
 const assert=require('node:assert/strict');
 const routes=['one','two','three'].map(id=>({id,items:[
  {id:'a',choiceGroup:'gift'},{id:'b',choiceGroup:'gift'},{id:'p',choiceGroup:'gift',repeat:'Daily'},
  {id:'ordinary'}
 ],trainers:[{id:'a'}]}));
 const key=(route,kind,id)=>JSON.stringify([route,kind,id]);
 const flags={
  [key('one','items','a')]:true,[key('one','items','b')]:true,[key('one','items','p')]:true,
  [key('one','items','ordinary')]:true,[key('one','trainers','a')]:true,
  [key('two','items','b')]:true,[key('two','items','p')]:true,[key('two','trainers','a')]:1,
  [key('three','items','p')]:true,[key('three','items','ordinary')]:'true'
 };
 const reads=[];
 const observed=new Proxy(flags,{get(target,k){reads.push(k);return target[k]}});
 assert.deepEqual(A.completionSummary(routes,observed),{
  itemObjectives:6,itemObjectivesDone:2,choiceGroups:3,choiceConflicts:1,
  repeatable:3,repeatableCollected:3,trainers:3,trainersDone:1
 });
 assert.deepEqual(reads,routes.flatMap(r=>[
  ...r.items.map(x=>key(r.id,'items',x.id)),...r.trainers.map(x=>key(r.id,'trainers',x.id))
 ]));
});

test('repeatable gathering permits revisits without clearing progress and excludes unavailable alternatives',()=>{
 const assert=require('node:assert/strict'),r={id:'r',name:'Town',region:'Johto',items:[{id:'a',name:'Apricorn',kind:'item',repeat:'Daily'},{id:'b',name:'Potion',kind:'item'},{id:'c',name:'Seed',kind:'gift',choiceGroup:'gift'},{id:'d',name:'Water',kind:'gift',choiceGroup:'gift'}],trainers:[]},key=id=>JSON.stringify(['r','items',id]),m={id:'m',region:'Johto',title:'Town',markers:r.items.map(x=>({kind:x.kind==='gift'?'NPC':'Item',label:x.name,routeCheckpoint:key(x.id)}))};
 const links=A.mappedObjectives([r],[m],{[key('a')]:true});
 assert.equal(A.objectiveAllowed(links[0],'completion'),false);assert.equal(A.objectiveAllowed(links[0],'gather'),true);assert.equal(A.objectiveAllowed(links[1],'gather'),false);assert.equal(A.objectiveAllowed(null,'gather'),false);assert.equal(A.objectiveAllowed(null,'completion'),true);
 assert.throws(()=>A.validateObjectiveSelection(links,[JSON.stringify(['m',2]),JSON.stringify(['m',3])]),/one alternative/);
 assert.equal(A.validateObjectiveSelection(links,[JSON.stringify(['m',0]),JSON.stringify(['m',2])]),true);
 const choice=A.mappedObjectives([r],[m],{[key('c')]:true});assert.equal(A.objectiveAllowed(choice[3],'completion'),false);
 assert.throws(()=>A.validateObjectiveSelection(choice,[JSON.stringify(['m',3])]),/unavailable/);
 assert.equal(A.objectiveAllowed({...links[0],valid:false},'gather'),false);
});

test('linked objective field access uses destination region and explicit bike aliases without guessing unknown requirements',()=>{
 const assert=require('node:assert/strict'),r={id:'r',region:'Sinnoh',name:'Gate',items:[{id:'a',name:'TM',kind:'item',requires:['Rock Smash','Bicycle']},{id:'b',name:'Gift',kind:'gift',requires:[],requirementsUnknown:true},{id:'c',name:'Stone',kind:'item',requires:[],alternativeRequires:[['Cut'],['Surf']]}],trainers:[{id:'t',name:'Trainer',requires:['Cut']},{id:'u',name:'Unknown'}]},link=(kind,id)=>({valid:true,kind,route:r,entry:r[kind].find(x=>x.id===id)});
 assert.equal(A.objectiveAccess(link('items','a'),['rock smash','Bike']).allowed,true);
 assert.equal(A.objectiveAccess(link('items','a'),{byRegion:{Kanto:['Rock Smash','Bike'],Sinnoh:['Bike']}}).allowed,false);
 assert.equal(A.objectiveAccess(link('items','a'),{byRegion:{Sinnoh:['Rock Smash','Bike']}}).allowed,true);
 assert.equal(A.objectiveAccess(link('items','b'),[]).status,'Requirements unknown');
 assert.equal(A.objectiveAccess(link('items','c'),['Surf']).allowed,true);
 assert.equal(A.objectiveAccess(link('trainers','t'),[]).allowed,false);
 assert.equal(A.objectiveAccess(link('trainers','u'),[]).status,'Requirements unknown');
 assert.equal(A.objectiveAccess(null,[]).allowed,true);
 assert.equal(A.objectiveAccess({valid:false},[]).allowed,false);
 assert.deepEqual(A.objectiveFieldRequirements([r]).sort(),['Bike','Cut','Rock Smash','Surf']);
});

test('Johto gap closure and forest expansion preserve region, floors and conflicting references',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 const rows=['johto:route-32','johto:slowpoke-well','johto:ilex-forest','unova:pinwheel-forest'].map(id=>routes.find(r=>r.id===id));
 assert.equal(rows.reduce((n,r)=>n+r.items.length,0),60);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),41);
 assert.equal(A.referencePath(routes,'johto:violet-city','johto:azalea-town').steps.length,4);
 assert.equal(A.referencePath(routes,'unova:nacrene-city','unova:pinwheel-forest').steps.length,1);
 assert.equal(rows[1].trainers.find(t=>t.name==='Proton').team[2].species,'Koffing');
 assert.equal(A.requirementStatus(rows[1].items.find(x=>x.id==='tm-conflict'),['Surf','Strength']).status,'Requirements unknown');
 assert.equal(rows[2].throughReview.length,2);assert.equal(rows[3].trainers.filter(t=>t.floor==='Inner').length,13);
 assert.equal(rows[3].connections.some(x=>x.name==='Pewter City'),false);
 for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}
});

test('through-crossing requirements differ from entrance access and alternative bypasses',()=>{
 const assert=require('node:assert/strict'),r=(id,connections,throughReview=[])=>({id,name:id,region:'Test',connections:connections.map(name=>({name,requires:[]})),throughReview}),rule={from:'A',to:'C',via:'barrier',requires:['Bicycle'],requirementMode:'mandatory',note:'Listed crossing'};
 const routes=[r('A',['B']),r('B',['C'],[rule]),r('C',[])];
 assert.equal(A.referencePath(routes,'A','B',{available:[]}).steps.length,1);
 assert.equal(A.referencePath(routes,'A','C',{available:[]}).status,'No sourced chain');
 let q=A.referencePath(routes,'A','C',{available:['Bike']});assert.equal(q.steps.length,2);assert.deepEqual(q.required,['Bicycle']);assert.equal(q.throughWarnings[0].requirementMode,'mandatory');
 assert.deepEqual(A.travelRequirements(routes),['Bike']);
 const strict=A.referencePath(routes,'A','C',{available:['Bike'],avoidUnreviewedThrough:true});assert.equal(strict.status,'Source-listed chain');assert.deepEqual(strict.required,['Bicycle']);assert.equal(strict.throughWarnings.length,1);assert.equal(strict.unknownRequirements,false);assert.equal(A.referencePath(routes,'A','C',{available:[],avoidUnreviewedThrough:true}).status,'No sourced chain');assert.equal(A.referencePath(routes,'A','C',{avoidUnreviewedThrough:true}).status,'No sourced chain');
 const alt=[routes[0],r('B',['C'],[{...rule,requirementMode:'alternative'}]),routes[2]];
 q=A.referencePath(alt,'A','C',{available:[]});assert.equal(q.steps.length,2);assert.deepEqual(q.required,[]);assert.equal(q.unknownRequirements,true);
 const unresolved=[routes[0],r('B',['C'],[{...rule,requirementMode:'unresolved'}]),routes[2]];
 assert.equal(A.referencePath(unresolved,'A','C',{available:[]}).unknownRequirements,true);
});

test('portal coverage never infers reverse direction or treats title matches as verified map identities',()=>{
 const assert=require('node:assert/strict'),T=require('../v5-tile-path.js'),r=(id,names)=>({id,region:'Test',name:id,connections:names.map(name=>({name,requires:[]}))}),routes=[r('A',['B']),r('B',['A','C']),r('C',[])],map=(id,title,terrain='walk')=>({id,title,region:'Test',tileGrid:{cols:1,rows:1,cells:[terrain],start:null,end:null,portals:[{col:0,row:0,kind:'Exit',label:'door'}],revision:'1'}}),a=map('a','A'),b=map('b','B'),link={from:T.portalRef(a,a.tileGrid.portals[0]),to:T.portalRef(b,b.tileGrid.portals[0]),requires:[]};
 let q=A.portalCoverage(routes,[a,b],[link],T);assert.deepEqual(q.rows.map(x=>x.status),['Title-matched link candidate','Missing directed link','Missing map title candidate']);assert.equal(q.regions[0].candidates,1);
 assert.equal(A.portalCoverage(routes,[a,b],[{...link,kind:'Fly'}],T).rows[0].status,'Missing directed link');
 assert.equal(A.portalCoverage(routes,[a,{...b,tileGrid:{...b.tileGrid,revision:'2'}}],[link],T).stale.length,1);
 assert.equal(A.portalCoverage(routes,[a,b,map('b2','B')],[link],T).rows[0].ambiguous,true);
 assert.equal(A.portalCoverage(routes,[a,map('b','B','unknown')],[link],T).rows[0].status,'Link terrain needs review');
 assert.equal(A.portalCoverage(routes,[a,{...b,tileGrid:null}],[link],T).rows[0].status,'Missing valid grid');
 assert.equal(A.portalCoverage(routes,[a,{...b,tileGrid:{...b.tileGrid,portals:[]}}],[],T).rows[0].status,'Missing portal markers');
});

test('explicit regional reference confirmation requires exact directed portal, evidence and matching requirements',()=>{
 const assert=require('node:assert/strict'),T=require('../v5-tile-path.js'),routes=[{id:'a',region:'Test',name:'A',connections:[{name:'B',direction:'east',requires:['Cut']}]},{id:'b',region:'Test',name:'B',connections:[{name:'A',direction:'west',requires:[]}]}],map=(id,title)=>({id,title,region:'Test',tileGrid:{cols:1,rows:1,cells:['walk'],start:null,end:null,portals:[{col:0,row:0,kind:'Exit',label:'door'}],revision:'1'}}),a=map('a','A'),b=map('b','B'),l={from:T.portalRef(a,a.tileGrid.portals[0]),to:T.portalRef(b,b.tileGrid.portals[0]),requires:['Cut']},maps=[a,b],q=A.portalCoverage(routes,maps,[l],T),key=q.rows[0].key,pair=A.portalPairKey(l);
 assert.throws(()=>A.confirmPortalReference(routes,maps,[l],T,key,pair,'',true),/evidence/);
 assert.throws(()=>A.confirmPortalReference(routes,maps,[l],T,key,pair,'Observed',false),/Confirm/);
 assert.throws(()=>A.confirmPortalReference(routes,maps,[{...l,requires:[]}],T,key,pair,'Observed',true),/requirements/);
 const next=A.confirmPortalReference(routes,maps,[l],T,key,pair,'Observed east exit',true),z=A.portalCoverage(routes,maps,[next],T);
 assert.equal(z.rows[0].status,'Player-confirmed reference link');assert.equal(z.rows[1].status,'Missing directed link');assert.equal(z.regions[0].confirmed,1);assert.equal(l.routeReference,undefined);
 const changed=[{...routes[0],connections:[{...routes[0].connections[0],direction:'north'}]},routes[1]];assert.equal(A.portalCoverage(changed,maps,[next],T).rows[0].confirmed,0);
 assert.equal(A.portalCoverage(routes,[a,{...b,tileGrid:{...b.tileGrid,revision:'2'}}],[next],T).rows[0].confirmed,0);
 assert.throws(()=>A.confirmPortalReference(routes,maps,[l,l],T,key,pair,'Observed',true),/unique/);
});

test('recording evidence attaches only to confirmed matching directed portal pairs',()=>{
 const assert=require('node:assert/strict'),T=require('../v5-tile-path.js'),R=require('../v5-recognition.js'),routes=[{id:'a',region:'Unova',name:'A',connections:[{name:'B',requires:[]}]},{id:'b',region:'Unova',name:'B',connections:[]}],map=(id,title)=>({id,title,region:'Unova',tileGrid:{cols:1,rows:1,cells:['walk'],start:null,end:null,portals:[{col:0,row:0,kind:'Exit',label:'door'}],revision:'1'}}),a=map('a','A'),b=map('b','B'),maps=[a,b],l={from:T.portalRef(a,a.tileGrid.portals[0]),to:T.portalRef(b,b.tileGrid.portals[0]),requires:[]},row=A.portalCoverage(routes,maps,[l],T).rows[0],key=row.key,pair=A.portalPairKey(l),species=[{id:1,name:'Test',locations:['A','B'].map(location_name=>({region_name:'Unova',location_name}))}],review=(area,seconds)=>R.typedReview({kind:'location',value:'Unova | '+area,seconds,sessionId:'s',reviewedAt:10000,region:[0,0,1,1],status:'Manual'},species),ra=review('A',1),rb=review('B',3),e=R.confirmTransition({fromKey:R.reviewKey(ra),toKey:R.reviewKey(rb),kind:'Walk',note:'Saw exit',confirmed:true},[ra,rb],[],species),ek=A.transitionEvidenceKey(e);
 assert.equal(A.portalVideoCandidates(row,[e,{...e,from:e.to,to:e.from},{...e,kind:'Transport'}]).length,1);
 assert.throws(()=>A.attachPortalVideo(routes,maps,[l],T,key,pair,[e],ek,true),/reference first/);
 const confirmed=A.confirmPortalReference(routes,maps,[l],T,key,pair,'Observed',true);
 assert.throws(()=>A.attachPortalVideo(routes,maps,[confirmed],T,key,pair,[e],ek,false),/Confirm/);
 assert.throws(()=>A.attachPortalVideo(routes,maps,[confirmed],T,key,pair,[e,e],ek,true),/unique/);
 const attached=A.attachPortalVideo(routes,maps,[confirmed],T,key,pair,[e],ek,true);
 assert.equal(attached.routeReference.video.note,'Saw exit');assert.equal(attached.routeReference.video.first,1);assert.equal(confirmed.routeReference.video,undefined);
 assert.equal(A.portalCoverage(routes,maps,[attached],T).rows[0].confirmed,1);
 assert.equal(A.portalCoverage(routes,[a,{...b,tileGrid:{...b.tileGrid,revision:'2'}}],[attached],T).rows[0].confirmed,0);
});

test('through-map audit verifies actual directed internal path independently of listed external requirements',()=>{
 const assert=require('node:assert/strict'),T=require('../v5-tile-path.js'),make=(id,cells)=>({id,title:id,region:'Unova',tileGrid:{...T.create(cells.length,1),revision:'r',cells,portals:[{col:0,row:0,kind:'Entrance',label:'in'},...(cells.length>1?[{col:cells.length-1,row:0,kind:'Exit',label:'out'}]:[])]}}),a=make('a',['walk']),b=make('b',['walk','cut-tree','walk']),c=make('c',['walk']),maps=[a,b,c],incoming={from:T.portalRef(a,{col:0,row:0}),to:T.portalRef(b,{col:0,row:0}),requires:['Surf']},outgoing={from:T.portalRef(b,{col:2,row:0}),to:T.portalRef(c,{col:0,row:0}),requires:[]},links=[incoming,outgoing],run=(access,m=maps)=>A.auditThrough(m,links,'b',A.portalPairKey(incoming),A.portalPairKey(outgoing),T,access);
 assert.equal(run([]).localReachable,false);assert.equal(run(['Cut']).localReachable,true);assert.deepEqual(run(['Cut']).missingArrival,['Surf']);assert.equal(run(['Cut','Surf']).requirementsMet,true);
 assert.throws(()=>run(['Cut'],[a,{...b,tileGrid:{...b.tileGrid,revision:'new'}},c]),/unique/);
 const split={...b,tileGrid:{...b.tileGrid,cells:['walk','unknown','walk']}};assert.equal(run(['Cut','Surf'],[a,split,c]).localReachable,false);
});
test('overlapping section comparison reports conflicts and unknown tiles without merging maps',()=>{
 const assert=require('node:assert/strict'),T=require('../v5-tile-path.js'),m=(id,cells)=>({id,region:'Unova',title:'A',floor:'1F',tileGrid:{...T.create(3,2),cells}}),a=m('a',['walk','walk','grass','walk','walk','walk']),b=m('b',['walk','grass','walk','walk','unknown','walk']),r=A.sectionOverlap(a,b,{col:1,row:0},{col:0,row:0},T);
 assert.equal(r.overlap,4);assert.equal(r.agree,3);assert.equal(r.unknown,1);assert.equal(r.conflicts,0);assert.equal(r.status,'Insufficient reviewed overlap');
 const c=m('c',['blocked','grass','walk','walk','walk','walk']);assert.equal(A.sectionOverlap(a,c,{col:1,row:0},{col:0,row:0},T).conflicts,1);assert.throws(()=>A.sectionOverlap(a,{...b,floor:'2F'},{col:0,row:0},{col:0,row:0},T),/same named area/);
});

test('reviewed overlapping section bridges route between coordinate systems and invalidate on conflict',()=>{
 const assert=require('node:assert/strict'),T=require('../v5-tile-path.js'),m=(id)=>({id,region:'Unova',title:'A',floor:'1F',tileGrid:{...T.create(3,2),revision:'r',cells:Array(6).fill('walk'),portals:[{col:1,row:0,kind:'Portal',label:'shared'}]}}),a=m('a'),b=m('b'),p={col:1,row:0},links=A.makeSectionLinks(a,b,p,p,T,[],'Same visible tile',true,false);
 assert.equal(links.length,1);assert.equal(T.multiFind([a,b],links,{mapId:'a',col:0,row:0},{mapId:'b',col:2,row:0}).status,'Connected');assert.notEqual(T.multiFind([a,b],links,{mapId:'b',col:2,row:0},{mapId:'a',col:0,row:0}).status,'Connected');
 const changed={...b,tileGrid:{...b.tileGrid,cells:['blocked',...b.tileGrid.cells.slice(1)]}};assert.equal(T.sectionLinkValid(links[0],a,changed),false);assert.notEqual(T.multiFind([a,changed],links,{mapId:'a',col:0,row:0},{mapId:'b',col:2,row:0}).status,'Connected');assert.throws(()=>A.makeSectionLinks(a,b,p,p,T,links,'duplicate',true),/duplicate/);
});
test('movement trace keeps observed gaps and flags directional inconsistencies',()=>{
 const assert=require('node:assert/strict'),T=require('../v5-tile-path.js'),m={id:'a',tileGrid:{...T.create(4,1),revision:'r',cells:['west','walk','unknown','walk']}},points=[{seconds:1,col:0,row:0},{seconds:2,col:1,row:0},{seconds:5,col:3,row:0},{seconds:6,col:3,row:0}],r=A.movementTrace(m,'s',points,T);assert.deepEqual([r.adjacent,r.gaps,r.stationary,r.conflicts],[1,1,1,1]);assert.equal(r.transitions[0].direction,'East');assert.equal(r.transitions[1].direction,null);assert.throws(()=>A.movementTrace(m,'s',[points[1],points[0]],T),/chronological/);
});

test('position reviews, patrol evidence and historical obstacle evidence never infer action completion',()=>{
 const assert=require('node:assert/strict'),T=require('../v5-tile-path.js'),R=require('../v5-recognition.js'),m={id:'m',tileGrid:{...T.create(3,1),revision:'r',cells:['walk','cut-tree','walk']}},sample=(id,seconds)=>({id,seconds,sessionId:'s'}),a=A.reviewedPosition(m,sample('a',1),{col:0,row:0},true,T),b=A.reviewedPosition(m,sample('b',3),{col:2,row:0},true,T);
 assert.equal(A.sampleTrace(m,[a,b],'s',T).gaps,1);assert.throws(()=>A.reviewedPosition(m,sample('a',1),{col:0,row:0},false,T),/Confirm/);
 const patrol=A.trainerPatrol(m,{name:'Trainer',session:'s',confirmed:true,points:[{seconds:1,col:0,row:0,facing:'east',range:1},{seconds:2,col:2,row:0,facing:'unknown',range:0}]},T);assert.equal(patrol.grid.trainers[0].poses.length,2);assert.equal(patrol.grid.trainers[0].defeated,false);assert.equal(m.tileGrid.trainers,undefined);
 const review=(state,seconds)=>R.typedReview({kind:'obstacle',value:'Cut tree | '+state,seconds,sessionId:'s',reviewedAt:10000,region:[0,0,1,1],status:'Manual'},[]),x=review('Present',1),y=review('Cleared',2),e=A.obstacleEvidence(m,{col:1,row:0},x,y,R,T,true,'Observed Cut');assert.equal(e.terrain,'cut-tree');assert.equal(m.tileGrid.obstacles,undefined);assert.throws(()=>A.obstacleEvidence(m,{col:1,row:0},y,x,R,T,true,'Wrong sequence'),/present then cleared/);
});

test('regional inventory merges source names while retaining floors and unknown maps',()=>{const assert=require('node:assert/strict'),T=require('../v5-tile-path.js'),regions={Unova:{places:['Town','Route 1']}},routes=[{id:'r',region:'Unova',name:'Route 1',items:[],connections:[{name:'Cave',requires:['Surf']}]}],species=[{id:1,locations:[{region_name:'Unova',location_name:'Cave',location_name_full:'Cave (B1F)'}]}],maps=[{id:'m',region:'Unova',title:'Cave',floor:'B1F',tileGrid:T.create(1,1)}],hm=[{region:'Unova',ability:'Surf',location:'Town',status:'candidate'}],q=A.regionalInventory(routes,species,maps,regions,hm,T);assert.equal(q.regions[0].areas,3);assert.equal(q.regions[0].mapped,1);assert.deepEqual(q.rows.find(x=>x.name==='Cave').floors,['Cave (B1F)']);assert.equal(A.progressionAudit(routes,hm,[],{},T,regions)[0].available,false)});
test('unresolved item and battle stage identities are not presented as verified acquisitions',()=>{const assert=require('node:assert/strict'),r={id:'r',region:'Unova',name:'A',items:[{id:'x',name:'TM - Test',identityUnknown:true,requires:[]}],trainers:[]};assert.equal(A.acquisition([r],'TM - Test').length,0);assert.equal(A.requirementStatus(r.items[0],[]).status,'Requirements unknown');assert.match(A.battleStages({stageUnresolved:true})[0].stage,/Unassigned/)});

test('shared marked section candidates do not create connections or claim unique repeated terrain',()=>{const assert=require('node:assert/strict'),T=require('../v5-tile-path.js'),m=(id,cells,portals)=>({id,region:'Unova',title:'A',floor:'1F',tileGrid:{...T.create(3,2),cells,portals}}),p=[{col:1,row:0,kind:'Portal',label:'shared'}],a=m('a',Array(6).fill('walk'),p),b=m('b',Array(6).fill('walk'),p);const r=A.sectionCandidates(a,b,T);assert.equal(r.total,1);assert.equal(r.distinctOffsets,1);assert.equal(r.status,'Repeated terrain — manual review');assert.equal(r.candidates[0].agree,6);assert.equal(A.sectionCandidates(a,m('c',['blocked','walk','walk','walk','walk','walk'],p),T).total,0);assert.throws(()=>A.sectionCandidates(a,{...b,floor:'2F'},T));assert.equal(A.sectionCandidates(a,m('d',Array(6).fill('walk'),[]),T).total,0)});

test('movement evidence does not classify visible tiles or interpolate gaps',()=>{const a=require('node:assert/strict'),T=require('../v5-tile-path.js'),m={id:'map',tileGrid:{...T.create(4,2),revision:'r',cells:['walk','unknown','unknown','blocked','walk','walk','unknown','walk']}},trace={mapId:'map',revision:'r',session:'synthetic',points:[{col:0,row:0,seconds:0},{col:3,row:0,seconds:5}]},pos=[{mapId:'map',revision:'r',col:1,row:1},{mapId:'map',revision:'old',col:2,row:0}];const r=A.movementCoverage(m,[trace],pos,T);a.equal(r.counts.observedPositions,3);a.equal(r.counts.observedBlocked,1);a.equal(r.counts.adjacentPairs,0);a.equal(r.counts.unknownUnvisited,3);a.equal(r.stale.positions,1);a.equal(r.frontierCount,3);a.equal(m.tileGrid.cells[1],'unknown');});

test('classifying observed positions requires explicit reviewed terrain and preserves other tiles',()=>{const a=require('node:assert/strict'),T=require('../v5-tile-path.js'),m={id:'map',tileGrid:{...T.create(3,2),revision:'r',cells:['unknown','unknown','blocked','walk','unknown','unknown']}},pos=[{mapId:'map',revision:'r',col:0,row:0},{mapId:'map',revision:'old',col:1,row:0},{mapId:'map',revision:'r',col:2,row:0}],input={tiles:[{col:0,row:0}],terrain:'grass',confirmed:true};const r=A.classifyObservedTerrain(m,[],pos,input,T);a.equal(r.changed,1);a.deepEqual(r.grid.cells,['grass','unknown','blocked','walk','unknown','unknown']);a.equal(m.tileGrid.cells[0],'unknown');for(const x of [{...input,confirmed:false},{...input,terrain:'blocked'},{...input,tiles:[{col:1,row:0}]},{...input,tiles:[{col:2,row:0}]},{...input,tiles:[{col:0,row:0},{col:0,row:0}]}])a.throws(()=>A.classifyObservedTerrain(m,[],pos,x,T));});

test('section composite preserves signed offsets, unknown gaps and source maps without transferring routes',()=>{
 const a=require('node:assert/strict'),T=require('../v5-tile-path.js'),m=(id)=>({id,region:'Unova',title:'Town',floor:'1F',tileGrid:{...T.create(3,3),revision:id,cells:Array(9).fill('walk'),portals:[{col:0,row:0,kind:'Portal',label:'Door'}]}});
 const first=m('a'),second=m('b'),p={col:0,row:0},q={col:1,row:1};const r=A.sectionComposite(first,second,p,q,T,true);
 a.deepEqual([r.grid.cols,r.grid.rows,r.origin.col,r.origin.row],[4,4,-1,-1]);a.equal(r.classified,14);a.equal(r.uncovered,2);a.equal(r.unknown,2);a.deepEqual(r.grid.portals,[]);a.equal(r.grid.start,null);a.equal(first.tileGrid.portals.length,1);
 a.throws(()=>A.sectionComposite(first,second,p,q,T,false));a.throws(()=>A.sectionComposite(first,{...second,floor:'2F'},p,q,T,true));
});

test('connected section groups compose a chain and reject inconsistent coordinate cycles or stale bridges',()=>{
 const a=require('node:assert/strict'),T=require('../v5-tile-path.js'),m=id=>({id,region:'Unova',title:'Town',floor:'1F',tileGrid:{...T.create(4,2),revision:id,cells:Array(8).fill('walk'),portals:[{col:0,row:0,kind:'Portal',label:'West'},{col:1,row:0,kind:'Portal',label:'Middle'},{col:2,row:0,kind:'Portal',label:'East'}]}});
 const x=m('a'),y=m('b'),z=m('c'),p=c=>({col:c,row:0}),ab=A.makeSectionLinks(x,y,p(2),p(0),T,[],'shared',true),bc=A.makeSectionLinks(y,z,p(2),p(0),T,ab,'shared',true),links=[...ab,...bc];
 const r=A.sectionNetwork([x,y,z],links,'a',T,true);a.deepEqual([r.grid.cols,r.grid.rows,r.classified,r.uncovered],[8,2,16,0]);a.deepEqual(r.offsets.map(o=>o.col),[0,2,4]);a.equal(r.coverage[2],2);a.deepEqual(r.grid.portals,[]);
 const ac=A.makeSectionLinks(x,z,p(1),p(0),T,links,'incorrect shared',true);a.throws(()=>A.sectionNetwork([x,y,z],[...links,...ac],'a',T,true),/cycle/);
 a.throws(()=>A.sectionNetwork([x,{...y,tileGrid:{...y.tileGrid,revision:'new'}},z],links,'a',T,true),/Stale/);
 a.throws(()=>A.sectionNetwork([x,y,z],links,'a',T,false));
});

test('image overlap search finds signed offsets without portals and rejects repetitive or conflicting evidence',()=>{
 const a=require('node:assert/strict'),T=require('../v5-tile-path.js'),m=id=>({id,region:'Unova',title:'Town',floor:'1F',tileGrid:{...T.create(5,4),cells:Array(20).fill('walk')}}),x=m('a'),y=m('b'),read=(ox,oy)=>(c,r)=>Array.from({length:48},(_,i)=>(((c+ox)*73856093^(r+oy)*19349663^i*83492791)>>>0)%256);
 const r=A.sectionImageSearch(x,y,read(0,0),read(2,0),T);a.equal(r.status,'Image overlap candidate — manual review');a.deepEqual([r.candidates[0].dx,r.candidates[0].dy],[2,0]);a.equal(r.candidates[0].error,0);
 a.equal(A.sectionImageSearch(x,y,()=>Array(48).fill(100),()=>Array(48).fill(100),T).status,'No distinctive compatible overlap');
 a.equal(A.sectionImageSearch(x,y,()=>null,read(2,0),T).total,0);
 a.equal(A.sectionImageSearch(x,{...y,tileGrid:{...y.tileGrid,cells:Array(20).fill('blocked')}},read(0,0),read(2,0),T).total,0);
});

test('walkthrough reachability distinguishes an unmapped objective from a reachable linked interaction',()=>{const a=require('node:assert/strict'),T=require('../v5-tile-path.js'),r={id:'r',region:'Unova',name:'Town',items:[{id:'p',name:'Potion',requires:[]},{id:'q',name:'Other',requires:[]}],trainers:[]},key=JSON.stringify(['r','items','p']),other=JSON.stringify(['r','items','q']),m={id:'m',region:'Unova',title:'Town',tileGrid:{...T.create(2,1),cells:['walk','walk']},markers:[{kind:'Item',label:'Potion',x:.75,y:.5,routeCheckpoint:key}]};const q=A.objectiveReachability([r],[m],[],{},[key,other],{mapId:'m',col:0,row:0},[],T);a.equal(q[0].steps,1);a.equal(q[1].status,'No linked interaction marker');});

test('Mistralton area and Route 3 references retain floor, story and rematch distinctions',()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);const ids=['unova:mistralton-city','unova:route-7','unova:chargestone-cave','unova:skyarrow-bridge','kanto:route-3'],rows=ids.map(id=>routes.find(r=>r.id===id));for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}assert.equal(rows[1].trainers.filter(t=>A.battleStages(t).length===2).length,9);assert.equal(rows[2].items.length,20);assert.equal(rows[2].trainers.length,19);assert.equal(rows[2].connections.some(x=>x.name==='Pewter City'),false);assert.equal(rows[2].items.filter(x=>x.floor==='B2F').length,6);});

test('seven additional regional references retain choice groups and partial coverage',()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);const ids=['unova:route-6','johto:cherrygrove-city','hoenn:slateport-city','kanto:mt-moon','unova:celestial-tower','sinnoh:floaroma-town','sinnoh:ravaged-path'],rows=ids.map(id=>routes.find(r=>r.id===id));for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}assertLegacyIds(assert,rows,LEGACY_COVERAGE.regional);assert.equal(rows[3].items.filter(x=>x.choiceGroup==='fossil-choice').length,2);assert.equal(rows[2].items.filter(x=>x.choiceGroup==='scanner-exchange').length,2);assert.equal(rows[0].items.filter(x=>x.requires?.includes('Surf')).length,4);assert.equal(rows[4].items.filter(i=>i.id==='hm-defog').length,1);});

test('five regional additions preserve directional gates, cave floors and rematch stages',()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);const ids=['kanto:route-4','unova:mistralton-cave','hoenn:route-115','johto:route-36','sinnoh:route-201'],rows=ids.map(id=>routes.find(r=>r.id===id));for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}assert.equal(rows.reduce((n,r)=>n+r.items.length,0),35);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),18);assert.equal(rows.flatMap(r=>r.trainers).reduce((n,t)=>n+(t.rematchStages?.length||0),0),8);assert.equal(rows[1].items.filter(x=>x.floor==='Guidance Chamber').length,5);assert.equal(rows[4].trainers[0].teamVariants.length,3);assert.equal(rows[0].throughReview.length,3);});

test('regional index expands candidate inventory without creating verified maps or routes',()=>{const a=require('node:assert/strict'),T=require('../v5-tile-path.js'),q=A.regionalInventory([],[],[],{Kanto:{places:[]},Unova:{places:[]}},[],T,true);a.equal(q.regions.find(x=>x.region==='Kanto').areas,52);a.equal(q.regions.find(x=>x.region==='Unova').areas,58);a.equal(q.regions.every(x=>x.reference===0&&x.mapped===0),true);a.ok(q.rows.every(x=>x.indexSource&&x.sources.includes('Community region index — candidate')));});

test('six new references preserve seasonal cave evidence, route sectors and rematch stages',()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);const ids=["kanto:cerulean-city","hoenn:route-117","sinnoh:route-205","unova:twist-mountain","johto:national-park","johto:route-35"],rows=ids.map(id=>routes.find(r=>r.id===id));for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}assertLegacyIds(assert,rows.slice(0,5),LEGACY_COVERAGE.seasonal);assert.equal(rows[1].trainers.reduce((n,t)=>n+(t.rematchStages?.length||0),0),15);assert.equal(rows[2].throughReview.length,2);assert.equal(rows[3].trainers.find(t=>t.name==='Rival Cheren').teamVariants.length,3);assert.ok(rows[3].items.every(x=>x.requirementsUnknown));});

test('thirteen reviewed references preserve floors, repeatable rewards, and rival variants',()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);const ids=["kanto:route-24","hoenn:meteor-falls","sinnoh:eterna-forest","unova:castelia-city","unova:driftveil-city","johto:route-35","unova:route-4","unova:driftveil-drawbridge","unova:cold-storage","johto:route-37","sinnoh:route-206","hoenn:route-114","kanto:route-5"],rows=ids.map(id=>routes.find(r=>r.id===id));for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}assert.ok(rows.reduce((n,r)=>n+r.items.length,0)>=108);assert.ok(rows.reduce((n,r)=>n+r.trainers.length,0)>=85);assert.equal(rows.flatMap(r=>r.trainers).reduce((n,t)=>n+(t.rematchStages?.length||0),0),23);assert.equal(rows[3].items.filter(x=>x.choiceGroup==='thumb-stone').length,3);assert.equal(rows[3].trainers.find(t=>t.name==='Rival Bianca').teamVariants.length,3);assert.ok(rows[7].items.every(x=>x.repeat==='Random shadow'&&x.requirementsUnknown));});

test('eight new references retain story gates, floor distinctions and incomplete coverage',()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);const ids=["unova:route-5","sinnoh:valley-windworks","sinnoh:eterna-city","johto:goldenrod-city","kanto:route-13","johto:route-39","hoenn:verdanturf-town","hoenn:route-118"],rows=ids.map(id=>routes.find(r=>r.id===id));for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}assert.ok(rows.reduce((n,r)=>n+r.items.length,0)>=42);assert.ok(rows.reduce((n,r)=>n+r.trainers.length,0)>=31);assert.equal(rows[0].trainers.find(t=>t.name==='Rival Cheren').teamVariants.length,3);assert.equal(rows[1].trainers.find(t=>t.name==='Commander Mars').team[1].species,'Purugly');assert.ok(rows[2].items.every(x=>x.name!=='Exp. Share'));assert.ok(rows[7].coverage.items.includes('Partial'));});

test('nine new city and route references preserve conditional rewards and source uncertainty',()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);const ids=["unova:nimbasa-city","johto:route-38","hoenn:route-119","kanto:vermilion-city","sinnoh:route-211","unova:icirrus-city","hoenn:fortree-city","johto:ecruteak-city","johto:olivine-city"],rows=ids.map(id=>routes.find(r=>r.id===id));for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}assert.ok(rows.reduce((n,r)=>n+r.items.length,0)>=60);assert.ok(rows.reduce((n,r)=>n+r.trainers.length,0)>=42);assert.equal(rows[2].trainers.reduce((n,t)=>n+(t.rematchStages?.length||0),0),4);assert.equal(rows[4].throughReview.length,2);assert.ok(rows[4].coverage.items.includes('Partial'));assert.equal(rows[7].trainers.filter(t=>t.name.startsWith('Kimono Girl')).length,5);const farm=routes.find(r=>r.id==='johto:route-39').connections;assert.equal(farm.length,3);assert.equal(farm.find(c=>c.name==='Moomoo Farm').requires,null);});

test('eight area additions preserve gates, floors, and unknown source conditions',()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);const ids=["kanto:route-6","hoenn:route-120","johto:route-40","sinnoh:route-208","unova:dragonspiral-tower","hoenn:route-121","sinnoh:hearthome-city","johto:cianwood-city"],rows=ids.map(id=>routes.find(r=>r.id===id));for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}assert.ok(rows.reduce((n,r)=>n+r.items.length,0)>=46);assert.ok(rows.reduce((n,r)=>n+r.trainers.length,0)>=60);assert.equal(rows.flatMap(r=>r.trainers).reduce((n,t)=>n+(t.rematchStages?.length||0),0),24);assert.equal(rows[4].trainers.filter(t=>t.floor==='4F').length,5);assert.equal(rows[4].trainers.filter(t=>t.floor==='6F').length,4);assert.ok(rows[7].coverage.items.includes('Partial'));assert.ok(rows[5].trainers.some(t=>t.rematchStages?.some(s=>s.stage==='Unspecified rematch')));});

test('eight regional additions preserve Dive locations, cave sectors, and conditional rewards',()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);const ids=["johto:route-42","kanto:route-10","kanto:route-9","unova:route-16","hoenn:lilycove-city","hoenn:route-124","sinnoh:route-209","sinnoh:lost-tower"],rows=ids.map(id=>routes.find(r=>r.id===id));for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}assert.ok(rows.reduce((n,r)=>n+r.items.length,0)>=67);assert.ok(rows.reduce((n,r)=>n+r.trainers.length,0)>=19);assert.ok(rows[5].items.every(x=>x.requires.includes('Dive')&&x.floor));assert.equal(rows[4].trainers[0].teamVariants.length,3);assert.equal(rows[0].throughReview[0].requirementMode,'alternative');assert.ok(rows[7].coverage.trainers.includes('Partial'));});

test('nine storyline additions preserve cave floors, distinct source identities and uncertain rematches',()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);const ids=["kanto:route-11","kanto:rock-tunnel","johto:mahogany-town","johto:route-43","hoenn:mossdeep-city","sinnoh:solaceon-town","sinnoh:route-210","unova:route-8","unova:opelucid-city"],rows=ids.map(id=>routes.find(r=>r.id===id));for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}assert.equal(rows.reduce((n,r)=>n+r.items.length,0),59);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),81);assert.equal(rows[1].trainers.filter(t=>t.floor==='B1F').length,8);assert.equal(rows[6].trainers.filter(t=>t.name==='Ninja Boy Joel').length,1);assert.equal(rows[6].trainers.find(t=>t.id==='npc:sinnoh:route-210:joel-north').name,'Ninja Boy Bruce');assert.equal(rows[6].trainers.find(t=>t.id==='npc:sinnoh:route-210:joel-fog').name,'Ninja Boy Joel');assert.equal(rows[7].trainers.find(t=>t.name==='Rival Bianca').teamVariants.length,3);assert.ok(rows[8].trainers.filter(t=>!t.gymActivityId).every(t=>t.rematchListed===null));const gym=rows[8].trainers.find(t=>t.gymActivityId==='gym:Unova:7');assert.equal(gym.rematchListed,true);assert.equal(gym.rematchStages.length,5);});

test('six regional references preserve specific field access and incomplete coverage',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["johto:route-41","kanto:route-12","kanto:route-14","unova:tubeline-bridge","unova:route-9","hoenn:route-127"].map(id=>routes.find(r=>r.id===id));A.validate(routes);a.ok(rows.reduce((n,r)=>n+r.items.length,0)>=15);a.ok(rows.reduce((n,r)=>n+r.trainers.length,0)>=38);a.equal(rows[0].connections.find(x=>x.name==='Cianwood City').requires.join(','),'Surf');a.ok(rows[0].items.every(x=>x.requires.includes('Whirlpool')));a.ok(rows[4].coverage.items.includes('Partial'));a.ok(rows[5].coverage.trainers.includes('Partial'));for(const r of rows)a.equal(r.map.coordinates,null);});

test('four new references distinguish floors, optional routes, and disputed rewards',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["johto:route-44","johto:blackthorn-city","johto:ice-path","sinnoh:route-212"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),47);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),34);a.ok(rows[0].items.find(x=>x.id==='carbos').requirementsUnknown);a.equal(new Set(rows[2].items.map(x=>x.floor)).size,4);a.equal(rows[2].throughReview[0].requirementMode,'mandatory');a.equal(rows[3].trainers.filter(x=>x.note?.includes('Night only')).length,5);a.equal(rows[3].items.filter(x=>x.name==='Full Heal').length,2);});

test('five area records retain directional ledges, conditional gifts and expanded coverage',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["johto:route-45","kanto:route-16","sinnoh:route-213","sinnoh:pastoria-city","unova:route-11"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),45);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),40);a.ok(!rows[0].connections.some(c=>c.name==='Blackthorn City'));a.equal(rows[1].trainers.reduce((n,t)=>n+t.rematchStages.length,0),7);a.equal(rows[3].items.filter(i=>i.choiceGroup==='starter-mask').length,3);a.equal(rows[3].trainers.find(t=>t.name==='Rival Barry').teamVariants.length,3);a.equal(rows[4].trainers.length,4);});

test('new route batch preserves directional restrictions, underwater sectors and partial reference status',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["johto:route-46","kanto:route-17","hoenn:route-126","unova:route-18","unova:village-bridge"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),34);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),29);a.ok(!rows[0].connections.some(c=>c.name==='Route 45'));a.ok(rows[1].connections.every(c=>c.requires.includes('Bike')));a.ok(rows[2].items.every(i=>i.requires.includes('Dive')));a.equal(rows[2].items.filter(i=>i.name==='Green Shard').length,2);a.equal(rows[3].items.filter(i=>i.name==='Pearl').length,2);a.equal(rows[4].trainers.length,3);});

test('user-provided route pages add real items and distinct rival/rematch stages',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=['unova:route-10','unova:route-11'].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));a.equal(r.map.coordinates,null)}a.equal(rows[0].items.length,7);a.equal(rows[0].trainers.length,8);a.equal(rows[0].trainers.find(t=>t.name==='Rival Cheren').teamVariants.length,3);a.equal(rows[1].items.length,4);a.equal(rows[1].trainers.length,4);const rematch=rows[1].trainers.find(t=>t.name==='Pokémon Ranger Thalia').rematchStages[0];a.equal(rematch.listedReward,3024);a.equal(rematch.team.length,0);});

test('three area additions retain uncertain pickups, gym conflicts and bike sector',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["kanto:route-18","hoenn:sootopolis-city","sinnoh:route-214"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),13);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),23);a.equal(rows[0].connections.find(c=>c.name==='Route 17').requires[0],'Bike');a.ok(rows[1].items.find(i=>i.id==='water-pulse').requirementsUnknown);a.equal(rows[2].trainers.find(t=>t.name==='Psychic Abigail').listedReward,null);a.equal(rows[2].items.find(i=>i.id==='max-repel').requires,null);});

test('desktop PDF and four wiki references preserve stages, sector access and non-checkpoint random pools',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["hoenn:route-128","hoenn:route-129","sinnoh:route-215","unova:route-13","johto:dark-cave"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),37);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),32);a.equal(rows[0].trainers.flatMap(t=>t.rematchStages||[]).length,6);a.equal(rows[0].items.filter(i=>i.requires.includes('Dive')).length,2);a.equal(rows[3].randomRewardPools[0].items.length,27);a.equal(rows[4].randomRewardPools[0].items.reduce((n,i)=>n+i.rate,0),100);a.equal(rows[4].items.filter(i=>i.floor==='Route 31 side').length,7);a.equal(rows[4].items.filter(i=>i.floor==='Route 45 side').length,6);});

test('eight supplied desktop PDFs preserve fixed items, story encounter and rematch stages',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["kanto:route-15","unova:route-12","hoenn:route-125","sinnoh:valor-lakefront","kanto:route-19","johto:lake-of-rage","unova:village-bridge","hoenn:route-126"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows[0].trainers.filter(t=>t.floor==='Upper Road').length,3);a.equal(rows[2].trainers.find(t=>t.name==='Sailor Ernest').rematchStages.length,1);a.equal(rows[5].specialEncounters[0].team.length,3);a.equal(rows[5].trainers.length,3);a.ok(rows[5].trainers.every(t=>t.stageUnresolved&&t.listedReward===null));a.equal(rows[6].items.length,6);a.equal(rows[6].items.filter(i=>i.repeat==='Daily').length,2);a.equal(rows[7].trainers.find(t=>t.name==='Triathlete Pablo').rematchStages.length,2);});

test('four new area records retain separate sectors, waterfall access and named Elder team',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["kanto:route-20","hoenn:route-130","unova:route-14","johto:sprout-tower"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),10);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),26);a.equal(rows[0].trainers.filter(t=>t.floor==='East of Islands').length,4);a.equal(rows[0].throughReview.length,2);a.equal(rows[2].items.filter(i=>i.requires.includes('Waterfall')).length,3);a.equal(rows[3].trainers.find(t=>t.name==='Elder Li').team[2].species,'Hoothoot');});

test('five regional additions preserve snow access, repeated pickups and rival variants',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["hoenn:route-131","johto:burned-tower","sinnoh:route-216","sinnoh:route-217","unova:route-15"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),35);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),33);a.equal(rows[1].trainers.find(t=>t.name==='Rival Silver').teamVariants.length,3);a.equal(rows[2].items.filter(i=>i.requires?.includes('Rock Climb')).length,4);a.equal(rows[3].items.filter(i=>i.name==='Ultra Ball').length,3);a.ok(rows[3].items.find(i=>i.id==='icicle-plate').requirementsUnknown);a.equal(rows[4].items.length,5);});

test('seven supplied PDFs preserve one-way currents, separate story grunts and conflicting trade evidence',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["kanto:route-21","kanto:route-23","kanto:route-25","hoenn:pacifidlog-town","hoenn:route-132","sinnoh:veilstone-city","unova:route-15"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),33);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),38);a.ok(!rows[4].connections.some(c=>c.name==='Pacifidlog Town'));const grunts=rows[5].trainers.filter(t=>t.name==='Team Galactic Grunt');a.equal(grunts.length,2);a.notEqual(grunts[0].id,grunts[1].id);a.equal(rows[5].trainers.filter(t=>t.gymActivityId==='gym:Sinnoh:3').length,1);a.equal(rows[5].trainers.length,7);a.equal(rows[3].items.filter(i=>i.repeat==='Weekly').length,2);a.ok(rows[6].items.find(i=>i.id==='max-elixir').requirementsUnknown);});

test('westbound currents, snowpoint connections and expanded Route 21 sectors',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["hoenn:route-133","hoenn:route-134","kanto:cinnabar-island","sinnoh:acuity-lakefront","sinnoh:snowpoint-city","kanto:route-21"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.deepEqual(rows[0].connections.map(c=>c.name).join(','),'Route 134');a.equal(rows[1].connections.map(c=>c.name).join(','),'Slateport City');a.equal(rows[5].encounterSectors.reduce((n,s)=>n+s.rowCount,0),106);a.equal(rows[5].encounterSectors.reduce((n,s)=>n+s.hordeRowCount,0),13);a.equal(rows[5].items.length,1);a.equal(rows[5].trainers.length,9);});

test('seven new references keep Sunday gifts separate and incomplete tables explicit',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["unova:lacunosa-town","unova:undella-bay","johto:dragon-s-den","kanto:lavender-town","hoenn:route-122","hoenn:route-123","unova:undella-town"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.ok(rows.reduce((n,r)=>n+r.items.length,0)>=24);a.ok(rows.reduce((n,r)=>n+r.trainers.length,0)>=31);a.equal(rows[0].items.length,2);a.equal(rows[0].randomRewardPools[0].items.length,4);a.ok(rows[0].randomRewardPools[0].items.every(i=>i.rate===null));a.ok(!rows[1].connections.some(c=>c.name==='Pewter City'));a.ok(rows[2].items.find(i=>i.id==='dratini').requirementsUnknown);a.equal(rows[5].items.length,11);a.equal(rows[6].trainers.length,7);});

test('villa sequence, seasonal Cynthia, ledge pickups and five new references',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["unova:undella-town","hoenn:route-123","kanto:route-7","kanto:route-8","sinnoh:route-218","unova:route-17","hoenn:route-106"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.ok(rows.reduce((n,r)=>n+r.items.length,0)>=28);a.ok(rows.reduce((n,r)=>n+r.trainers.length,0)>=47);const cy=rows[0].trainers.find(t=>t.name==='Champion Cynthia');a.equal(cy.team.length,6);a.equal(cy.team[5].heldItem,'Yache Berry');a.ok(cy.stageUnresolved);a.equal(rows[0].trainers.filter(t=>!t.rematchListed).length,6);a.equal(rows[1].trainers.flatMap(t=>t.rematchStages||[]).length,6);a.equal(rows[1].items.filter(i=>i.name==='PP Up').length,2);a.equal(rows[4].throughReview.length,2);a.equal(rows[6].trainers.length,4);});

test('supplied Hoenn PDFs preserve rematch stages, cave floors and partial coverage',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["hoenn:route-105","hoenn:granite-cave","sinnoh:canalave-city","hoenn:route-107","hoenn:route-108","hoenn:dewford-town","hoenn:route-106"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),23);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),38);a.equal(rows[0].trainers.find(t=>t.name==='Ruin Maniac Andres').rematchStages.length,3);a.equal(rows[6].trainers.find(t=>t.name==='Fisherman Elliot').rematchStages.length,3);a.equal(rows[1].items.filter(i=>i.requires?.includes('Mach Bike')).length,3);a.equal(rows[1].items.filter(i=>i.name==='Everstone').length,2);a.equal(rows[6].items.length,4);a.equal(rows[3].trainers.length,6);});

test('city gates, underground bypasses, source conflicts and temple floors',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["kanto:fuchsia-city","kanto:celadon-city","kanto:underground-route-5-6","kanto:underground-route-7-8","hoenn:route-109","unova:marvelous-bridge","sinnoh:snowpoint-temple"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),48);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),32);a.ok(rows[0].items.find(i=>i.id==='strength').requirementsUnknown);a.ok(rows.slice(2,4).every(r=>r.connections.every(c=>c.requires.length===0)&&r.items.length===7));a.equal(rows[4].items.find(i=>i.id==='soda-pop').quantity,6);a.ok(rows[5].trainers[0].stageUnresolved);a.equal(rows[5].randomRewardPools[0].items.length,7);a.equal(rows[6].items.find(i=>i.id==='full-heal').floor,'B4F');});

test('six supplied PDFs and Black City correction preserve progress IDs and staged battles',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["hoenn:route-107","hoenn:route-108","hoenn:route-109","hoenn:dewford-town","kanto:celadon-city","unova:route-14","unova:route-15","kanto:saffron-city","hoenn:route-112","sinnoh:route-219","unova:black-city"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows[0].trainers.length,6);a.equal(rows[1].trainers.length,6);a.equal(rows[2].trainers.length,16);a.equal(rows.slice(0,3).flatMap(r=>r.trainers).flatMap(t=>t.rematchStages||[]).length,12);a.equal(rows[2].trainers.filter(t=>t.floor==='Seashore House').length,3);a.equal(rows[3].items.length,3);a.equal(rows[4].exchangeReferences[0].quantityVaries,true);a.ok(!rows[4].items.some(i=>i.name==='Prismatic Pearl'));a.ok(rows.slice(5,7).every(r=>r.connections.some(c=>c.name==='Black City')));a.equal(rows[7].items.length,6);a.equal(rows[7].items.filter(i=>i.choiceGroup==='saffron-dojo-gift').length,2);a.equal(rows[8].trainers.find(t=>t.name==='Hiker Trent').rematchStages.length,2);a.equal(rows[9].trainers.length,2);});


test('checkpoint 0.246 ten area updates retain desert gates, staged teams and partial coverage',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["hoenn:route-111","sinnoh:route-219","hoenn:route-113","hoenn:fallarbor-town","hoenn:lavaridge-town","sinnoh:route-220","sinnoh:route-221","johto:route-47","sinnoh:resort-area","unova:lostlorn-forest"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),55);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),64);a.equal(rows[0].trainers.filter(t=>t.floor==='Winstrate House').length,4);a.equal(rows[0].items.filter(i=>i.name==='Stardust').length,2);a.equal(rows[1].trainers.filter(t=>!t.rematchListed).length,2);a.equal(rows[5].items.length,4);a.equal(rows[6].trainers.length,6);a.equal(rows.flatMap(r=>r.trainers).flatMap(t=>t.rematchStages||[]).length,20);});


test('checkpoint 0.247 ten Sinnoh references retain sector gates, named boss, duplicate pickups and incomplete tables',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["sinnoh:route-222","sinnoh:route-223","sinnoh:route-224","sinnoh:route-225","sinnoh:route-227","sinnoh:route-228","sinnoh:route-230","sinnoh:sunyshore-city","sinnoh:celestic-town","sinnoh:floaroma-meadow"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),97);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),73);a.equal(rows.filter(r=>r.coverage.items.startsWith('Partial')).length,0);a.ok(rows[1].connections.find(c=>c.name==='Pokémon League').requires.includes('Waterfall'));a.equal(rows[2].items.filter(i=>i.name==='Pearl').length,2);a.equal(rows[2].items.find(i=>i.id==='big-pear').name,'Big Pearl');a.ok(!rows[2].items.find(i=>i.id==='big-pear').identityUnknown);a.equal(rows[8].trainers.find(t=>t.name==='Galactic Boss Cyrus').team[3].species,'Honchkrow');a.equal(rows[9].items.filter(i=>i.name==='Honey').length,7);a.equal(rows[9].items.find(i=>i.id==='honey-gift').quantity,10);});


test('checkpoint 0.248 ten supplied PDFs fill numbered Sinnoh routes and preserve story and conditional objectives',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["sinnoh:route-220","sinnoh:route-221","sinnoh:route-222","sinnoh:route-225","sinnoh:route-226","sinnoh:route-229","sinnoh:route-230","sinnoh:fight-area","johto:route-48","hoenn:weather-institute"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}for(let n=201;n<=230;n++)a.ok(routes.some(r=>r.id==='sinnoh:route-'+n));a.equal(rows.reduce((n,r)=>n+r.items.length,0),64);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),58);a.equal(rows[1].items.filter(i=>i.repeat==='Daily').length,3);a.ok(rows[2].items.find(i=>i.id==='full-restore').identityUnknown);a.equal(rows[2].items.filter(i=>i.alternativeRequires).length,3);a.equal(rows[5].items.find(i=>i.name==='Nugget').quantity,2);a.ok(rows[6].items.every(i=>i.requires.includes('Rock Smash')));a.equal(rows[7].trainers[1].team[2].species,'Jolteon');a.equal(rows[9].trainers.find(t=>t.name==='Aqua Admin Shelly').team.length,4);});


test('checkpoint 0.249 twelve area references complete numbered Johto routes and retain uncertain rematches and Barry variants',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["johto:route-27","johto:cliff-cave","sinnoh:survival-area","johto:route-26","johto:route-28","johto:tohjo-falls","johto:safari-zone-gate","johto:cliff-edge-gate","hoenn:fiery-path","hoenn:jagged-pass","sinnoh:fuego-ironworks","sinnoh:stark-mountain"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}for(let n=26;n<=48;n++)a.ok(routes.some(r=>r.id==='johto:route-'+n));a.equal(rows.reduce((n,r)=>n+r.items.length,0),62);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),50);a.equal(rows[0].trainers.filter(t=>t.rematchListed===null).length,12);a.equal(rows[2].trainers[0].teamVariants.length,3);a.ok(rows[2].trainers[0].teamVariants.every(v=>v.team.length===6&&v.species.length===6));a.equal(rows[2].trainers[0].rematchListed,false);a.equal(rows[3].trainers.flatMap(t=>t.rematchStages||[]).length,9);a.equal(rows[6].items.length,3);a.ok(rows[8].items.every(i=>i.requires.includes('Strength')));a.equal(rows[9].trainers.flatMap(t=>t.rematchStages||[]).length,4);});


test('checkpoint 0.250 eleven landmarks retain chamber objectives, random pools, floor labels and seasonal restrictions',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["johto:ruins-of-alph","hoenn:mt-chimney","sinnoh:old-chateau","sinnoh:solaceon-ruins","kanto:power-plant","hoenn:scorched-slab","unova:anville-town","johto:pokeathlon-dome","unova:moor-of-icirrus","unova:shopping-mall-nine","unova:challenger-s-cave"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),74);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),24);a.equal(rows[0].items.length,24);a.equal(rows[0].randomRewardPools[0].items.length,8);a.equal(rows[0].randomRewardPools[0].items.reduce((n,i)=>n+i.rate,0),100);a.equal(rows[0].items.filter(i=>i.floor==='Upper-right').length,4);a.equal(rows[2].items.filter(i=>i.floor==='2F').length,2);a.equal(rows[2].items.filter(i=>i.floor==='1F dining room').map(i=>i.id).sort().join(','),'big-pearl,honey,rare-candy');a.ok(rows[3].navigationNotes[0].includes('upper right, lower left'));a.ok(rows[4].connections[0].requires.includes('Surf'));a.equal(rows[8].items.filter(i=>i.note?.startsWith('Non-winter')).length,2);a.ok(rows[7].navigationNotes[0].includes('not implemented'));});


test('checkpoint 0.251 twelve area updates retain cumulative cave access and voluntary exchanges',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["hoenn:trainer-hill","johto:tohjo-falls","sinnoh:fuego-ironworks","sinnoh:stark-mountain","sinnoh:amity-square","johto:frontier-access","unova:desert-resort","kanto:seafoam-islands","sinnoh:lake-valor","sinnoh:lake-acuity","johto:glitter-lighthouse","hoenn:shoal-cave"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),79);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),45);a.equal(rows[0].items.length,0);a.ok(rows[0].navigationNotes[0].includes('not implemented'));a.equal(rows[2].exchangeReferences[0].outputs.length,4);a.equal(rows[3].items.length,22);a.equal(rows[3].trainers.length,19);a.equal(rows[3].trainers.filter(t=>!t.postStoryOnly).length,17);a.deepEqual(rows[3].trainers.filter(t=>t.postStoryOnly).map(t=>t.name).join('|'),'Commander Mars|Commander Jupiter');a.ok(rows[3].items.filter(i=>i.floor==='Interior 2').every(i=>i.requires.includes('Strength')&&i.requires.includes('Rock Smash')));a.equal(rows[8].trainers.find(t=>t.name==='Commander Saturn').team[3].species,'Toxicroak');a.equal(rows[11].items.find(i=>i.name==='Shoal Salt').quantity,4);a.ok(!rows[11].items.some(i=>i.name==='Shell Bell'));});


test('checkpoint 0.252 PDF references retain named bosses, store stock and nonfixed rewards',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["hoenn:mt-chimney","unova:shopping-mall-nine","unova:challenger-s-cave","unova:anville-town","sinnoh:amity-square","unova:desert-resort","hoenn:trainer-hill","johto:frontier-access","sinnoh:stark-mountain","sinnoh:maniac-tunnel","sinnoh:hallowed-tower","hoenn:mirage-tower"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows[0].trainers.find(t=>t.name==='Maxie').team.length,5);a.equal(rows[0].trainers.flatMap(t=>t.rematchStages||[]).length,4);a.equal(rows[1].items.length,2);a.ok(rows[1].shopReferences[2].items.includes('Earthquake'));a.equal(rows[2].items.length,14);a.equal(rows[2].randomRewardPools.reduce((n,p)=>n+p.items.length,0),36);a.equal(rows[3].exchangeReferences.length,3);a.equal(rows[8].trainers.length,19);});


test('checkpoint 0.253 eleven landmark references preserve separate floors, key chain and duplicate pickups',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["sinnoh:mt-coronet","johto:mt-mortar","hoenn:mt-pyre","hoenn:abandoned-ship","unova:giant-chasm","kanto:cerulean-cave","johto:bell-tower","johto:whirl-islands","sinnoh:wayward-cave","johto:bellchime-trail","sinnoh:spring-path"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}assertLegacyIds(a,rows,LEGACY_COVERAGE.landmarks);a.equal(rows[8].items.length,15);a.equal(rows[0].trainers.length,10);a.equal(rows[0].items.filter(i=>i.alternativeRequires).length,3);a.equal(rows[1].items.filter(i=>i.name==='Ultra Ball').length,3);a.equal(rows[3].items.filter(i=>i.name.startsWith('Room ')&&i.name.endsWith('Key')).length,4);a.equal(rows[3].trainers.flatMap(t=>t.rematchStages||[]).length,6);a.equal(rows[4].randomRewardPools[0].items.length,29);a.equal(rows[5].items.filter(i=>i.name==='Full Restore').length,2);a.equal(rows[8].connections[0].requires[0],'Cut');});


test('checkpoint 0.254 ten PDF areas preserve fossil alternatives, tower boss phases and story teams',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["johto:bell-tower","hoenn:mirage-tower","johto:whirl-islands","sinnoh:mt-coronet","unova:giant-chasm","johto:mt-mortar","hoenn:mt-pyre","hoenn:abandoned-ship","kanto:silph-co","johto:team-rocket-hq"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows[0].items.length,12);a.equal(rows[0].trainers[0].battlePhases.length,2);a.equal(A.completionSummary([rows[1]],{}).itemObjectives,1);a.equal(rows[8].items.length,32);a.equal(rows[8].trainers.find(t=>t.name==='Rival Gary').teamVariants.length,3);a.equal(rows[8].trainers.find(t=>t.name==='Boss Giovanni').team.length,5);a.equal(rows[9].items.length,11);a.equal(rows[9].trainers.find(t=>t.name==='Executive Ariana').partnerTeam.length,2);});


test('checkpoint 0.255 lighthouse source confirmation and Iron Island transport',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),l=routes.find(r=>r.id==='johto:glitter-lighthouse'),i=routes.find(r=>r.id==='sinnoh:iron-island');A.validate(routes);for(const r of [l,i])a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));a.equal(l.trainers.length,9);a.equal(l.trainers.find(t=>t.name==='Lass Connie').team.length,2);a.ok(l.trainers.every(t=>t.rematchListed===false));a.equal(l.layoutReferences.length,7);a.equal(i.layoutReferences.length,7);a.equal(i.connections[0].name,'Canalave City');a.equal(i.items.length,25);a.equal(i.items.filter(x=>x.id==="metal-coat-cave").length,1);a.equal(i.items.filter(x=>x.id==="nugget").length,1);a.equal(i.trainers.length,12);a.equal(i.trainers[0].id,'npc:sinnoh:iron-island:galactic-escort-finale');a.equal(i.trainers[0].team.length,0);a.equal(i.trainers[0].listedReward,null);for(const id of ['hidden-iron-plate','riley-hm-strength','riley-riolu-egg'])a.equal(i.items.filter(x=>x.id===id).length,1);a.equal(i.items.filter(x=>x.name==='Iron Plate').length,1);a.equal(i.items.filter(x=>x.name==='HM - Strength').length,1);a.ok(i.items.every(x=>x.requirementsUnknown===true));a.ok(i.coverage.items.includes('not independently verified'));});

test('checkpoint 0.256 Victory Roads retain source floors, access, and rival alternatives',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=['johto:victory-road','hoenn:victory-road','unova:victory-road'].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));a.equal(r.map.coordinates,null)}a.equal(rows.reduce((n,r)=>n+r.items.length,0),34);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),26);a.equal(rows[0].trainers[0].teamVariants.length,3);a.equal(rows[1].trainers.find(t=>t.name==='Wally').team[5].species,'Gallade');a.ok(rows[1].items.find(x=>x.name==='TM - Psychic').requires.includes('Surf'));a.ok(rows[2].navigationNotes.some(n=>n.includes('one-way')));});

test('checkpoint 0.257 landmark records, exclusive fossils and distinct floors',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["kanto:pokemon-mansion","kanto:s-s-anne","unova:relic-castle","unova:abundant-shrine","kanto:pokemon-tower","hoenn:new-mauville","hoenn:cave-of-origin","hoenn:seafloor-cavern"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows)a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));a.equal(rows.reduce((n,r)=>n+r.items.length,0),64);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),62);a.ok(rows[4].items.some(i=>i.id==='hm-defog'));a.equal(rows[2].items.filter(i=>i.choiceGroup==='relic-fossil').length,2);a.equal(rows[1].trainers.find(t=>t.name==='Rival Gary').teamVariants.length,3);a.equal(rows[5].items.length,5);a.ok(rows[7].connections[0].requires.includes('Dive'));});

test('checkpoint 0.258 hideout bosses, distinct floors and parent reward deduplication',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["kanto:rocket-game-corner","johto:goldenrod-tunnel","hoenn:magma-hideout","hoenn:aqua-hideout","hoenn:desert-underpass","hoenn:sealed-chamber","hoenn:artisan-cave","sinnoh:great-marsh","sinnoh:lake-verity","sinnoh:verity-lakefront","johto:global-terminal","johto:moomoo-farm"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows)a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));a.equal(rows.reduce((n,r)=>n+r.items.length,0),61);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),60);a.equal(rows[1].items.find(i=>i.id==='tm-sleep-talk-7').reportedUnavailable,true);a.equal(rows[1].items.find(i=>i.id==='tm-earth-power-warehouse').name,'TM - Earth Power');a.equal(rows[0].trainers.find(x=>x.name==='Boss Giovanni').team[0].species,'Kangaskhan');a.ok(!rows[1].items.some(x=>x.name==='Fashion Case'));a.equal(rows[1].trainers.find(x=>x.name==='Rival Silver').teamVariants.length,3);a.equal(rows[2].trainers.find(x=>x.name==='Maxie').team.length,5);a.equal(rows[3].items.find(x=>x.name==='Master Ball').quantity,1);a.equal(rows[4].items.length,0);a.equal(rows[11].items.length,0);});

test('checkpoint 0.259 Safari, League and Sevii reference integrity',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["kanto:safari-zone","johto:indigo-plateau","johto:safari-zone","johto:battle-frontier","johto:mt-silver","hoenn:battle-frontier","unova:pokemon-league","sinnoh:pokemon-league","sinnoh:pokemon-mansion","sinnoh:trophy-garden","sinnoh:sendoff-spring","kanto:four-island","kanto:icefall-cave","kanto:rocket-warehouse","kanto:altering-cave","hoenn:altering-cave-hoenn"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),31);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),23);a.equal(rows[0].items.length,13);a.equal(rows[1].trainers.length,5);a.equal(rows[6].trainers.filter(t=>!t.postStoryOnly).length,4);a.equal(rows[6].trainers.length,5);a.equal(rows[6].trainers.find(t=>t.postStoryOnly).name,'Champion Alder');a.equal(rows[13].items.filter(i=>i.name==='Net Ball').length,2);});

test('checkpoint 0.260 replacement PDF evidence preserves area objectives and layout labels',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["hoenn:mirage-tower","sinnoh:mt-coronet","johto:mt-mortar","hoenn:mt-pyre","hoenn:abandoned-ship","unova:giant-chasm","johto:bell-tower","johto:whirl-islands","kanto:silph-co","johto:team-rocket-hq"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));a.equal(r.map.coordinates,null)}a.equal(routes.find(r=>r.id==='johto:whirl-islands').layoutReferences.length,8);a.equal(routes.find(r=>r.id==='sinnoh:mt-coronet').layoutReferences.length,14);a.equal(routes.find(r=>r.id==='kanto:silph-co').layoutReferences.length,11);a.equal(routes.find(r=>r.id==='hoenn:mt-pyre').trainers.length,15);});

test('checkpoint 0.261 Sevii PDF items, corrected grunt and Gideon roster',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=['kanto:berry-forest','kanto:six-island','kanto:seven-island','kanto:rocket-warehouse'].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows)a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));a.equal(rows[0].items.length,17);a.deepEqual(Array.from(rows[0].items.find(i=>i.name==='Silver Powder').requires),['Surf','Cut']);a.equal(rows[0].items.filter(i=>i.repeat).length,0);a.equal(rows[1].items[0].name,'Leppa Berry');a.equal(rows[2].connections.length,2);a.equal(rows[3].trainers[2].team.length,2);a.equal(rows[3].trainers.find(t=>t.name==='Scientist Gideon').team.filter(p=>p.species==='Electrode').length,2);a.equal(rows[3].trainers.find(t=>t.name==='Scientist Gideon').listedReward,2544);});

test('checkpoint 0.262 Wayward Cave complete source item list',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),r=routes.find(x=>x.id==='sinnoh:wayward-cave');A.validate(routes);a.equal(r.items.length,15);a.ok(r.items.every(i=>i.quantity===1));a.equal(r.items.filter(i=>i.floor==='Secret Cave').length,6);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/sinnoh-wayward-cave.json'),'utf8'))));});

test('checkpoint 0.263 complete Victory Road and related owner PDFs',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["kanto:pokemon-tower","hoenn:new-mauville","hoenn:seafloor-cavern","sinnoh:victory-road","unova:p2-laboratory","hoenn:ever-grande-city"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows)a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));a.equal(rows[0].trainers.length,17);a.equal(rows[1].items.length,5);a.equal(rows[2].trainers.find(t=>t.name==='Aqua Admin Archie').team.length,5);a.equal(rows[3].items.length,28);a.equal(rows[3].trainers.length,28);a.equal(rows[3].source.subpages.length,4);a.equal(rows[4].items.length,2);});

test('checkpoint 0.264 Kanto and Johto sources and cave pickups',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["kanto:victory-road","johto:goldenrod-radio-tower","kanto:indigo-plateau","hoenn:sky-pillar","johto:mt-silver-cave","hoenn:artisan-cave","hoenn:sealed-chamber","sinnoh:great-marsh","johto:mt-silver","sinnoh:lake-verity"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows)a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));a.equal(rows[0].items.length,11);a.equal(rows[0].trainers.length,12);a.equal(rows[1].trainers.length,16);a.equal(rows[2].trainers.find(t=>t.name==='Champion Gary').teamVariants.length,3);a.equal(rows[5].items.length,6);a.equal(rows[8].trainers.length,0);a.match(rows[8].coverage.trainers,/No card table visible/);a.equal(rows[9].trainers.length,5);a.ok(rows[9].trainers.some(t=>t.name==='Commander Mars'));});

test('checkpoint 0.265 owner PDF references and cross-area deduplication',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["johto:embedded-tower","hoenn:safari-zone","hoenn:underwater","unova:poke-transfer-lab","sinnoh:distortion-world","unova:n-s-castle","sinnoh:spear-pillar","sinnoh:pokemon-league","unova:pokemon-league","sinnoh:sunyshore-city","hoenn:route-127"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows)a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));a.equal(rows[2].items.length,0);a.equal(rows[2].sourceItemReferences.length,9);a.equal(rows[5].items.length,5);a.equal(rows[5].trainers.length,2);a.equal(rows[6].trainers.filter(t=>t.battleGroup==='mars-jupiter').length,2);a.equal(rows[7].trainers[0].teamVariants.length,3);a.equal(rows[8].trainers.length,5);a.equal(rows[9].items.length,4);a.equal(rows[10].items[0].name,'Heart Scale');});

test('checkpoint 0.266 visual map evidence and disabled-source objectives',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["sinnoh:pal-park","sinnoh:turnback-cave","sinnoh:battle-frontier","kanto:mt-ember","sinnoh:sendoff-spring"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));a.equal(r.map.coordinates,null);a.equal(r.visualMapEvidence.artworkPublished,false)}a.equal(rows[0].items.length,0);a.equal(rows[2].visualMapEvidence.panels.length,0);a.equal(rows[3].visualMapEvidence.panels.length,11);a.equal(rows[3].items.length,7);a.equal(rows[3].trainers.length,5);});

test('checkpoint 0.267 source-image panel records are not verified game geometry',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["hoenn:abandoned-ship","johto:bell-tower","johto:goldenrod-radio-tower","hoenn:mirage-tower","sinnoh:mt-coronet","johto:mt-mortar","hoenn:mt-pyre","hoenn:seafloor-cavern","kanto:silph-co","johto:team-rocket-hq","kanto:victory-road","sinnoh:victory-road","johto:whirl-islands"].map(id=>routes.find(r=>r.id===id));A.validate(routes);a.equal(rows.reduce((n,r)=>n+r.visualMapEvidence.panelDetails.length,0),94);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(r.visualMapEvidence.artworkPublished,false);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));for(const p of r.visualMapEvidence.panelDetails){a.equal(p.tileGridStatus,'unverified');a.equal(p.portalsStatus,'unverified');for(const m of p.landmarks||[]){a.ok(m.x>=0&&m.x<p.width&&m.y>=0&&m.y<p.height)}}}});

test('actual Route 2 cave exit and Route 204 through guards distinguish entry from crossing',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const r2='kanto:route-2',cave='kanto:diglett-s-cave',pewter='kanto:pewter-city',viridian='kanto:viridian-city',forest='kanto:viridian-forest',jubilife='sinnoh:jubilife-city',floaroma='sinnoh:floaroma-town',r204='sinnoh:route-204';
 const p=(a,b,available)=>A.referencePath(routes,a,b,{available});
 assert.equal(p(cave,r2,[]).steps.length,1);
 for(const to of [pewter,viridian,forest]){
  assert.equal(p(cave,to,[]).status,'No sourced chain');
  const q=p(cave,to,['Cut']);assert.ok(q.required.includes('Cut'));assert.ok(q.throughWarnings.some(w=>w.requirementMode==='mandatory'));
 }
 assert.equal(p(viridian,pewter,[]).status,'Source-listed chain');
 assert.equal(p(jubilife,r204,[]).steps.length,1);
 assert.equal(p(jubilife,floaroma,[]).status,'No sourced chain');
 assert.equal(p(jubilife,floaroma,['Cut']).status,'No sourced chain');
 const q=p(jubilife,floaroma,['Rock Smash']);assert.ok(q.required.includes('Rock Smash'));assert.equal(q.throughWarnings[0].via,'Ravaged Path');
 assert.equal(p(floaroma,jubilife,[]).status,'No sourced chain');
 assert.equal(p(floaroma,jubilife,null).throughWarnings[0].requirementMode,'mandatory');
 for(const id of [r2,cave])assert.equal(JSON.stringify(routes.find(x=>x.id===id)),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+id.replace(':','-')+'.json'),'utf8'))));
});

test('Kanto Route 4 never routes backward through the eastern ledge; separate detours remain possible',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const cer='kanto:cerulean-city',r4='kanto:route-4',r3='kanto:route-3',moon='kanto:mt-moon',r24='kanto:route-24';
 const direct=routes.filter(r=>[cer,r4,r3,moon].includes(r.id));
 for(const available of [null,[],['Surf','Cut','Fly']]){
  for(const dest of [r3,moon])assert.equal(A.referencePath(direct,cer,dest,{available}).status,'No sourced chain');
 }
 assert.equal(A.referencePath(direct,cer,r4).steps.length,1);
 assert.equal(A.referencePath(direct,r3,cer).status,'Source-listed chain');
 for(const dest of [r3,moon]){
  const q=A.referencePath(routes,cer,dest);
  assert.ok(!q.steps.some((e,i)=>i>0&&q.steps[i-1].from===cer&&e.from===r4&&[r3,moon].includes(e.to)));
 }
 const water=A.referencePath(routes,r24,r4);
 assert.equal(water.steps.length,1);assert.ok(water.required.includes('Surf'));
 assert.equal(A.referencePath(routes.filter(r=>[r24,r4].includes(r.id)),r24,r4,{available:[]}).status,'No sourced chain');
 assert.equal(JSON.stringify(routes.find(r=>r.id===r4)),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/kanto-route-4.json'),'utf8'))));
});

test('Power Plant entrance retains Surf while exit-only backdoor remains a separate unreviewed onward connection',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const plant='kanto:power-plant',r10='kanto:route-10',pair=routes.filter(r=>[plant,r10].includes(r.id)),g=A.connections(pair);
 const inbound=g.edges.filter(e=>e.from===r10&&e.to===plant),outbound=g.edges.filter(e=>e.from===plant&&e.to===r10);
 assert.equal(inbound.length,1);assert.equal(inbound[0].requires.join(','),'Surf');assert.ok(inbound[0].direction.includes('main entrance'));
 assert.equal(outbound.length,2);assert.ok(outbound.some(e=>e.direction.includes('exit-only')&&e.requires===null));
 assert.equal(A.referencePath(pair,r10,plant,{available:[]}).status,'No sourced chain');
 assert.equal(A.referencePath(pair,r10,plant,{available:['Surf']}).steps.length,1);
 assert.equal(A.referencePath(pair,plant,r10,{available:[]}).status,'No sourced chain');
 assert.equal(A.referencePath(pair,plant,r10,{available:['Surf']}).steps[0].requires.join(','),'Surf');
 for(const id of [plant,r10])assert.equal(JSON.stringify(routes.find(r=>r.id===id)),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+id.replace(':','-')+'.json'),'utf8'))));
});

test('Kanto Snorlax references distinguish two separate blockades and optional Fly access',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const east=routes.find(r=>r.id==='kanto:route-12'),west=routes.find(r=>r.id==='kanto:route-16'),e='Route 12 Snorlax cleared',w='Route 16 Snorlax cleared';
 // Isolate named junctions; known approach access in this fixture isolates the actual through rules from unknown outdoor edges.
 const isolate=record=>[record,...record.connections.map(c=>({id:c.name,name:c.name,region:record.region,connections:[{name:record.name,requires:[]}]}))].map(r=>({...r,connections:r.connections.map(c=>({...c,requires:c.requires??[]}))}));
 const a=isolate(east),b=isolate(west);
 for(const [from,to] of [['Lavender Town','Route 13'],['Route 13','Lavender Town'],['Route 11','Lavender Town'],['Lavender Town','Route 11']]){
  assert.equal(A.referencePath(a,from,to,{available:[w,'Bike','Cut']}).status,'No sourced chain');
  assert.ok(A.referencePath(a,from,to,{available:[e]}).required.includes(e));
 }
 assert.equal(A.referencePath(b,'Celadon City','Route 17',{available:[e,'Bike','Cut']}).status,'No sourced chain');
 assert.equal(A.referencePath(b,'Celadon City','Route 17',{available:[w]}).status,'No sourced chain');
 assert.ok(A.referencePath(b,'Celadon City','Route 17',{available:[w,'Bike']}).required.includes(w));
 assert.equal(A.referencePath(b,'Celadon City',west.id,{available:[]}).steps.length,1);
 assert.equal(west.items.find(i=>i.id==='fly').requires.join(','),'Cut');
 assert.ok(A.travelRequirements(routes).includes(e));assert.ok(A.travelRequirements(routes).includes(w));
 for(const r of [east,west])assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));
});

test('Saffron Tea gates and distinct underground bypasses preserve normal walking and Cut-only pickups',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const gate='Saffron guards given Tea',id=x=>'kanto:'+x,city=id('saffron-city'),pairs=[['cerulean-city','route-5','vermilion-city','route-6','underground-route-5-6'],['celadon-city','route-7','lavender-town','route-8','underground-route-7-8']];
 const subset=routes.filter(r=>r.id===city||pairs.flat().map(id).includes(r.id));
 for(const [a,ra,b,rb,tunnel] of pairs){
  for(const [from,to] of [[a,b],[b,a]]){
   const q=A.referencePath(subset,id(from),id(to),{available:[]});
   assert.equal(q.status,'Source-listed chain');assert.ok(q.steps.some(e=>e.to===id(tunnel)));assert.ok(!q.steps.some(e=>e.to===city));assert.equal(q.required.length,0);
   const open=A.referencePath(subset,id(from),city,{available:[gate]});assert.equal(open.status,'Source-listed chain');assert.ok(open.required.includes(gate));
   assert.equal(A.referencePath(subset,id(from),city,{available:['Cut','Tea']}).status,'No sourced chain');
  }
  for(const route of [ra,rb]){assert.equal(A.referencePath(subset,city,id(route),{available:[]}).status,'No sourced chain');assert.equal(A.referencePath(subset,city,id(route),{available:[gate]}).steps.length,1)}
 }
 const r8=subset.find(r=>r.id===id('route-8'));assert.ok(r8.items.filter(i=>['rawst','lum','leppa'].includes(i.id)).every(i=>i.requires.includes('Cut')));
 assert.ok(A.travelRequirements(routes).includes(gate));
 for(const key of ["route-5","route-6","route-7","route-8","saffron-city","cerulean-city","vermilion-city","celadon-city","lavender-town"]){const r=routes.find(x=>x.id===id(key));assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/kanto-'+key+'.json'),'utf8'))))}
});


test('Hoenn Route 118 separates bank access from its Surf river crossing',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const ids=['hoenn:mauville-city','hoenn:route-118','hoenn:route-119','hoenn:route-123'];
 const rows=routes.filter(r=>ids.includes(r.id));assert.equal(rows.length,4);
 for(const r of rows)assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));
 const p=(a,b,available)=>A.referencePath(rows,'hoenn:'+a,'hoenn:'+b,{available});
 for(const e of ['route-119','route-123']){for(const [a,b] of [['mauville-city',e],[e,'mauville-city']]){assert.equal(p(a,b,[]).status,'No sourced chain');assert.equal(p(a,b,['Surf']).status,'Source-listed chain');assert.ok(p(a,b,null).required.includes('Surf'));}assert.equal(p(e,'route-118',[]).steps.length,1);assert.equal(p('route-118',e,[]).steps.length,1);}
 assert.equal(p('route-119','route-123',[]).steps.length,2);assert.equal(p('route-123','route-119',[]).steps.length,2);assert.equal(p('mauville-city','route-118',[]).steps.length,1);
});


test('Hoenn summit clearance, Magma Hideout and optional Fiery Path loot stay separate',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const ids=['hoenn:mt-chimney','hoenn:jagged-pass','hoenn:fiery-path','hoenn:route-112','hoenn:magma-hideout'];const rows=routes.filter(r=>ids.includes(r.id));assert.equal(rows.length,5);
 for(const r of rows)assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));
 const p=(a,b,available)=>A.referencePath(rows,'hoenn:'+a,'hoenn:'+b,{available}),maxie='Mt. Chimney Maxie defeated';
 assert.equal(p('mt-chimney','jagged-pass',[]).status,'No sourced chain');assert.equal(p('mt-chimney','jagged-pass',[maxie]).steps.length,1);assert.ok(p('mt-chimney','jagged-pass',null).required.includes(maxie));
 assert.equal(p('jagged-pass','mt-chimney',[]).status,'No sourced chain');assert.equal(p('jagged-pass','mt-chimney',['Acro Bike']).steps.length,1);assert.equal(p('jagged-pass','route-112',[]).steps.length,1);
 assert.equal(p('jagged-pass','magma-hideout',[]).status,'No sourced chain');assert.equal(p('jagged-pass','magma-hideout',['Magma Emblem']).steps.length,1);
 assert.equal(p('route-112','fiery-path',[]).steps.length,1);assert.equal(p('fiery-path','route-112',[]).steps.length,1);for(const item of rows.find(r=>r.id==='hoenn:fiery-path').items)assert.ok(item.requires.includes('Strength'));
 assert.ok(A.travelRequirements(routes).includes(maxie));assert.ok(A.travelRequirements(routes).includes('Magma Emblem'));
});


test('Hoenn Route 111 guards direct desert travel without gating south arrival or north approaches',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const ids=['hoenn:route-111','hoenn:route-112','hoenn:mauville-city','hoenn:route-113','hoenn:trainer-hill','hoenn:mirage-tower'];const rows=routes.filter(r=>ids.includes(r.id));assert.equal(rows.length,6);
 for(const r of rows)assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));
 const p=(a,b,available)=>A.referencePath(rows,'hoenn:'+a,'hoenn:'+b,{available});
 for(const south of ['mauville-city','trainer-hill']){for(const [a,b] of [[south,'route-112'],['route-112',south]]){assert.equal(p(a,b,[]).status,'No sourced chain');assert.equal(p(a,b,['Rock Smash']).steps.length,2);}for(const [a,b] of [[south,'route-113'],['route-113',south]]){assert.equal(p(a,b,['Rock Smash']).status,'No sourced chain');assert.equal(p(a,b,['Rock Smash','Go-Goggles']).steps.length,2);assert.ok(p(a,b,null).required.includes('Go-Goggles'));}assert.equal(p(south,'mirage-tower',['Go-Goggles']).status,'No sourced chain');assert.equal(p(south,'mirage-tower',['Rock Smash','Go-Goggles']).steps.length,2);}
 assert.equal(p('mauville-city','route-111',[]).steps.length,1);assert.equal(p('mauville-city','trainer-hill',[]).steps.length,2);assert.equal(p('route-113','route-112',[]).steps.length,2);assert.equal(p('route-112','route-113',[]).steps.length,2);assert.equal(p('route-113','mirage-tower',[]).status,'No sourced chain');
});


test('Hoenn coastal approach cannot bypass the Petalburg Woods split',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const rows=routes.filter(r=>['hoenn:route-105','hoenn:route-104','hoenn:rustboro-city','hoenn:petalburg-city'].includes(r.id));
 const route=rows.find(r=>r.id==='hoenn:route-104');assert.equal(JSON.stringify(route),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/hoenn-route-104.json'),'utf8'))));
 for(const [a,b] of [['route-105','rustboro-city'],['rustboro-city','route-105']]){const p=A.referencePath(rows,'hoenn:'+a,'hoenn:'+b);assert.equal(p.throughWarnings[0].via,'Petalburg Woods');assert.equal(A.referencePath(rows,'hoenn:'+a,'hoenn:'+b,{avoidUnreviewedThrough:true}).status,'No sourced chain');}
 for(const [a,b] of [['route-105','petalburg-city'],['petalburg-city','route-105']]){const p=A.referencePath(rows,'hoenn:'+a,'hoenn:'+b,{available:['Surf'],avoidUnreviewedThrough:true});assert.equal(p.steps.length,2);assert.equal(p.throughWarnings.length,0);}
});


test('reviewed multi-mouth itineraries preserve repeat visits and field gates',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');const id=x=>'hoenn:'+x;
 const rows=routes.filter(r=>['route-111','route-112','fiery-path','mauville-city','route-113','trainer-hill','mirage-tower'].map(id).includes(r.id));
 const r=rows.find(x=>x.id===id('route-111'));assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/hoenn-route-111.json'),'utf8'))));
 const p=(a,b,available,strict=false,rr=rows)=>A.referencePath(rr,id(a),id(b),{available,avoidUnreviewedThrough:strict});
 for(const a of ['mauville-city','trainer-hill'])for(const [from,to] of [[a,'route-113'],['route-113',a]]){const q=p(from,to,['Rock Smash']);assert.equal(q.status,'Source-listed chain');assert.equal(q.steps.length,6);assert.equal(q.steps.filter(e=>e.to===id('route-112')).length,2);assert.ok(q.steps.some(e=>e.to===id('fiery-path')));assert.ok(q.required.includes('Rock Smash')&&!q.required.includes('Go-Goggles'));assert.equal(q.unknownRequirements,false);assert.equal(p(from,to,[]).status,'No sourced chain');assert.equal(p(from,to,['Rock Smash'],true).steps.length,6);assert.equal(p(from,to,['Rock Smash','Go-Goggles']).steps.length,2);}
 assert.equal(p('mauville-city','route-113',['Rock Smash'],false,rows.filter(x=>x.id!==id('fiery-path'))).status,'No sourced chain');
});


test('Dark Cave reverse ledges block advisory travel and Coronet separates southern walking from summit clearance',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const jo=routes.filter(x=>['johto:dark-cave','johto:route-31','johto:route-45','johto:route-46'].includes(x.id));for(const a of ['route-31','route-46']){assert.equal(A.referencePath(jo,'johto:'+a,'johto:route-45').status,'No sourced chain');assert.equal(A.referencePath(jo,'johto:'+a,'johto:dark-cave').steps.length,1);}const down=A.referencePath(jo,'johto:route-45','johto:route-31');assert.equal(down.steps.length,2);assert.ok(down.required.includes('Surf'));
 const si=routes.filter(x=>['sinnoh:mt-coronet','sinnoh:route-207','sinnoh:route-208','sinnoh:spear-pillar'].includes(x.id)),p=(a,b,available)=>A.referencePath(si,'sinnoh:'+a,'sinnoh:'+b,{available}),gate='Galactic HQ cleared';
 for(const [a,b] of [['route-207','route-208'],['route-208','route-207']]){const x=p(a,b,[]);assert.equal(x.steps.length,2);assert.equal(x.unknownRequirements,false);assert.equal(x.required.length,0);assert.equal(p(a,'spear-pillar',['Surf','Strength','Rock Climb']).status,'No sourced chain');assert.equal(p(a,'spear-pillar',['Surf','Strength','Rock Climb',gate]).steps.length,2);}assert.ok(A.travelRequirements(routes).includes(gate));
 for(const id of ['johto:dark-cave','sinnoh:mt-coronet','sinnoh:route-208']){const r=routes.find(x=>x.id===id);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+id.replace(':','-')+'.json'),'utf8'))));}
});

test('Unova northern Route 4 and Route 8 bridge story gates remain directional and advisory until approaches are reviewed',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'unova:'+x;
 for(const [area,from,to,gate,names] of [
  ['route-4','castelia-city','nimbasa-city','Insect Badge',['castelia-city','route-4','nimbasa-city','desert-resort']],
  ['route-8','icirrus-city','tubeline-bridge','Dark Stone obtained',['icirrus-city','route-8','moor-of-icirrus','tubeline-bridge']],
  ['route-8','moor-of-icirrus','tubeline-bridge','Dark Stone obtained',['icirrus-city','route-8','moor-of-icirrus','tubeline-bridge']]
 ]){
  const subset=routes.filter(r=>names.map(id).includes(r.id)),r=subset.find(x=>x.id===id(area));
  assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/unova-'+area+'.json'),'utf8'))));
  const p=(a,b,options={})=>A.referencePath(subset,id(a),id(b),options);
  const q=p(from,to);assert.equal(q.status,'Source-listed chain');assert.ok(q.required.includes(gate));assert.equal(q.unknownRequirements,true);
  assert.equal(p(from,area).required.includes(gate),false);
  assert.equal(p(from,to,{available:[gate]}).status,'No sourced chain','Unreviewed approaches remain unresolved even with story access');
  assert.equal(p(to,from).required.includes(gate),false,'Do not infer a reverse story gate');
  const synthetic=subset.map(x=>({...x,connections:x.connections.map(c=>({...c,requires:[]}))}));
  assert.equal(A.referencePath(synthetic,id(from),id(to),{available:[]}).status,'No sourced chain');
  assert.equal(A.referencePath(synthetic,id(from),id(to),{available:[gate]}).status,'Source-listed chain');
 }
});

test('Route 210 story clearance is distinct from Defog and Twist Mountain badge does not certify seasonal traversal',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 for(const [region,area,from,to,gate,names] of [
  ['sinnoh','route-210','solaceon-town','celestic-town','Route 210 Psyduck cleared',['solaceon-town','route-210','route-215','celestic-town']],
  ['sinnoh','route-210','route-215','celestic-town','Route 210 Psyduck cleared',['solaceon-town','route-210','route-215','celestic-town']],
  ['unova','twist-mountain','route-7','icirrus-city','Jet Badge',['route-7','twist-mountain','icirrus-city']]
 ]){
  const id=x=>region+':'+x,subset=routes.filter(r=>names.map(id).includes(r.id)),r=subset.find(x=>x.id===id(area));
  assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+region+'-'+area+'.json'),'utf8'))));
  const p=(a,b,options={})=>A.referencePath(subset,id(a),id(b),options),q=p(from,to);
  assert.equal(q.status,'Source-listed chain');assert.deepEqual(q.required,[gate]);assert.equal(q.unknownRequirements,true);
  assert.equal(p(from,area).required.includes(gate),false);assert.equal(p(to,from).required.includes(gate),false);
  assert.equal(p(from,to,{available:[gate]}).status,'No sourced chain');
  const synthetic=subset.map(x=>({...x,connections:x.connections.map(c=>({...c,requires:[]}))}));
  assert.equal(A.referencePath(synthetic,id(from),id(to),{available:['Defog']}).status,'No sourced chain');
  assert.equal(A.referencePath(synthetic,id(from),id(to),{available:[gate]}).status,'Source-listed chain');
 }
});

test('Hoenn Route 119 separates the institute occupation and rival from partial area access',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'hoenn:'+x;
 const subset=routes.filter(r=>['route-118','route-119','weather-institute','fortree-city'].map(id).includes(r.id)),r=subset.find(x=>x.id===id('route-119'));
 assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/hoenn-route-119.json'),'utf8'))));
 const gates=['Weather Institute Aqua cleared','Route 119 rival defeated'],p=(a,b,o={})=>A.referencePath(subset,id(a),id(b),o);
 const synthetic=subset.map(x=>({...x,connections:x.connections.map(c=>({...c,requires:[]}))}));
 for(const from of ['route-118','weather-institute']){
  const q=p(from,'fortree-city'),s=available=>A.referencePath(synthetic,id(from),id('fortree-city'),{available});
  assert.equal(q.status,'Source-listed chain');assert.deepEqual(q.required,gates);assert.equal(q.unknownRequirements,true);
  assert.equal(p(from,'route-119').required.length,0);assert.equal(p('fortree-city',from).required.length,0);
  assert.equal(p(from,'fortree-city',{available:gates}).status,'No sourced chain');
  for(const available of [[],[gates[0]],[gates[1]]])assert.equal(s(available).status,'No sourced chain');
  assert.equal(s(gates).status,'Source-listed chain');
 }
});

test('Hoenn Scorched Slab Surf gate is scoped to the cave approach in both directions',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'hoenn:'+x;
 const pair=routes.filter(x=>[id('route-120'),id('scorched-slab')].includes(x.id)),r=pair.find(x=>x.id===id('route-120'));
 assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/hoenn-route-120.json'),'utf8'))));
 for(const [from,to] of [['route-120','scorched-slab'],['scorched-slab','route-120']]){
  const p=o=>A.referencePath(pair,id(from),id(to),o);
  assert.equal(p().status,'Source-listed chain');assert.deepEqual(p().required,['Surf']);
  assert.equal(p({available:[]}).status,'No sourced chain');assert.equal(p({available:['Surf']}).status,'Source-listed chain');
 }
 assert.equal(r.items.find(x=>x.id==='scope').requires,null);
 assert.equal(r.connections.find(x=>x.name==='Fortree City').requires,null);
 assert.equal(r.connections.find(x=>x.name==='Route 121').requires,null);
});

test('Reviewed forest and sea approaches preserve six explicit field-move gates in both directions',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const cases=[["sinnoh:eterna-forest","sinnoh:old-chateau","Cut"],["johto:cianwood-city","johto:route-41","Surf"],["hoenn:route-121","hoenn:route-122","Surf"],["hoenn:mossdeep-city","hoenn:route-124","Surf"],["hoenn:mossdeep-city","hoenn:route-125","Surf"],["hoenn:mossdeep-city","hoenn:route-127","Surf"]];
 for(const [from,to,gate] of cases){
  const pair=routes.filter(x=>[from,to].includes(x.id)),r=pair.find(x=>x.id===from);
  assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+from.replace(':','-')+'.json'),'utf8'))));
  for(const [a,b] of [[from,to],[to,from]]){
   const p=o=>A.referencePath(pair,a,b,o);
   assert.equal(p().status,'Source-listed chain');assert.deepEqual(p().required,[gate]);
   assert.equal(p({available:[]}).status,'No sourced chain');assert.equal(p({available:[gate]}).status,'Source-listed chain');
  }
 }
});

test('Lilycove ocean departures and Route 103 bank crossing have separate Surf gates',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'hoenn:'+x;
 for(const name of ['lilycove-city','route-103'])assert.equal(JSON.stringify(routes.find(x=>x.id===id(name))),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/hoenn-'+name+'.json'),'utf8'))));
 for(const to of ['route-124','aqua-hideout']){
  const pair=routes.filter(x=>[id('lilycove-city'),id(to)].includes(x.id));
  for(const [a,b] of [['lilycove-city',to],[to,'lilycove-city']]){
   const p=o=>A.referencePath(pair,id(a),id(b),o);
   const gate=to==='route-124'?'Lilycove Aqua Hideout cleared':'Slateport submarine theft witnessed',req=a==='lilycove-city'?['Surf',gate]:['Surf'];
   assert.equal(p().status,'Source-listed chain');assert.deepEqual(p().required,req);assert.equal(p({available:[]}).status,'No sourced chain');assert.equal(p({available:['Surf']}).status,a==='lilycove-city'?'No sourced chain':'Source-listed chain');assert.equal(p({available:req}).status,'Source-listed chain');
  }
 }
 const subset=routes.filter(x=>['route-103','route-110','oldale-town'].map(id).includes(x.id)).map(x=>({...x,connections:x.connections.map(c=>({...c,requires:[]}))}));
 const p=(a,b,o)=>A.referencePath(subset,id(a),id(b),o);
 for(const [a,b] of [['route-110','oldale-town'],['oldale-town','route-110']]){
  assert.equal(p(a,b).status,'Source-listed chain');assert.deepEqual(p(a,b).required,['Surf']);assert.equal(p(a,b,{available:[]}).status,'No sourced chain');assert.equal(p(a,b,{available:['Surf']}).status,'Source-listed chain');
 }
 for(const a of ['route-110','oldale-town'])assert.equal(p(a,'route-103',{available:[]}).status,'Source-listed chain');
});

test('Johto Route 35 direct shortcut requires Cut without gating National Park',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'johto:'+x;
 const pair=routes.filter(x=>['route-35','route-36'].map(id).includes(x.id)),r=pair.find(x=>x.id===id('route-35'));
 assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/johto-route-35.json'),'utf8'))));
 for(const [a,b] of [['route-35','route-36'],['route-36','route-35']]){
  const p=o=>A.referencePath(pair,id(a),id(b),o);
  assert.equal(p().status,'Source-listed chain');assert.deepEqual(p().required,['Cut']);assert.equal(p({available:[]}).status,'No sourced chain');assert.equal(p({available:['Cut']}).status,'Source-listed chain');
 }
 assert.equal(r.connections.find(x=>x.name==='National Park').requires,null);
 // Synthetic known-open park gates prove the shortcut cannot block a separate alternate path; actual gate status stays unknown.
 const subset=routes.filter(x=>['route-35','route-36','national-park'].map(id).includes(x.id)).map(x=>({...x,connections:x.connections.map(c=>({...c,requires:c.requires??[]}))}));
 for(const [a,b] of [['route-35','route-36'],['route-36','route-35']]){
  const p=A.referencePath(subset,id(a),id(b),{available:[]});assert.equal(p.status,'Source-listed chain');assert.ok(p.steps.some(e=>e.to===id('national-park')));assert.equal(p.required.length,0);
 }
});

test('Battle Frontier conventional Artisan Cave approach requires Surf without adding a Wailmer Pail HM',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'hoenn:'+x;
 const pair=routes.filter(x=>['battle-frontier','artisan-cave'].map(id).includes(x.id)),r=pair.find(x=>x.id===id('battle-frontier'));
 assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/hoenn-battle-frontier.json'),'utf8'))));
 for(const [a,b] of [['battle-frontier','artisan-cave'],['artisan-cave','battle-frontier']]){
  const p=o=>A.referencePath(pair,id(a),id(b),o);
  assert.equal(p().status,'Source-listed chain');assert.deepEqual(p().required,['Surf']);assert.equal(p({available:[]}).status,'No sourced chain');assert.equal(p({available:['Surf']}).status,'Source-listed chain');
 }
 assert.ok(r.navigationNotes.some(n=>n.includes('Wailmer Pail')&&n.includes('Sudowoodo')));
});

test('Sendoff Spring conventional cave approach requires Rock Climb, not blanket Surf',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'sinnoh:'+x;
 const pair=routes.filter(x=>['sendoff-spring','turnback-cave','spring-path'].map(id).includes(x.id)),r=pair.find(x=>x.id===id('sendoff-spring'));
 assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/sinnoh-sendoff-spring.json'),'utf8'))));
 const p=o=>A.referencePath(pair,id('sendoff-spring'),id('turnback-cave'),o);
 assert.equal(p().status,'Source-listed chain');assert.deepEqual(p().required,['Rock Climb']);
 assert.equal(p({available:[]}).status,'No sourced chain');
 assert.equal(p({available:['Surf']}).status,'No sourced chain');
 assert.equal(p({available:['Rock Climb']}).status,'Source-listed chain');
 assert.equal(r.connections.find(c=>c.name==='Spring Path').requires,null);
 assert.equal(pair.find(x=>x.id===id('turnback-cave')).connections.find(c=>c.name==='Sendoff Spring').requires,null);
 assert.ok(r.navigationNotes.some(n=>n.includes('post-League')&&n.includes('reverse traversal')));
});

test('Hoenn Route 128 waterfall ascent and southern League approach are separate gates',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'hoenn:'+x;
 const pair=routes.filter(x=>['route-128','ever-grande-city','route-127','route-129','seafloor-cavern','victory-road'].map(id).includes(x.id));
 for(const name of ['route-128','ever-grande-city'])assert.deepEqual(JSON.stringify(pair.find(x=>x.id===id(name))),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/hoenn-'+name+'.json'),'utf8'))));
 const p=(a,b,o)=>A.referencePath(pair,id(a),id(b),o);
 assert.equal(p('route-128','ever-grande-city',{available:['Surf']}).status,'No sourced chain');
 assert.deepEqual(p('route-128','ever-grande-city',{available:['Surf','Waterfall']}).required,['Surf','Waterfall']);
 for(const target of ['route-127','route-129'])assert.deepEqual(p('route-128',target,{available:['Surf']}).required,['Surf']);
 assert.deepEqual(p('route-128','seafloor-cavern',{available:['Surf','Dive']}).required,['Surf','Dive']);
 // Synthetic League target proves that the first arrival cannot shortcut the cave if this target is later added; no actual League access is promoted.
 const league={id:id('pokemon-league'),region:'Hoenn',name:'Pokémon League',connections:[]};
 const q=A.referencePath([...pair,league],id('route-128'),league.id);
 assert.equal(q.status,'Source-listed chain');assert.ok(q.steps.some(s=>s.to===id('victory-road')));assert.equal(q.unknownRequirements,true);
});

test('Johto Safari approach opens on Amphy healing, not potion possession or optional HMs',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'johto:'+x,gate="Jasmine's Amphy healed";
 const pair=routes.filter(x=>['cianwood-city','cliff-edge-gate','route-47','route-48','safari-zone-gate','safari-zone','route-41','embedded-tower'].map(id).includes(x.id)),p=(f,t,o)=>A.referencePath(pair,id(f),id(t),o);
 for(const name of ['cianwood-city','cliff-edge-gate','route-47'])assert.equal(JSON.stringify(pair.find(x=>x.id===id(name))),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/johto-'+name+'.json'),'utf8'))));
 for(const start of ['cianwood-city','cliff-edge-gate']){
  assert.equal(p(start,'route-48',{available:[]}).status,'No sourced chain');
  assert.equal(p(start,'route-48',{available:['SecretPotion']}).status,'No sourced chain');
  assert.equal(p(start,'route-48',{available:[gate]}).status,'Source-listed chain');
  assert.deepEqual(p(start,'route-48',{available:[gate]}).required,[gate]);
 }
 assert.deepEqual(p('cianwood-city','safari-zone-gate',{available:[gate]}).required,[gate]);
 assert.deepEqual(p('cianwood-city','route-41',{available:['Surf']}).required,['Surf']);
 assert.equal(p('route-47','embedded-tower',{available:[]}).status,'No sourced chain');
 assert.equal(pair.find(x=>x.id===id('safari-zone-gate')).connections.find(x=>x.name==='Safari Zone').requires,null);
});

test('Lilycove submarine and Wailmer story requirements are independent and directional',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'hoenn:'+x;
 const subset=routes.filter(x=>['lilycove-city','route-124','aqua-hideout'].map(id).includes(x.id)),p=(a,b,o)=>A.referencePath(subset,id(a),id(b),o);
 const theft='Slateport submarine theft witnessed',clear='Lilycove Aqua Hideout cleared';
 assert.equal(p('lilycove-city','route-124',{available:['Surf',theft]}).status,'No sourced chain');
 assert.deepEqual(p('lilycove-city','route-124',{available:['Surf',theft,clear]}).required,['Surf',clear]);
 assert.equal(p('lilycove-city','aqua-hideout',{available:['Surf',clear]}).status,'No sourced chain');
 assert.deepEqual(p('lilycove-city','aqua-hideout',{available:['Surf',theft]}).required,['Surf',theft]);
 for(const start of ['route-124','aqua-hideout'])assert.deepEqual(p(start,'lilycove-city',{available:['Surf']}).required,['Surf']);
});

test('Sky Pillar story tower access is distinct from Route 131 ocean traversal',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'hoenn:'+x;
 const pair=routes.filter(x=>['route-131','sky-pillar','route-130','pacifidlog-town'].map(id).includes(x.id)),p=(a,b,o)=>A.referencePath(pair,id(a),id(b),o),gate='Wallace directed player to Sky Pillar';
 for(const name of ['route-131','sky-pillar'])assert.equal(JSON.stringify(pair.find(x=>x.id===id(name))),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/hoenn-'+name+'.json'),'utf8'))));
 assert.deepEqual(p('route-131','sky-pillar').required,['Surf',gate]);
 assert.equal(p('route-131','sky-pillar',{available:['Surf']}).status,'No sourced chain');
 assert.equal(p('route-131','sky-pillar',{available:[gate]}).status,'No sourced chain');
 assert.equal(p('route-131','sky-pillar',{available:['Surf',gate]}).status,'Source-listed chain');
 for(const x of ['route-130','pacifidlog-town']){
  assert.equal(p('route-131',x,{available:['Surf']}).status,'Source-listed chain');
  assert.deepEqual(p('route-131',x,{available:['Surf']}).required,['Surf']);
 }
 assert.equal(pair.find(x=>x.id===id('sky-pillar')).connections.find(c=>c.name==='Route 131').requires,null);
});

test('Route 123 keeps western Berry Master and eastern Surf approaches separate',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'hoenn:'+x;
 const rows=routes.filter(x=>['route-118','route-122','route-123'].map(id).includes(x.id)),p=(a,b,available)=>A.referencePath(rows,id(a),id(b),{available});
 for(const r of rows)assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));
 assert.deepEqual(p('route-118','route-123',[]).required,[]);
 assert.match(p('route-118','route-123',[]).steps[0].direction,/western Berry Master/);
 assert.equal(p('route-122','route-123',[]).status,'No sourced chain');
 assert.deepEqual(p('route-122','route-123',['Surf']).required,['Surf']);
 assert.match(p('route-122','route-123',['Surf']).steps[0].direction,/eastern section/);
 assert.equal(p('route-122','route-118',['Surf']).steps.length,2);
 assert.equal(p('route-118','route-122',['Surf']).status,'No sourced chain');
 assert.equal(p('route-123','route-122',['Surf']).status,'No sourced chain');
});

test('Acuity Lakefront road remains open before the separate Rock Climb lake ascent',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'sinnoh:'+x;
 const rows=routes.filter(x=>['acuity-lakefront','lake-acuity','route-217','snowpoint-city'].map(id).includes(x.id)),p=(a,b,available)=>A.referencePath(rows,id(a),id(b),{available});
 for(const r of rows)assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));
 assert.deepEqual(p('route-217','snowpoint-city',[]).required,[]);
 assert.equal(p('route-217','snowpoint-city',[]).steps.length,2);
 assert.equal(p('snowpoint-city','acuity-lakefront',[]).status,'Source-listed chain');
 for(const a of ['route-217','snowpoint-city','acuity-lakefront']){
  assert.equal(p(a,'lake-acuity',[]).status,'No sourced chain');
  assert.deepEqual(p(a,'lake-acuity',['Rock Climb']).required,['Rock Climb']);
 }
 assert.deepEqual(p('lake-acuity','acuity-lakefront',['Rock Climb']).required,['Rock Climb']);
 assert.equal(rows.find(r=>r.id===id('acuity-lakefront')).connections.find(c=>c.name==='Route 217').requires,null);
});

test('Route 103 east bank is reachable on foot without implying river or cave access',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'hoenn:'+x;
 const rows=routes.filter(x=>['route-110','route-103','oldale-town','altering-cave-hoenn'].map(id).includes(x.id)),p=(a,b,available)=>A.referencePath(rows,id(a),id(b),{available});
 for(const r of rows)assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));
 assert.deepEqual(p('route-110','route-103',[]).required,[]);
 assert.match(p('route-110','route-103',[]).steps[0].direction,/eastern bank/);
 assert.deepEqual(p('oldale-town','route-103',[]).required,[]);
 for(const [a,b] of [['route-110','oldale-town'],['oldale-town','route-110']]){
  assert.equal(p(a,b,[]).status,'No sourced chain');
  assert.deepEqual(p(a,b,['Surf']).required,['Surf']);
  assert.equal(p(a,b,['Surf']).steps.length,2);
 }
 for(const a of ['oldale-town','route-110','route-103']){
  assert.equal(p(a,'altering-cave-hoenn',[]).status,'No sourced chain');
  assert.equal(p(a,'altering-cave-hoenn',['Surf']).status,'No sourced chain');
 }
 assert.equal(p('route-103','altering-cave-hoenn',null).unknownRequirements,true);
});

test('Route 230 shore arrivals do not imply a Surf-free sea crossing',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'sinnoh:'+x;
 const rows=routes.filter(x=>['fight-area','route-229','route-230'].map(id).includes(x.id)),p=(a,b,available)=>A.referencePath(rows,id(a),id(b),{available});
 for(const r of rows)assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));
 for(const a of ['fight-area','route-229']){
  assert.deepEqual(p(a,'route-230',[]).required,[]);
  assert.equal(p(a,'route-230',[]).status,'Source-listed chain');
 }
 const synthetic=rows.map(r=>r.id===id('route-230')?{...r,connections:r.connections.map(c=>({...c,requires:[]}))}:r);
 for(const [a,b] of [['fight-area','route-229'],['route-229','fight-area']]){
  assert.equal(p(a,b,[]).status,'No sourced chain');
  assert.deepEqual(p(a,b,['Surf']).required,['Surf']);
  assert.equal(p(a,b,['Surf']).steps.length,2);
  assert.equal(p(a,b,['Surf']).throughWarnings[0].requirementMode,'mandatory');
  assert.equal(A.referencePath(synthetic,id(a),id(b),{available:[]}).status,'No sourced chain');
 }
});

test('Route 227 southern arrival is separate from the Stark Mountain bicycle crossing',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'sinnoh:'+x;
 const rows=routes.filter(x=>['route-226','route-227','stark-mountain'].map(id).includes(x.id)),p=(a,b,available,rr=rows)=>A.referencePath(rr,id(a),id(b),{available});
 for(const r of rows)assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));
 assert.deepEqual(p('route-226','route-227',[]).required,[]);
 assert.equal(p('route-226','route-227',[]).status,'Source-listed chain');
 assert.equal(p('route-226','stark-mountain',[]).status,'No sourced chain');
 assert.deepEqual(p('route-226','stark-mountain',['Bike']).required,['Bike']);
 assert.equal(p('route-226','stark-mountain',['Bike']).steps.length,2);
 assert.equal(p('route-226','stark-mountain',['Bike']).throughWarnings[0].requirementMode,'mandatory');
 assert.equal(p('route-226','stark-mountain',['Rock Climb']).status,'No sourced chain');
 const synthetic=rows.map(x=>x.id===id('route-227')?{...x,connections:x.connections.map(c=>({...c,requires:[]}))}:x);
 assert.equal(p('route-226','stark-mountain',[],synthetic).status,'No sourced chain');
 assert.equal(p('stark-mountain','route-227',[]).status,'No sourced chain');
 assert.deepEqual(Array.from(rows.find(x=>x.id===id('route-227')).connections.find(c=>c.name==='Route 226').requires),['Bike']);
});

test('Dragon’s Den entry needs Clair victory and Surf, not Rising Badge or Whirlpool',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'johto:'+x;
 const rows=routes.filter(x=>['blackthorn-city','dragon-s-den','blackthorn-gym','ice-path','route-45'].map(id).includes(x.id)),p=(available)=>A.referencePath(rows,id('blackthorn-city'),id('dragon-s-den'),{available});
 const city=rows.find(x=>x.id===id('blackthorn-city'));
 assert.equal(JSON.stringify(city),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/johto-blackthorn-city.json'),'utf8'))));
 for(const access of [[],['Surf'],['Clair defeated'],['Surf','Whirlpool'],['Surf','Rising Badge']])assert.equal(p(access).status,'No sourced chain');
 for(const access of [['Surf','Clair defeated'],['Surf','Clair defeated','Whirlpool']]){
  assert.equal(p(access).status,'Source-listed chain');
  assert.deepEqual(Array.from(p(access).required),['Surf','Clair defeated']);
 }
 assert.deepEqual(Array.from(p(null).required),['Surf','Clair defeated']);
 assert.equal(rows.find(r=>r.id===id('dragon-s-den')).connections[0].requires,null);
});


test('recorded Clair trainer completion supplies the Dragon’s Den story requirement without persisting an extra selection',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const rows=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),from='johto:blackthorn-city',to='johto:dragon-s-den';
 const city=rows.find(x=>x.id===from),t=city.trainers.find(x=>x.name==='Gym Leader Clair'),k=JSON.stringify([from,'trainers',t.id]);
 const run=c=>A.referencePath(rows,from,to,{available:['Surf',...A.recordedTravelRequirements(rows,c)]}).status;
 assert.deepEqual(A.recordedTravelRequirements(rows,{}),[]);assert.equal(run({}),'No sourced chain');
 const marked=A.setCompletion(city,'trainers',t.id,{},true);
 assert.deepEqual(A.recordedTravelRequirements(rows,marked),['Clair defeated']);assert.equal(run(marked),'Source-listed chain');
 assert.equal(run(A.setCompletion(city,'trainers',t.id,marked,false)),'No sourced chain');
 assert.equal(run({[k]:'true'}),'No sourced chain');
 assert.deepEqual(A.recordedTravelRequirements(rows.filter(x=>x.id!==from),marked),[]);
 assert.deepEqual(A.recordedTravelRequirements([...rows,city],marked),[]);
 assert.deepEqual(A.recordedTravelRequirements(rows,{[JSON.stringify([from,'items',t.id])]:true}),[]);
 assert.equal(A.referencePath(rows,from,to,{available:A.recordedTravelRequirements(rows,marked)}).status,'No sourced chain');
 const src=fs.readFileSync(path.join(__dirname,'../v5-route-library-ui.js'),'utf8');
 assert.match(src,/recorded=A\.recordedTravelRequirements\(rs,checks\(\)\)/);
 assert.match(src,/!recorded\.includes\(x\)&&f\['hm'\+i\]===true/);
});

test('historical rematch guide reports remain identity-scoped and separate from eligibility or payout',()=>{
 const a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ids=["unova:shopping-mall-nine","unova:route-10","unova:route-13","sinnoh:route-214","sinnoh:route-215","sinnoh:route-222","sinnoh:route-212","sinnoh:route-226","sinnoh:route-225","sinnoh:route-210","sinnoh:route-229"];
 const routes=ids.map(id=>JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+id.replace(':','-')+'.json'),'utf8'))),before=JSON.stringify(routes),q=A.rematchGuideReview(routes);
 a.equal(q.length,26);a.equal(new Set(q.map(x=>x.trainerId)).size,26);a.equal(q.filter(x=>x.differentPayouts).length,12);
 const r=routes.find(x=>x.id==='sinnoh:route-214'),t=r.trainers.find(x=>x.name==='PI Carlos'),stages=JSON.stringify(A.battleStages(t)),lead=A.rematchGuideReference(r,t);
 a.deepEqual(lead.reports.map(x=>x.payout),[9000,9000]);a.equal(lead.listedEligibility,t.rematchListed);a.equal(lead.differentPayouts,false);a.equal(A.rematchGuideReference({...r,id:'sinnoh:route-215'},t),null);a.equal(A.rematchGuideReference({...r,trainers:[...r.trainers,{...t,id:'other'}]},t),null);a.equal(A.rematchGuideReference(r,{...t,id:'wrong'}),null);a.equal(JSON.stringify(A.battleStages(t)),stages);a.equal(JSON.stringify(routes),before);
 const u=routes.find(x=>x.id==='unova:route-10'),j=u.trainers.find(x=>x.name==='Ace Trainer Johan');a.equal(A.rematchGuideReference(u,j).differentPayouts,true);a.equal(A.rematchGuideReference(u,j).eligibilityConflict,true);
 const html=fs.readFileSync(path.join(__dirname,'../v5-route-library-ui.js'),'utf8');a.ok(html.includes('+rematchGuideReviewPanel()'));a.ok(html.includes('+rematchGuidePanel(r,t)'));
});

test('strict crossing access requires explicit nonempty mandatory requirements and known directed approaches',()=>{
 const a=require('node:assert/strict'),r=(id,connections,throughReview=[])=>({id,name:id,region:'Test',connections:connections.map(name=>({name,requires:[]})),throughReview});
 const rule={from:'A',to:'C',via:'barrier',requires:['Bicycle'],requirementMode:'mandatory',note:'Listed crossing'};
 for(const [mode,req,available] of [['mandatory',[],['Bike']],['alternative',['Bicycle'],['Bike']],['unresolved',['Bicycle'],['Bike']],['blocked',['Bicycle'],['Bike']]]){
  const rows=[r('A',['B']),r('B',['C'],[{...rule,requires:req,requirementMode:mode}]),r('C',[])];
  a.equal(A.referencePath(rows,'A','C',{available,avoidUnreviewedThrough:true}).status,'No sourced chain');
 }
 const rows=[r('A',['B']),{...r('B',['C'],[rule]),connections:[{name:'C',requires:null}]},r('C',[])];
 a.equal(A.referencePath(rows,'A','C',{available:['Bike'],avoidUnreviewedThrough:true}).status,'No sourced chain');
});


test('strict Kanto forest crossing selects exact north or south exit without Cut, never a tile route',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const id=x=>'kanto:'+x,ids=['pallet-town','route-1','viridian-city','route-2','viridian-forest','pewter-city','diglett-s-cave'].map(id),rows=routes.filter(r=>ids.includes(r.id)),p=(a,b,rr=rows)=>A.referencePath(rr,id(a),id(b),{available:[],avoidUnreviewedThrough:true});
 for(const [from,to,exit] of [['viridian-city','pewter-city','north exit'],['pewter-city','viridian-city','south exit']]){const q=p(from,to);assert.equal(q.status,'Source-listed chain');assert.deepEqual(q.steps.map(e=>e.to),['route-2','viridian-forest','route-2',to].map(id));assert.equal(q.steps[2].direction,exit);assert.deepEqual(q.required,[]);assert.equal(q.unknownRequirements,false);assert.deepEqual(q.throughWarnings,[]);}
 const full=p('pallet-town','pewter-city');assert.deepEqual(full.steps.map(e=>e.to),['route-1','viridian-city','route-2','viridian-forest','route-2','pewter-city'].map(id));assert.equal(p('diglett-s-cave','pewter-city').status,'No sourced chain');
 const r2=rows.find(r=>r.id===id('route-2'));assert.equal(r2.map.coordinates,null);assert.equal(JSON.stringify(r2),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/kanto-route-2.json'),'utf8'))));
 const altered=rows.map(r=>r.id===id('viridian-forest')?{...r,connections:r.connections.filter(e=>e.direction!=='north exit')}:r);assert.equal(p('viridian-city','pewter-city',altered).status,'No sourced chain');assert.equal(p('pewter-city','viridian-city',altered).status,'Source-listed chain');
 const ambiguous=rows.map(r=>r.id===id('viridian-forest')?{...r,connections:[...r.connections,r.connections.find(e=>e.direction==='north exit')]}:r);assert.equal(p('viridian-city','pewter-city',ambiguous).status,'No sourced chain');
});

test('Kanto Mt. Moon crossing requires Brock, selects cave mouths, and preserves one-way ledge',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),a=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const id=x=>'kanto:'+x,rows=routes,city=rows.find(r=>r.id===id('pewter-city')),trainer=city.trainers.find(t=>t.id==='npc:kanto:pewter-city:gym-leader-brock'),key=JSON.stringify([city.id,'trainers',trainer.id]),marked=A.setCompletion(city,'trainers',trainer.id,{},true),gate=A.recordedTravelRequirements(rows,marked),p=(f,t,h=gate,rr=rows)=>A.referencePath(rr,id(f),id(t),{available:h,avoidUnreviewedThrough:true});
 a.deepEqual(gate,['Brock defeated']);a.deepEqual(A.recordedTravelRequirements(rows,{}),[]);a.deepEqual(A.recordedTravelRequirements(rows,{[key]:'true'}),[]);a.deepEqual(A.recordedTravelRequirements(rows,{[JSON.stringify([city.id,'items',trainer.id])]:true}),[]);a.deepEqual(A.recordedTravelRequirements([...rows,city],marked),[]);
 a.deepEqual(A.recordedTravelRequirements(rows.map(r=>r===city?{...r,trainers:[...r.trainers,{...trainer,name:'Unknown'}]}:r),marked),[]);a.deepEqual(A.recordedTravelRequirements(rows,A.setCompletion(city,'trainers',trainer.id,marked,false)),[]);
 const q=p('pewter-city','cerulean-city');a.equal(q.status,'Source-listed chain');a.deepEqual(q.steps.map(x=>x.to),['route-3','route-4','mt-moon','route-4','cerulean-city'].map(id));a.deepEqual(q.required,['Brock defeated']);a.equal(q.unknownRequirements,false);a.deepEqual(q.throughWarnings,[]);
 a.equal(p('pewter-city','cerulean-city',[]).status,'No sourced chain');a.equal(p('route-3','cerulean-city',[]).status,'No sourced chain');a.equal(p('route-3','cerulean-city').status,'Source-listed chain');a.equal(p('route-4','cerulean-city').status,'No sourced chain');a.equal(p('cerulean-city','pewter-city').status,'No sourced chain');
 const alter=(which,fn)=>rows.map(r=>r.id===id(which)?fn(r):r);
 a.equal(p('pewter-city','cerulean-city',gate,alter('mt-moon',r=>({...r,connections:[]}))).status,'No sourced chain');a.equal(p('pewter-city','cerulean-city',gate,alter('mt-moon',r=>({...r,connections:[...r.connections,...r.connections]}))).status,'No sourced chain');a.equal(p('pewter-city','cerulean-city',gate,alter('mt-moon',r=>({...r,connections:r.connections.map(c=>({...c,requires:['Surf']}))}))).status,'No sourced chain');
 a.equal(p('pewter-city','cerulean-city',gate,alter('route-4',r=>({...r,throughReview:[...r.throughReview,{from:'Route 3',to:'Mt. Moon',requirementMode:'blocked'}]}))).status,'No sourced chain');
 a.equal(p('pallet-town','pewter-city',[]).status,'Source-listed chain');const r3=rows.find(r=>r.id===id('route-3'));a.equal(r3.map.coordinates,null);a.equal(JSON.stringify(r3),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/kanto-route-3.json'),'utf8'))));
});

test('Kanto forward Rock Tunnel crossing uses Cut and separate cave mouths without inventing Flash gate',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),a=require('node:assert/strict'),rows=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const id=x=>'kanto:'+x,p=(f,t,h=['Cut'],rr=rows)=>A.referencePath(rr,id(f),id(t),{available:h,avoidUnreviewedThrough:true}),q=p('cerulean-city','lavender-town');
 a.equal(q.status,'Source-listed chain');a.deepEqual(q.steps.map(e=>e.to),['route-9','route-10','rock-tunnel','route-10','lavender-town'].map(id));a.deepEqual(q.required,['Cut']);a.equal(q.unknownRequirements,false);a.deepEqual(q.throughWarnings,[]);a.equal(q.steps[2].direction,'north cave entrance');a.equal(q.steps[3].direction,'south cave exit');
 a.equal(p('cerulean-city','lavender-town',[]).status,'No sourced chain');a.equal(p('cerulean-city','lavender-town',['Flash']).status,'No sourced chain');a.equal(p('cerulean-city','lavender-town',['Cut','Flash']).status,'Source-listed chain');a.equal(p('route-9','lavender-town').status,'Source-listed chain');a.equal(p('lavender-town','cerulean-city').status,'No sourced chain');a.equal(p('route-10','lavender-town').status,'No sourced chain');
 const alter=(which,fn)=>rows.map(r=>r.id===id(which)?fn(r):r);
 a.equal(p('cerulean-city','lavender-town',['Cut'],alter('rock-tunnel',r=>({...r,connections:[]}))).status,'No sourced chain');a.equal(p('cerulean-city','lavender-town',['Cut'],alter('rock-tunnel',r=>({...r,connections:[...r.connections,...r.connections]}))).status,'No sourced chain');a.equal(p('cerulean-city','lavender-town',['Cut'],alter('rock-tunnel',r=>({...r,connections:r.connections.map(c=>({...c,requires:['Surf']}))}))).status,'No sourced chain');
 a.equal(p('cerulean-city','lavender-town',['Cut'],alter('route-10',r=>({...r,throughReview:[...r.throughReview,{from:'Route 9',to:'Rock Tunnel',requirementMode:'blocked'}]}))).status,'No sourced chain');
 a.equal(p('pallet-town','pewter-city',[]).status,'Source-listed chain');a.equal(p('pewter-city','cerulean-city',['Brock defeated']).status,'Source-listed chain');
 for(const x of ['cerulean-city','route-9']){const r=rows.find(r=>r.id===id(x));a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/kanto-'+x+'.json'),'utf8'))));}
});

test('Kanto forward Cycling Road crossing requires independent western Snorlax clearance and Bike',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),a=require('node:assert/strict'),rows=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const id=x=>'kanto:'+x,gate=['Route 16 Snorlax cleared','Bike'],p=(f,t,h=gate,rr=rows)=>A.referencePath(rr,id(f),id(t),{available:h,avoidUnreviewedThrough:true}),q=p('celadon-city','fuchsia-city');
 a.equal(q.status,'Source-listed chain');a.deepEqual(q.steps.map(e=>e.to),['route-16','route-17','route-18','fuchsia-city'].map(id));a.deepEqual(new Set(q.required),new Set(gate));a.equal(q.unknownRequirements,false);a.deepEqual(q.throughWarnings,[]);
 for(const h of [[],['Bike'],['Route 16 Snorlax cleared'],['Poké Flute','Bike'],['Cut','Bike']])a.equal(p('celadon-city','fuchsia-city',h).status,'No sourced chain');
 const east=p('celadon-city','fuchsia-city',['Route 12 Snorlax cleared','Bike']);a.equal(east.status,'Source-listed chain');a.ok(east.steps.some(e=>e.to===id('route-12')));a.ok(!east.steps.some(e=>e.to===id('route-17')));a.deepEqual(east.required,['Route 12 Snorlax cleared']);
 a.equal(p('celadon-city','route-16',[]).status,'Source-listed chain');a.equal(p('route-16','fuchsia-city').status,'No sourced chain');a.equal(p('fuchsia-city','celadon-city').status,'No sourced chain');a.equal(p('lavender-town','fuchsia-city').status,'Source-listed chain');
 const alter=(which,fn)=>rows.map(r=>r.id===id(which)?fn(r):r);
 a.equal(p('celadon-city','fuchsia-city',gate,alter('route-18',r=>({...r,connections:r.connections.filter(c=>c.name!=='Fuchsia City')}))).status,'No sourced chain');
 a.equal(p('celadon-city','fuchsia-city',gate,alter('route-18',r=>({...r,connections:[...r.connections,r.connections.find(c=>c.name==='Fuchsia City')]}))).status,'No sourced chain');
 a.equal(p('celadon-city','fuchsia-city',gate,alter('route-18',r=>({...r,connections:r.connections.map(c=>c.name==='Fuchsia City'?{...c,requires:['Surf']}:c)}))).status,'No sourced chain');
 a.equal(p('celadon-city','fuchsia-city',gate,alter('route-16',r=>({...r,throughReview:[...r.throughReview,{from:'Celadon City',to:'Route 17',requirementMode:'blocked'}]}))).status,'No sourced chain');
 a.equal(p('pallet-town','pewter-city',[]).status,'Source-listed chain');a.equal(p('pewter-city','cerulean-city',['Brock defeated']).status,'Source-listed chain');a.equal(p('cerulean-city','lavender-town',['Cut']).status,'Source-listed chain');
 for(const x of ['celadon-city','route-16']){const r=rows.find(r=>r.id===id(x));a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/kanto-'+x+'.json'),'utf8'))));}
});

test('Kanto forward Seafoam crossing preserves Surf and Strength gates and separate Pallet alternative',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),a=require('node:assert/strict'),rows=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const id=x=>'kanto:'+x,gate=['Surf','Strength'],p=(f,t,h=gate,rr=rows)=>A.referencePath(rr,id(f),id(t),{available:h,avoidUnreviewedThrough:true}),q=p('fuchsia-city','cinnabar-island');
 a.equal(q.status,'Source-listed chain');a.deepEqual(q.steps.map(e=>e.to),['route-19','route-20','seafoam-islands','route-20','cinnabar-island'].map(id));a.deepEqual([...q.required].sort(),[...gate].sort());a.equal(q.unknownRequirements,false);a.deepEqual(q.throughWarnings,[]);
 for(const h of [[],['Surf'],['Strength'],['Fly','Surf']])a.equal(p('fuchsia-city','cinnabar-island',h).status,'No sourced chain');
 a.equal(p('fuchsia-city','route-19',[]).status,'Source-listed chain');a.equal(p('route-20','cinnabar-island').status,'No sourced chain');a.equal(p('cinnabar-island','fuchsia-city').status,'No sourced chain');
 const alt=p('pallet-town','cinnabar-island',['Surf']);a.equal(alt.status,'Source-listed chain');a.deepEqual(alt.steps.map(e=>e.to),['route-21','cinnabar-island'].map(id));a.deepEqual(alt.required,['Surf']);a.equal(p('pallet-town','cinnabar-island',[]).status,'No sourced chain');
 const alter=(which,fn)=>rows.map(r=>r.id===id(which)?fn(r):r);
 a.equal(p('fuchsia-city','cinnabar-island',gate,alter('seafoam-islands',r=>({...r,connections:[]}))).status,'No sourced chain');
 a.equal(p('fuchsia-city','cinnabar-island',gate,alter('seafoam-islands',r=>({...r,connections:[...r.connections,...r.connections]}))).status,'No sourced chain');
 a.equal(p('fuchsia-city','cinnabar-island',gate,alter('seafoam-islands',r=>({...r,connections:r.connections.map(c=>({...c,requires:['Dive']}))}))).status,'No sourced chain');
 a.equal(p('fuchsia-city','cinnabar-island',gate,alter('route-20',r=>({...r,throughReview:[...r.throughReview,{from:'Route 19',to:'Seafoam Islands',requirementMode:'blocked'}]}))).status,'No sourced chain');
 a.equal(p('pallet-town','pewter-city',[]).status,'Source-listed chain');a.equal(p('pewter-city','cerulean-city',['Brock defeated']).status,'Source-listed chain');a.equal(p('cerulean-city','lavender-town',['Cut']).status,'Source-listed chain');a.equal(p('celadon-city','fuchsia-city',['Route 16 Snorlax cleared','Bike']).status,'Source-listed chain');
 for(const x of ['fuchsia-city','route-20']){const r=rows.find(r=>r.id===id(x));a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/kanto-'+x+'.json'),'utf8'))));}
});

test('Kanto unknown starting sector cannot bypass cave mouths, ledges or Snorlax in strict crossing mode',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),a=require('node:assert/strict'),rows=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'kanto:'+x,available=['Cut','Surf','Strength','Bike','Brock defeated','Route 12 Snorlax cleared','Route 16 Snorlax cleared'],pairs=[['route-2','pewter-city'],['viridian-forest','route-2'],['route-4','cerulean-city'],['mt-moon','route-4'],['route-10','power-plant'],['rock-tunnel','route-10'],['route-12','route-11'],['route-12','route-13'],['route-16','route-17'],['route-20','cinnabar-island'],['seafoam-islands','route-20']];
 for(const [from,to] of pairs){for(const h of [null,[],available]){const q=A.referencePath(rows,id(from),id(to),{available:h,avoidUnreviewedThrough:true});a.equal(q.status,'No sourced chain');a.equal(q.startSectorUnresolved,true);a.deepEqual(q.steps,[]);a.equal(q.unknownRequirements,true);}const same=A.referencePath(rows,id(from),id(from),{available,avoidUnreviewedThrough:true});a.equal(same.status,'Source-listed chain');a.equal(same.startSectorUnresolved,undefined);a.deepEqual(same.steps,[]);}
 const easternAdvisory=A.referencePath(rows,id('route-12'),id('route-13'),{available:null});a.equal(easternAdvisory.status,'Source-listed chain');a.equal(easternAdvisory.startSectorUnresolved,true);a.equal(easternAdvisory.unknownRequirements,true);
 const advisory=A.referencePath(rows,id('route-20'),id('cinnabar-island'),{available});a.equal(advisory.status,'Source-listed chain');a.equal(advisory.startSectorUnresolved,true);a.equal(advisory.unknownRequirements,true);
 for(const [from,to,h] of [['pallet-town','pewter-city',[]],['pewter-city','cerulean-city',['Brock defeated']],['cerulean-city','lavender-town',['Cut']],['celadon-city','fuchsia-city',['Bike','Route 16 Snorlax cleared']],['fuchsia-city','cinnabar-island',['Surf','Strength']],['pallet-town','cinnabar-island',['Surf']]]){const q=A.referencePath(rows,id(from),id(to),{available:h,avoidUnreviewedThrough:true});a.equal(q.status,'Source-listed chain');a.equal(q.startSectorUnresolved,undefined);}
 const detour=A.referencePath(rows,id('cerulean-city'),id('pewter-city'),{available,avoidUnreviewedThrough:true});a.equal(detour.status,'Source-listed chain');a.ok(!detour.steps.some((e,i)=>i>0&&detour.steps[i-1].from===id('cerulean-city')&&e.from===id('route-4')&&[id('route-3'),id('mt-moon')].includes(e.to)));
 const src=fs.readFileSync(path.join(__dirname,'../v5-route-library-ui.js'),'utf8');a.ok(src.includes('result.startSectorUnresolved'));a.ok(src.includes('Starting sector unresolved:'));
});

 test('Kanto Route 14 and 15 lower road is walkable independently of upper Cut spur',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),a=require('node:assert/strict'),rows=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'kanto:'+x;
 for(const [from,to] of [['route-14','fuchsia-city'],['fuchsia-city','route-14']]){const q=A.referencePath(rows,id(from),id(to),{available:[],avoidUnreviewedThrough:true});a.equal(q.status,'Source-listed chain');a.deepEqual(q.steps.map(e=>e.to),[id('route-15'),id(to)]);a.deepEqual(q.required,[]);a.equal(q.unknownRequirements,false);}
 const upper=rows.find(r=>r.id===id('route-15')).items.find(i=>i.id==='whirlwind');a.ok(upper.requires.includes('Cut'));a.equal(upper.floor,'Upper Road');
 for(const x of ['route-14','route-15','fuchsia-city']){const r=rows.find(r=>r.id===id(x));a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/kanto-'+x+'.json'),'utf8'))));}
});

test('Kanto eastern coastal alternative requires independent Route 12 clearance, not Bike or Cut',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),a=require('node:assert/strict'),rows=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'kanto:'+x,gate='Route 12 Snorlax cleared',p=(f,t,h)=>A.referencePath(rows,id(f),id(t),{available:h,avoidUnreviewedThrough:true});
 for(const [from,to,steps] of [['lavender-town','fuchsia-city',['route-12','route-13','route-14','route-15','fuchsia-city']],['fuchsia-city','lavender-town',['route-15','route-14','route-13','route-12','lavender-town']]]){const q=p(from,to,[gate]);a.equal(q.status,'Source-listed chain');a.deepEqual(q.steps.map(e=>e.to),steps.map(id));a.deepEqual(q.required,[gate]);a.equal(q.unknownRequirements,false);for(const h of [[],['Poke Flute'],['Route 16 Snorlax cleared'],['Bike','Cut']])a.equal(p(from,to,h).status,'No sourced chain');}
 a.equal(p('lavender-town','route-12',[]).status,'Source-listed chain');a.equal(p('route-12','route-13',[gate]).startSectorUnresolved,true);
 for(const x of ['lavender-town','route-12','route-13','route-14']){const r=rows.find(r=>r.id===id(x));a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/kanto-'+x+'.json'),'utf8'))));}
});

test('Kanto final league approach requires all eight recorded badges, late rival, Surf and Strength',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),a=require('node:assert/strict'),rows=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'kanto:'+x;
 const gyms=['pewter-city','cerulean-city','vermilion-city','celadon-city','fuchsia-city','saffron-city','cinnabar-island','viridian-city'].map((x,i)=>{const r=rows.find(z=>z.id===id(x));return [r,r.trainers.find(t=>t.gymActivityId==='gym:Kanto:'+i)];});
 const keys=gyms.map(([r,t])=>JSON.stringify([r.id,'trainers',t.id])),late=JSON.stringify([id('route-22'),'trainers','npc:kanto:route-22:gary-late']),early=JSON.stringify([id('route-22'),'trainers','npc:kanto:route-22:gary-early']),marked=Object.fromEntries([...keys,late].map(k=>[k,true])),access=A.recordedTravelRequirements(rows,marked),full=[...access.filter(x=>x!=='Kanto first seven badges'),'Surf','Strength'];
 a.deepEqual(access,['Brock defeated','Route 22 late rival defeated','Kanto first seven badges','Kanto eight badges']);for(const k of keys){const wrong={...marked,[k]:false};a.ok(!A.recordedTravelRequirements(rows,wrong).includes('Kanto eight badges'));}a.ok(!A.recordedTravelRequirements(rows,{...marked,[late]:false,[early]:true}).includes('Route 22 late rival defeated'));
 for(const [r,t] of gyms){a.ok(!A.recordedTravelRequirements(rows.map(x=>x===r?{...r,trainers:[...r.trainers,t]}:x),marked).includes('Kanto eight badges'));a.ok(!A.recordedTravelRequirements(rows.map(x=>x===r?{...r,trainers:r.trainers.map(z=>z===t?{...z,gymActivityId:'wrong'}:z)}:x),marked).includes('Kanto eight badges'));}
 const p=(f,t,h,rr=rows)=>A.referencePath(rr,id(f),id(t),{available:h,avoidUnreviewedThrough:true});const q=p('viridian-city','indigo-plateau',full);a.equal(q.status,'Source-listed chain');a.deepEqual(q.steps.map(e=>e.to),['route-22','route-23','victory-road','route-23','indigo-plateau'].map(id));a.deepEqual(new Set(q.required),new Set(full));a.equal(q.unknownRequirements,false);
 for(const gate of full)a.equal(p('viridian-city','indigo-plateau',full.filter(x=>x!==gate)).status,'No sourced chain');a.equal(p('viridian-city','route-23',['Brock defeated']).status,'Source-listed chain');a.equal(p('route-23','indigo-plateau',full).startSectorUnresolved,true);a.equal(p('victory-road','indigo-plateau',full).startSectorUnresolved,true);a.equal(p('route-23','route-23',full).status,'Source-listed chain');a.equal(p('indigo-plateau','viridian-city',full).status,'No sourced chain');
 for(const x of ['route-22','route-23','victory-road']){const r=rows.find(z=>z.id===id(x));a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/kanto-'+x+'.json'),'utf8'))));a.equal(r.map.coordinates,null);}
});

test('Kanto ordinary building entrances are distinct from interior story gates',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),a=require('node:assert/strict'),rows=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'kanto:'+x;
 const pairs=[['celadon-city','rocket-game-corner'],['lavender-town','pokemon-tower'],['cinnabar-island','pokemon-mansion']];
 for(const [x,y] of pairs){for(const [f,t] of [[x,y],[y,x]]){const q=A.referencePath(rows,id(f),id(t),{available:[],avoidUnreviewedThrough:true});a.equal(q.status,'Source-listed chain');a.deepEqual(q.steps.map(e=>e.to),[id(t)]);a.deepEqual(q.required,[]);a.equal(q.unknownRequirements,false);const r=rows.find(z=>z.id===id(f));a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/kanto-'+f+'.json'),'utf8'))));} }
 const mansion=rows.find(r=>r.id===id('pokemon-mansion'));a.equal(mansion.items.find(x=>x.id==='secret-key-14').floor,'B1F');a.deepEqual(Array.from(rows.find(r=>r.id===id('cinnabar-island')).connections.find(c=>c.name==='Cinnabar Gym').requires),['Secret Key acquired']);
 a.deepEqual(Array.from(rows.find(r=>r.id===id('saffron-city')).connections.find(c=>c.name==='Silph Co.').requires),['Mr. Fuji rescued']);
 a.deepEqual(Array.from(rows.find(r=>r.id===id('fuchsia-city')).connections.find(c=>c.name==='Safari Zone').requires),['Safari admission fee payable (per visit)']);
});


test('Kanto gym entrance gates derive only from exact Mansion key and Silph boss checkpoints',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),a=require('node:assert/strict'),rows=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const key=JSON.stringify(['kanto:pokemon-mansion','items','secret-key-14']),boss=JSON.stringify(['kanto:silph-co','trainers','npc:kanto:silph-co:11f-boss-giovanni']),marks={[key]:true,[boss]:true};
 const g=(r=rows,m=marks)=>A.recordedTravelRequirements(r,m);
 a.deepEqual(g(),['Secret Key acquired','Silph Co. Giovanni defeated']);a.deepEqual(g(rows,{}),[]);a.deepEqual(g(rows,{[key]:true}),['Secret Key acquired']);a.deepEqual(g(rows,{[boss]:true}),['Silph Co. Giovanni defeated']);
 const mansion=rows.find(r=>r.id==='kanto:pokemon-mansion'),silph=rows.find(r=>r.id==='kanto:silph-co');
 const replace=(target,next)=>rows.map(r=>r===target?next:r);
 a.ok(!g(replace(mansion,{...mansion,items:[...mansion.items,mansion.items.find(x=>x.id==='secret-key-14')]})).includes('Secret Key acquired'));
 a.ok(!g(replace(mansion,{...mansion,items:mansion.items.map(x=>x.id==='secret-key-14'?{...x,floor:'1F'}:x)})).includes('Secret Key acquired'));
 a.ok(!g(replace(silph,{...silph,trainers:silph.trainers.map(x=>x.id==='npc:kanto:silph-co:11f-boss-giovanni'?{...x,floor:'7F'}:x)})).includes('Silph Co. Giovanni defeated'));
 a.ok(!g([...rows,silph]).includes('Silph Co. Giovanni defeated'));
 a.deepEqual(g(rows,{[JSON.stringify(['kanto:viridian-city','trainers','npc:kanto:viridian-city:gym-leader-giovanni'])]:true}),[]);
 for(const [city,gym,gate] of [['cinnabar-island','Cinnabar Gym','Secret Key acquired'],['saffron-city','Saffron Gym','Silph Co. Giovanni defeated']]){const r=rows.find(z=>z.id==='kanto:'+city);a.deepEqual(Array.from(r.connections.find(c=>c.name===gym).requires),[gate]);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/kanto-'+city+'.json'),'utf8'))));a.ok(A.travelRequirements(rows).includes(gate));const destination='kanto:'+gym.toLowerCase().replace(' ','-');a.equal(A.connections(rows).edges.find(e=>e.from===r.id&&e.name===gym).to,destination);a.equal(A.referencePath(rows,r.id,destination,{available:[]}).status,'No sourced chain');a.deepEqual(A.referencePath(rows,r.id,destination,{available:[gate]}).required,[gate]);}
});

test('Silph Co. guard uses recorded Fuji rescue independently of Tea, gym victory and floor access',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),a=require('node:assert/strict'),rows=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'kanto:'+x;
 const flute=JSON.stringify([id('lavender-town'),'items','poke-flute']),marked={[flute]:true},g=(rr=rows,checks=marked)=>A.recordedTravelRequirements(rr,checks),gate='Mr. Fuji rescued',lavender=rows.find(r=>r.id===id('lavender-town'));
 a.deepEqual(g(),[gate]);a.deepEqual(g(rows,{}),[]);a.deepEqual(g(rows,{[flute]:'true'}),[]);
 const dup={...lavender,items:[...lavender.items,lavender.items.find(x=>x.id==='poke-flute')]};a.ok(!g(rows.map(r=>r===lavender?dup:r)).includes(gate));a.ok(!g([...rows,lavender]).includes(gate));
 const wrong={...lavender,items:lavender.items.map(x=>x.id==='poke-flute'?{...x,location:'Unknown'}:x)};a.ok(!g(rows.map(r=>r===lavender?wrong:r)).includes(gate));
 const p=(f,t,available)=>A.referencePath(rows,id(f),id(t),{available,avoidUnreviewedThrough:true});
 a.equal(p('saffron-city','silph-co',[]).status,'No sourced chain');a.equal(p('saffron-city','silph-co',['Saffron guards given Tea']).status,'No sourced chain');a.deepEqual(p('saffron-city','silph-co',g()).steps.map(x=>x.to),[id('silph-co')]);a.equal(p('silph-co','saffron-city',[]).status,'Source-listed chain');
 const city=rows.find(r=>r.id===id('saffron-city'));a.equal(JSON.stringify(city),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/kanto-saffron-city.json'),'utf8'))));a.deepEqual(Array.from(city.connections.find(x=>x.name==='Saffron Gym').requires),['Silph Co. Giovanni defeated']);a.equal(city.map.coordinates,null);
});

test('Kanto Safari admission is a per-visit planning condition, not permanent story progress',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),a=require('node:assert/strict'),rows=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'kanto:'+x,gate='Safari admission fee payable (per visit)';
 const p=(f,t,available)=>A.referencePath(rows,id(f),id(t),{available,avoidUnreviewedThrough:true});
 a.equal(p('fuchsia-city','safari-zone',[]).status,'No sourced chain');a.equal(p('fuchsia-city','safari-zone',['Surf','Strength']).status,'No sourced chain');
 const enter=p('fuchsia-city','safari-zone',[gate]);a.equal(enter.status,'Source-listed chain');a.deepEqual(enter.steps.map(e=>e.to),[id('safari-zone')]);a.deepEqual(enter.required,[gate]);
 const exit=p('safari-zone','fuchsia-city',[]);a.equal(exit.status,'Source-listed chain');a.deepEqual(exit.required,[]);
 const checks=Object.fromEntries(['gold-teeth-10','hm-surf-12'].map(x=>[JSON.stringify([id('safari-zone'),'items',x]),true]));a.ok(!A.recordedTravelRequirements(rows,checks).includes(gate));a.ok(A.travelRequirements(rows).includes(gate));
 for(const x of ['fuchsia-city','safari-zone']){const r=rows.find(z=>z.id===id(x));a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/kanto-'+x+'.json'),'utf8'))));a.equal(r.map.coordinates,null);}
});

test('Viridian Gym entry needs exactly the other seven canonical gym completions',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),a=require('node:assert/strict'),rows=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),gate='Kanto first seven badges';
 const cities=['pewter-city','cerulean-city','vermilion-city','celadon-city','fuchsia-city','saffron-city','cinnabar-island','viridian-city'],gyms=cities.map((x,i)=>{const r=rows.find(z=>z.id==='kanto:'+x);return [r,r.trainers.find(t=>t.gymActivityId==='gym:Kanto:'+i)];}),keys=gyms.map(([r,t])=>JSON.stringify([r.id,'trainers',t.id])),checks=Object.fromEntries(keys.slice(0,7).map(k=>[k,true]));
 const g=(rs=rows,m=checks)=>A.recordedTravelRequirements(rs,m);a.ok(g().includes(gate));a.ok(!g().includes('Kanto eight badges'));a.ok(g(rows,{...checks,[keys[7]]:true}).includes('Kanto eight badges'));a.ok(!g(rows,{[keys[7]]:true}).includes(gate));
 for(let i=0;i<7;i++){a.ok(!g(rows,{...checks,[keys[i]]:false}).includes(gate));const [r,t]=gyms[i];a.ok(!g(rows.map(z=>z===r?{...r,trainers:[...r.trainers,t]}:z)).includes(gate));}
 const [city]=gyms[7],e=A.connections(rows).edges.find(x=>x.from===city.id&&x.name==='Viridian Gym');a.deepEqual(e.requires,[gate]);a.equal(e.to,'kanto:viridian-gym');a.equal(A.referencePath(rows,city.id,e.to,{available:[]}).status,'No sourced chain');a.deepEqual(A.referencePath(rows,city.id,e.to,{available:[gate]}).required,[gate]);a.equal(A.referencePath(rows,'kanto:route-1',city.id,{available:[],avoidUnreviewedThrough:true}).status,'Source-listed chain');a.equal(JSON.stringify(city),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/kanto-viridian-city.json'),'utf8'))));a.equal(city.map.coordinates,null);
});

test('Kanto S.S. Anne boarding separates Bill ticket history from current ship access',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),a=require('node:assert/strict'),rows=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),id=x=>'kanto:'+x,ticket='S.S. Ticket acquired',dock='S.S. Anne boarding available';
 const key=JSON.stringify([id('route-25'),'items','ss-ticket']),checks={[key]:true},g=(rr=rows,m=checks)=>A.recordedTravelRequirements(rr,m),bill=rows.find(r=>r.id===id('route-25'));
 a.deepEqual(g(),[ticket]);a.deepEqual(g(rows,{}),[]);a.deepEqual(g(rows,{[key]:'true'}),[]);a.ok(!g([...rows,bill]).includes(ticket));a.ok(!g(rows.map(r=>r===bill?{...r,items:[...r.items,bill.items.find(t=>t.id==='ss-ticket')]}:r)).includes(ticket));
 const p=(f,t,available)=>A.referencePath(rows,id(f),id(t),{available,avoidUnreviewedThrough:true});
 a.equal(p('vermilion-city','s-s-anne',[]).status,'No sourced chain');a.equal(p('vermilion-city','s-s-anne',[ticket]).status,'No sourced chain');a.equal(p('vermilion-city','s-s-anne',[dock]).status,'No sourced chain');
 const enter=p('vermilion-city','s-s-anne',[...g(),dock]);a.equal(enter.status,'Source-listed chain');a.deepEqual(enter.required,[ticket,dock]);a.deepEqual(enter.steps.map(e=>e.to),[id('s-s-anne')]);a.equal(p('s-s-anne','vermilion-city',[]).status,'Source-listed chain');
 a.ok(!g(rows,{...checks,[JSON.stringify([id('s-s-anne'),'items','hm-cut-12'])]:true}).includes(dock));a.ok(A.travelRequirements(rows).includes(dock));
 for(const x of ['vermilion-city','s-s-anne']){const r=rows.find(z=>z.id===id(x));a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/kanto-'+x+'.json'),'utf8'))));a.equal(r.map.coordinates,null);}
});

test('workspace neighborhood preserves recorded direction, duplicates, and unresolved exits',()=>{
 const a=require('node:assert/strict'),routes=[
  {id:'a',region:'Unova',name:'Area A',connections:[{name:'Area B',direction:'east'},{name:'Area B',direction:'north'},{name:'Unknown'},{name:'Area A'}]},
  {id:'b',region:'Unova',name:'Area B',connections:[]},
  {id:'c',region:'Unova',name:'Area C',connections:[]}
 ];
 const graph=A.connections(routes),index=A.connectionNeighborhood(routes);
 for(const {id} of routes){
  a.deepEqual(index.area(id),{out:graph.edges.filter(e=>e.from===id),incoming:graph.edges.filter(e=>e.to===id&&e.from!==id)});
 }
 a.equal(index.area('b').out.length,0);
 a.deepEqual(index.area('b').incoming.map(e=>e.direction),['east','north']);
 a.equal(index.linked('b','a'),true,'the arrival row may open its source reference');
 a.equal(index.linked('a','a'),true,'a recorded self-link stays visible only as an exit');
 for(const [id,target] of [['a','c'],['a','Unknown'],['stale','b']])a.equal(index.linked(id,target),false);
});

test('item access evaluates one field snapshot per search and preserves unknowns and alternatives',()=>{
 const assert=require('node:assert/strict'),api=require('../v5-route-tools.js');
 const routes=[{id:'u:synthetic',name:'Synthetic route',region:'Unova',items:[
  {id:'a',name:'Alpha item',location:'North',requires:[],alternativeRequires:[['Surf'],['Bike']]},
  {id:'b',name:'Beta item',location:'South',requires:['Surf']},
  {id:'c',name:'Gamma item',location:'South',requires:['Bike'],requirementsUnknown:true}
 ]}];
 let reads=0;const available=[' Bicycle '];
 available.map=function(fn){reads++;return Array.prototype.map.call(this,fn)};
 const rows=api.accessItems(routes,available);
 assert.equal(reads,1);
 assert.deepEqual(rows.map(x=>x.access.status),['Listed field access met','Listed field access missing','Requirements unknown']);
 assert.deepEqual(rows[0].access.missing,[['Surf'],[]]);
 assert.deepEqual(api.accessItems(routes,available,{filter:'unknown',query:'gamma'}).map(x=>x.item.id),['c']);
 assert.equal(reads,1);
 available[0]='Surf';
 assert.deepEqual(api.accessItems(routes,available,{filter:'met'}).map(x=>x.item.id),['a','b']);
 assert.equal(reads,2);
 assert.deepEqual(api.accessItems(routes,{}, {query:'not found'}),[]);
 assert.throws(()=>api.accessItems(routes,{}, {query:'gamma'}),/Invalid field access list/);
});

test('Johto named community trainer references preserve unknown battles and paired identities',()=>{
 const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const johto=routes.filter(r=>r.region==='Johto'),fresh=johto.flatMap(r=>r.trainers).filter(t=>t.stageUnresolved&&t.teamStatus==='PokeMMO player report identifies the trainer; current team and repeat eligibility not independently verified.');
 a.equal(fresh.length,32);a.ok(fresh.every(t=>t.team.length===0&&t.listedReward===null&&t.rematchListed===null&&t.source.startsWith('https://')));
 const town=johto.find(r=>r.id==='johto:azalea-town');a.equal(town.trainers.filter(t=>t.name==='Twins Amy & Mimi').length,1);
 for(const [id,name] of [['npc:johto:route-46:hiker-baily','Hiker Bailey'],['npc:johto:mt-mortar:maniac-harrison','Poké Maniac Harrison']]){
  const t=johto.flatMap(r=>r.trainers).find(t=>t.id===id);a.equal(t.name,name);a.ok(t.identityReviewNote.includes('Stable ID'));
 }
 a.ok(johto.find(r=>r.id==='johto:route-44').trainers.some(t=>t.name==='Bird Keeper Roy'));
 a.ok(johto.find(r=>r.id==='johto:route-44').trainers.some(t=>t.name==='Bird Keeper Vance'));
});
test('all 24 reviewed Johto Apricorn trees are repeatable, not permanent completion blockers',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const harvests=routes.filter(r=>r.region==='Johto').map(r=>({...r,trainers:[],items:r.items.filter(i=>/^(Grn|Pnk|Red|Blu|Wht|Ylw|Blk) Apricorn$/.test(i.name))})).filter(r=>r.items.length);
 const full=A.completionSummary(harvests,{});assert.equal(full.repeatable,24);assert.equal(full.itemObjectives,0);
 const route=harvests.find(r=>r.name==='Route 30'),key=JSON.stringify([route.id,'items','pink-apricorn']),marked=A.completionSummary(harvests,{[key]:true});
 assert.equal(marked.repeatableCollected,1);assert.equal(marked.itemObjectivesDone,0);
 const item=harvests.find(r=>r.name==='Route 35').items[0];assert.equal(A.requirementStatus(item,[]).status,'Listed field access missing');assert.equal(A.requirementStatus(item,['Surf']).status,'Listed field access met');
});

test('directed portal coverage equals exact full audit slice and never caches route, map or evidence changes',()=>{
 const assert=require('node:assert/strict'),T=require('../v5-tile-path.js'),r=(id,connections)=>({id,region:'Unova',name:id,connections});
 const routes=[r('A',[{name:'B',direction:'east',requires:['Cut']},{name:'C',referenceOnly:true,referenceTargetId:'C'}]),r('B',[{name:'A',direction:'west',requires:[]}]),r('C',[])];
 const map=(id,title,kind)=>({id,title,region:'Unova',tileGrid:{cols:1,rows:1,cells:['walk'],start:null,end:null,portals:[{col:0,row:0,kind,label:'door'}],revision:'1'}});
 const a=map('a','A','Exit'),b=map('b','B','Entrance'),maps=[a,b],link={from:T.portalRef(a,a.tileGrid.portals[0]),to:T.portalRef(b,b.tileGrid.portals[0]),requires:['Cut']};
 const key=A.portalCoverage(routes,maps,[link],T).rows[0].key,confirmed=A.confirmPortalReference(routes,maps,[link],T,key,A.portalPairKey(link),'Synthetic directed evidence',true);
 const variants=[
  [routes,maps,[confirmed]],[routes,maps,[confirmed,confirmed]],[routes,maps,[{...confirmed,requires:[]}]],
  [routes,[a,{...b,tileGrid:{...b.tileGrid,revision:'2'}}],[confirmed]],
  [routes,[a,b,map('b2','B','Entrance')],[confirmed]],
  [routes,maps,[{...confirmed,kind:'Fly'}]],
  [[{...routes[0],connections:[{name:'B',direction:'east',requires:null}]},...routes.slice(1)],maps,[confirmed]],
  [[{...routes[0],connections:[...routes[0].connections,routes[0].connections[0]]},...routes.slice(1)],maps,[confirmed]],
  [[{...routes[0],connections:[{name:'B',direction:'north',requires:['Cut']}]},...routes.slice(1)],maps,[confirmed]],
  [[...routes,r('B',[])],maps,[confirmed]]
 ];
 for(const [rs,ms,ls] of variants)for(const [from,to] of [['A','B'],['B','A'],['A','C'],['A',null],['C','A']]){
  const exact=e=>e.from===from&&e.to===to;
  assert.deepEqual(A.directedPortalCoverage(rs,ms,ls,T,from,to),{edges:A.connections(rs).edges.filter(exact),rows:A.portalCoverage(rs,ms,ls,T).rows.filter(exact)});
 }
 assert.equal(A.directedPortalCoverage(routes,maps,[confirmed],T,'A','B').rows[0].confirmed,1);
 routes[0].connections[0].direction='north';assert.equal(A.directedPortalCoverage(routes,maps,[confirmed],T,'A','B').rows[0].confirmed,0);
 routes[0].connections[0].direction='east';assert.equal(A.directedPortalCoverage(routes,maps,[confirmed],T,'A','B').rows[0].confirmed,1);
});

test('canonical ID index retains global contextual uniqueness and exact region-scoped story marks',()=>{
 const a=require('node:assert/strict'),from={id:'source',region:'Kanto',name:'Source',connections:[{name:'Target',referenceOnly:true,referenceTargetId:'target'}]},target={id:'target',region:'Kanto',name:'Target',connections:[]},other={...target,region:'Hoenn'};
 const rows=[from,target];a.equal(A.connections(rows).edges[0].referenceTargetId,'target');a.equal(A.connections(rows).edges[0].to,null);
 rows.push(other);a.equal(A.connections(rows).edges[0].referenceTargetId,undefined);rows.pop();
 a.equal(A.connections(rows).edges[0].referenceTargetId,'target');
 const city=require('../routes/kanto-pewter-city.json'),key=JSON.stringify([city.id,'trainers','npc:kanto:pewter-city:gym-leader-brock']),checks={[key]:true};
 const regional=[city,{...city,region:'Hoenn'}];a.deepEqual(A.recordedTravelRequirements(regional,checks),['Brock defeated']);
 regional.push(city);a.deepEqual(A.recordedTravelRequirements(regional,checks),[]);regional.pop();
 a.deepEqual(A.recordedTravelRequirements(regional,{[key]:false}),[]);
});
