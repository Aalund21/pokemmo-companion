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
 assert.equal(added.reduce((n,r)=>n+r.items.length,0),21);assert.equal(added.reduce((n,r)=>n+r.connections.length,0),17);assert.equal(added.reduce((n,r)=>n+r.trainers.length,0),6);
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
 const ids=['hoenn:route-102','hoenn:petalburg-city','sinnoh:route-202'],rows=ids.map(id=>routes.find(r=>r.id===id));assert.equal(rows.reduce((n,r)=>n+r.items.length,0),8);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),7);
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
 assert.equal(A.requirementStatus(rows[3].items.find(x=>x.id==='rock-smash'),[]).status,'Requirements unknown');assert.equal(A.requirementStatus(rows[3].items.find(x=>x.id==='focus-punch'),['Rock Smash','Surf']).status,'Listed field access missing');assert.equal(A.referencePath(routes,'sinnoh:jubilife-city','sinnoh:oreburgh-gate').steps.length,2);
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
 assert.equal(rows.reduce((n,r)=>n+r.items.length,0),20);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),2);
 assert.equal(A.referencePath(routes,'johto:route-30','johto:route-31').steps.length,1);assert.equal(A.referencePath(routes,'kanto:viridian-city','kanto:pewter-city').steps.length,2);assert.equal(A.referencePath(routes,'sinnoh:jubilife-city','sinnoh:oreburgh-city').steps.length,3);
 assert.equal(rows[0].trainers[0].rematchStages[0].listedReward,624);assert.equal(rows[0].items.find(x=>x.repeat==='Daily').name,'Blk Apricorn');assert.equal(A.requirementStatus(rows[1].items.find(x=>x.id==='museum-seismic'),['Cut']).status,'Requirements unknown');assert.equal(rows[2].items.filter(x=>x.kind==='hidden').length,2);
 for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}
});

test('Violet, Rustboro and Dreamyard preserve floor and source restrictions',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 const rows=['johto:violet-city','hoenn:rustboro-city','unova:dreamyard'].map(id=>routes.find(r=>r.id===id));
 assert.equal(rows.reduce((n,r)=>n+r.items.length,0),29);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),12);
 assert.equal(A.referencePath(routes,'johto:route-31','johto:violet-city').steps.length,1);
 assert.equal(A.referencePath(routes,'hoenn:route-104','hoenn:rustboro-city').steps.length,1);
 assert.equal(A.referencePath(routes,'unova:striaton-city','unova:dreamyard').steps.length,1);
 assert.equal(rows[2].connections.length,1);assert.equal(rows[2].items.filter(x=>x.floor==='B1F').length,4);assert.equal(rows[2].trainers.filter(x=>x.floor==='B1F').length,7);
 assert.equal(A.requirementStatus(rows[0].items[0],[]).status,'Listed field access missing');assert.equal(rows[1].trainers[0].teamVariants.length,3);
 for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}
});

test('known split areas flag intermediate forest crossings and strict review excludes unverified shortcuts',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 let q=A.referencePath(routes,'hoenn:petalburg-city','hoenn:rustboro-city');assert.equal(q.throughWarnings.length,1);assert.equal(q.throughWarnings[0].via,'Petalburg Woods');assert.equal(A.referencePath(routes,'hoenn:petalburg-city','hoenn:rustboro-city',{avoidUnreviewedThrough:true}).status,'No sourced chain');
 q=A.referencePath(routes,'kanto:viridian-city','kanto:pewter-city');assert.equal(q.throughWarnings[0].via,'Viridian Forest');assert.equal(q.throughWarnings[0].requires[0],'Cut');
 assert.equal(A.referencePath(routes,'kanto:route-2','kanto:pewter-city').throughWarnings.length,0);
 assert.equal(A.referencePath(routes,'hoenn:rustboro-city','hoenn:petalburg-city').throughWarnings.length,1);
});

test('new mine, tunnel and regional routes retain directional barriers and unresolved reward',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);
 const rows=['sinnoh:oreburgh-mine','hoenn:route-116','hoenn:rusturf-tunnel','sinnoh:route-207','hoenn:route-103'].map(id=>routes.find(r=>r.id===id));
 assert.equal(rows.reduce((n,r)=>n+r.items.length,0),28);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),27);
 assert.equal(rows[1].trainers.filter(t=>t.requires?.includes('Cut')).length,4);
 assert.equal(rows[0].items.every(x=>x.floor==='B1F'),true);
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
 assert.equal(rows.reduce((n,r)=>n+r.items.length,0),32);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),18);
 assert.equal(rows[0].items.filter(x=>x.floor==='B2F').length,3);assert.equal(A.requirementStatus(rows[0].items.find(x=>x.id==='elixir'),[]).status,'Requirements unknown');
 assert.equal(A.referencePath(routes,'johto:union-cave','johto:azalea-town').steps.length,2);assert.equal(A.referencePath(routes,'unova:striaton-city','unova:nacrene-city').steps.length,2);
 assert.equal(rows[2].trainers[0].teamVariants.length,3);assert.equal(rows[3].items.filter(x=>x.choiceGroup).length,3);assert.equal(rows[3].trainers.find(x=>x.name==='N').team[0].species,'Zorua');
 for(const r of [...rows,routes.find(r=>r.id==='unova:route-3')]){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}
});

test('alternative gift choices count once, preserve legacy conflicts and exclude unchosen alternatives from routing',()=>{
 const assert=require('node:assert/strict'),r={id:'r',name:'Town',region:'Unova',items:[{id:'a',name:'Seed',kind:'gift',choiceGroup:'gift'},{id:'b',name:'Water',kind:'gift',choiceGroup:'gift'},{id:'c',name:'Berry',kind:'item',repeat:'Daily'}],trainers:[]},key=id=>JSON.stringify(['r','items',id]),initial={};
 const checked=A.setCompletion(r,'items','a',initial,true);assert.equal(initial[key('a')],undefined);assert.equal(A.completion(r,'items',r.items[1],checked).excluded,true);assert.equal(A.completion(r,'items',r.items[1],checked).routeAllowed,false);
 assert.throws(()=>A.setCompletion(r,'items','b',checked,true),/previous alternative/);
 const s=A.completionSummary([r],checked);assert.equal(s.itemObjectives,2);assert.equal(s.itemObjectivesDone,1);assert.equal(s.choiceGroups,1);
 const conflict={...checked,[key('b')]:true};assert.equal(A.completionSummary([r],conflict).choiceConflicts,1);assert.equal(A.completionSummary([r],conflict).itemObjectivesDone,0);
 const fixed=A.setCompletion(r,'items','a',conflict,false);assert.equal(A.completion(r,'items',r.items[1],fixed).conflict,false);
 const m={id:'m',region:'Unova',title:'Town',markers:[{kind:'NPC',label:'Water',routeCheckpoint:key('b')}]};assert.equal(A.mappedObjectives([r],[m],checked)[0].routeAllowed,false);
 const berry=A.setCompletion(r,'items','c',fixed,true);assert.equal(A.completionSummary([r],berry).repeatableCollected,1);assert.equal(A.completion(r,'items',r.items[2],berry).repeatable,true);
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
 assert.equal(rows.reduce((n,r)=>n+r.items.length,0),60);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),40);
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
 assert.equal(A.referencePath(routes,'A','C',{available:['Bike'],avoidUnreviewedThrough:true}).status,'No sourced chain');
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

test('seven additional regional references retain choice groups and partial coverage',()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);const ids=['unova:route-6','johto:cherrygrove-city','hoenn:slateport-city','kanto:mt-moon','unova:celestial-tower','sinnoh:floaroma-town','sinnoh:ravaged-path'],rows=ids.map(id=>routes.find(r=>r.id===id));for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}assert.equal(rows.reduce((n,r)=>n+r.items.length,0),43);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),21);assert.equal(rows[3].items.filter(x=>x.choiceGroup==='fossil-choice').length,2);assert.equal(rows[2].items.filter(x=>x.choiceGroup==='scanner-exchange').length,2);assert.equal(rows[0].items.filter(x=>x.requires?.includes('Surf')).length,4);assert.equal(rows[4].items.length,0);});

test('five regional additions preserve directional gates, cave floors and rematch stages',()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);const ids=['kanto:route-4','unova:mistralton-cave','hoenn:route-115','johto:route-36','sinnoh:route-201'],rows=ids.map(id=>routes.find(r=>r.id===id));for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}assert.equal(rows.reduce((n,r)=>n+r.items.length,0),35);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),18);assert.equal(rows.flatMap(r=>r.trainers).reduce((n,t)=>n+(t.rematchStages?.length||0),0),8);assert.equal(rows[1].items.filter(x=>x.floor==='Guidance Chamber').length,5);assert.equal(rows[4].trainers[0].teamVariants.length,3);assert.equal(rows[0].throughReview.length,2);});

test('regional index expands candidate inventory without creating verified maps or routes',()=>{const a=require('node:assert/strict'),T=require('../v5-tile-path.js'),q=A.regionalInventory([],[],[],{Kanto:{places:[]},Unova:{places:[]}},[],T,true);a.equal(q.regions.find(x=>x.region==='Kanto').areas,52);a.equal(q.regions.find(x=>x.region==='Unova').areas,58);a.equal(q.regions.every(x=>x.reference===0&&x.mapped===0),true);a.ok(q.rows.every(x=>x.indexSource&&x.sources.includes('Community region index — candidate')));});

test('six new references preserve seasonal cave evidence, route sectors and rematch stages',()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);const ids=["kanto:cerulean-city","hoenn:route-117","sinnoh:route-205","unova:twist-mountain","johto:national-park","johto:route-35"],rows=ids.map(id=>routes.find(r=>r.id===id));for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}assert.equal(rows.slice(0,5).reduce((n,r)=>n+r.items.length,0),41);assert.equal(rows.slice(0,5).reduce((n,r)=>n+r.trainers.length,0),35);assert.equal(rows[1].trainers.reduce((n,t)=>n+(t.rematchStages?.length||0),0),15);assert.equal(rows[2].throughReview.length,2);assert.equal(rows[3].trainers.find(t=>t.name==='Rival Cheren').teamVariants.length,3);assert.ok(rows[3].items.every(x=>x.requirementsUnknown));});

test('thirteen reviewed references preserve floors, repeatable rewards, and rival variants',()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);const ids=["kanto:route-24","hoenn:meteor-falls","sinnoh:eterna-forest","unova:castelia-city","unova:driftveil-city","johto:route-35","unova:route-4","unova:driftveil-drawbridge","unova:cold-storage","johto:route-37","sinnoh:route-206","hoenn:route-114","kanto:route-5"],rows=ids.map(id=>routes.find(r=>r.id===id));for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}assert.equal(rows.reduce((n,r)=>n+r.items.length,0),108);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),82);assert.equal(rows.flatMap(r=>r.trainers).reduce((n,t)=>n+(t.rematchStages?.length||0),0),7);assert.equal(rows[3].items.filter(x=>x.choiceGroup==='thumb-stone').length,3);assert.equal(rows[3].trainers.find(t=>t.name==='Rival Bianca').teamVariants.length,3);assert.ok(rows[7].items.every(x=>x.repeat==='Random shadow'&&x.requirementsUnknown));});

test('eight new references retain story gates, floor distinctions and incomplete coverage',()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);const ids=["unova:route-5","sinnoh:valley-windworks","sinnoh:eterna-city","johto:goldenrod-city","kanto:route-13","johto:route-39","hoenn:verdanturf-town","hoenn:route-118"],rows=ids.map(id=>routes.find(r=>r.id===id));for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}assert.equal(rows.reduce((n,r)=>n+r.items.length,0),42);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),29);assert.equal(rows[0].trainers.find(t=>t.name==='Rival Cheren').teamVariants.length,3);assert.equal(rows[1].trainers.find(t=>t.name==='Commander Mars').team[1].species,'Purugly');assert.ok(rows[2].items.every(x=>x.name!=='Exp. Share'));assert.ok(rows[7].coverage.items.includes('Partial'));});

test('nine new city and route references preserve conditional rewards and source uncertainty',()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);const ids=["unova:nimbasa-city","johto:route-38","hoenn:route-119","kanto:vermilion-city","sinnoh:route-211","unova:icirrus-city","hoenn:fortree-city","johto:ecruteak-city","johto:olivine-city"],rows=ids.map(id=>routes.find(r=>r.id===id));for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}assert.equal(rows.reduce((n,r)=>n+r.items.length,0),59);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),35);assert.equal(rows[2].trainers.reduce((n,t)=>n+(t.rematchStages?.length||0),0),4);assert.equal(rows[4].throughReview.length,2);assert.ok(rows[4].coverage.items.includes('Partial'));assert.equal(rows[7].trainers.filter(t=>t.name.startsWith('Kimono Girl')).length,5);assert.equal(routes.find(r=>r.id==='johto:route-39').connections.length,2);});

test('eight area additions preserve gates, floors, and unknown source conditions',()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);const ids=["kanto:route-6","hoenn:route-120","johto:route-40","sinnoh:route-208","unova:dragonspiral-tower","hoenn:route-121","sinnoh:hearthome-city","johto:cianwood-city"],rows=ids.map(id=>routes.find(r=>r.id===id));for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}assert.equal(rows.reduce((n,r)=>n+r.items.length,0),46);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),57);assert.equal(rows.flatMap(r=>r.trainers).reduce((n,t)=>n+(t.rematchStages?.length||0),0),14);assert.equal(rows[4].trainers.filter(t=>t.floor==='4F').length,5);assert.equal(rows[4].trainers.filter(t=>t.floor==='6F').length,4);assert.ok(rows[7].coverage.items.includes('Partial'));assert.ok(rows[5].trainers.some(t=>t.rematchStages?.some(s=>s.stage==='Unspecified rematch')));});

test('eight regional additions preserve Dive locations, cave sectors, and conditional rewards',()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);const ids=["johto:route-42","kanto:route-10","kanto:route-9","unova:route-16","hoenn:lilycove-city","hoenn:route-124","sinnoh:route-209","sinnoh:lost-tower"],rows=ids.map(id=>routes.find(r=>r.id===id));for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}assert.equal(rows.reduce((n,r)=>n+r.items.length,0),67);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),18);assert.ok(rows[5].items.every(x=>x.requires.includes('Dive')&&x.floor));assert.equal(rows[4].trainers[0].teamVariants.length,3);assert.equal(rows[0].throughReview[0].requirementMode,'alternative');assert.ok(rows[7].coverage.trainers.includes('Partial'));});

test('nine storyline additions preserve cave floors, distinct source identities and uncertain rematches',()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');A.validate(routes);const ids=["kanto:route-11","kanto:rock-tunnel","johto:mahogany-town","johto:route-43","hoenn:mossdeep-city","sinnoh:solaceon-town","sinnoh:route-210","unova:route-8","unova:opelucid-city"],rows=ids.map(id=>routes.find(r=>r.id===id));for(const r of rows){assert.equal(r.map.coordinates,null);assert.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}assert.equal(rows.reduce((n,r)=>n+r.items.length,0),59);assert.equal(rows.reduce((n,r)=>n+r.trainers.length,0),59);assert.equal(rows[1].trainers.filter(t=>t.floor==='B1F').length,8);assert.equal(rows[6].trainers.filter(t=>t.name==='Ninja Boy Joel').length,2);assert.equal(rows[7].trainers.find(t=>t.name==='Rival Bianca').teamVariants.length,3);assert.ok(rows[8].trainers.every(t=>t.rematchListed===null));});

test('six regional references preserve specific field access and incomplete coverage',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["johto:route-41","kanto:route-12","kanto:route-14","unova:tubeline-bridge","unova:route-9","hoenn:route-127"].map(id=>routes.find(r=>r.id===id));A.validate(routes);a.equal(rows.reduce((n,r)=>n+r.items.length,0),14);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),33);a.equal(rows[0].connections.find(x=>x.name==='Cianwood City').requires.join(','),'Surf');a.ok(rows[0].items.every(x=>x.requires.includes('Whirlpool')));a.ok(rows[4].coverage.items.includes('Partial'));a.ok(rows[5].coverage.trainers.includes('Partial'));for(const r of rows)a.equal(r.map.coordinates,null);});

test('four new references distinguish floors, optional routes, and disputed rewards',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["johto:route-44","johto:blackthorn-city","johto:ice-path","sinnoh:route-212"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),47);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),27);a.ok(rows[0].items.find(x=>x.id==='carbos').requirementsUnknown);a.equal(new Set(rows[2].items.map(x=>x.floor)).size,4);a.equal(rows[2].throughReview[0].requirementMode,'mandatory');a.equal(rows[3].trainers.filter(x=>x.note?.includes('Night only')).length,5);a.equal(rows[3].items.filter(x=>x.name==='Full Heal').length,2);});

test('five area records retain directional ledges, conditional gifts and expanded coverage',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["johto:route-45","kanto:route-16","sinnoh:route-213","sinnoh:pastoria-city","unova:route-11"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),45);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),33);a.ok(!rows[0].connections.some(c=>c.name==='Blackthorn City'));a.equal(rows[1].trainers.reduce((n,t)=>n+t.rematchStages.length,0),7);a.equal(rows[3].items.filter(i=>i.choiceGroup==='starter-mask').length,3);a.equal(rows[3].trainers.find(t=>t.name==='Rival Barry').teamVariants.length,3);a.equal(rows[4].trainers.length,4);});

test('new route batch preserves directional restrictions, underwater sectors and partial reference status',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["johto:route-46","kanto:route-17","hoenn:route-126","unova:route-18","unova:village-bridge"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),34);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),29);a.ok(!rows[0].connections.some(c=>c.name==='Route 45'));a.ok(rows[1].connections.every(c=>c.requires.includes('Bike')));a.ok(rows[2].items.every(i=>i.requires.includes('Dive')));a.equal(rows[2].items.filter(i=>i.name==='Green Shard').length,2);a.equal(rows[3].items.filter(i=>i.name==='Pearl').length,2);a.equal(rows[4].trainers.length,3);});

test('user-provided route pages add real items and distinct rival/rematch stages',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=['unova:route-10','unova:route-11'].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))));a.equal(r.map.coordinates,null)}a.equal(rows[0].items.length,7);a.equal(rows[0].trainers.length,8);a.equal(rows[0].trainers.find(t=>t.name==='Rival Cheren').teamVariants.length,3);a.equal(rows[1].items.length,4);a.equal(rows[1].trainers.length,4);const rematch=rows[1].trainers.find(t=>t.name==='Pokémon Ranger Thalia').rematchStages[0];a.equal(rematch.listedReward,3024);a.equal(rematch.team.length,0);});

test('three area additions retain uncertain pickups, gym conflicts and bike sector',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["kanto:route-18","hoenn:sootopolis-city","sinnoh:route-214"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),13);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),12);a.equal(rows[0].connections.find(c=>c.name==='Route 17').requires[0],'Bike');a.ok(rows[1].items.find(i=>i.id==='water-pulse').requirementsUnknown);a.equal(rows[2].trainers.find(t=>t.name==='Psychic Abigail').listedReward,null);a.equal(rows[2].items.find(i=>i.id==='max-repel').requires,null);});

test('desktop PDF and four wiki references preserve stages, sector access and non-checkpoint random pools',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["hoenn:route-128","hoenn:route-129","sinnoh:route-215","unova:route-13","johto:dark-cave"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),37);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),32);a.equal(rows[0].trainers.flatMap(t=>t.rematchStages||[]).length,6);a.equal(rows[0].items.filter(i=>i.requires.includes('Dive')).length,2);a.equal(rows[3].randomRewardPools[0].items.length,27);a.equal(rows[4].randomRewardPools[0].items.reduce((n,i)=>n+i.rate,0),100);a.equal(rows[4].items.filter(i=>i.floor==='Route 31 side').length,7);a.equal(rows[4].items.filter(i=>i.floor==='Route 45 side').length,6);});

test('eight supplied desktop PDFs preserve fixed items, story encounter and rematch stages',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["kanto:route-15","unova:route-12","hoenn:route-125","sinnoh:valor-lakefront","kanto:route-19","johto:lake-of-rage","unova:village-bridge","hoenn:route-126"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows[0].trainers.filter(t=>t.floor==='Upper Road').length,3);a.equal(rows[2].trainers.find(t=>t.name==='Sailor Ernest').rematchStages.length,1);a.equal(rows[5].specialEncounters[0].team.length,3);a.equal(rows[5].trainers.length,0);a.equal(rows[6].items.length,6);a.equal(rows[6].items.filter(i=>i.repeat==='Daily').length,2);a.equal(rows[7].trainers.find(t=>t.name==='Triathlete Pablo').rematchStages.length,2);});

test('four new area records retain separate sectors, waterfall access and named Elder team',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["kanto:route-20","hoenn:route-130","unova:route-14","johto:sprout-tower"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),10);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),26);a.equal(rows[0].trainers.filter(t=>t.floor==='East of Islands').length,4);a.equal(rows[0].throughReview.length,2);a.equal(rows[2].items.filter(i=>i.requires.includes('Waterfall')).length,3);a.equal(rows[3].trainers.find(t=>t.name==='Elder Li').team[2].species,'Hoothoot');});

test('five regional additions preserve snow access, repeated pickups and rival variants',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["hoenn:route-131","johto:burned-tower","sinnoh:route-216","sinnoh:route-217","unova:route-15"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),34);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),33);a.equal(rows[1].trainers.find(t=>t.name==='Rival Silver').teamVariants.length,3);a.equal(rows[2].items.filter(i=>i.requires?.includes('Rock Climb')).length,4);a.equal(rows[3].items.filter(i=>i.name==='Ultra Ball').length,3);a.ok(rows[3].items.find(i=>i.id==='icicle-plate').requirementsUnknown);a.equal(rows[4].items.length,5);});

test('seven supplied PDFs preserve one-way currents, separate story grunts and conflicting trade evidence',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["kanto:route-21","kanto:route-23","kanto:route-25","hoenn:pacifidlog-town","hoenn:route-132","sinnoh:veilstone-city","unova:route-15"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),33);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),33);a.ok(!rows[4].connections.some(c=>c.name==='Pacifidlog Town'));a.equal(rows[5].trainers.length,2);a.notEqual(rows[5].trainers[0].id,rows[5].trainers[1].id);a.equal(rows[3].items.filter(i=>i.repeat==='Weekly').length,2);a.ok(rows[6].items.find(i=>i.id==='max-elixir').requirementsUnknown);});

test('westbound currents, snowpoint connections and expanded Route 21 sectors',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["hoenn:route-133","hoenn:route-134","kanto:cinnabar-island","sinnoh:acuity-lakefront","sinnoh:snowpoint-city","kanto:route-21"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.deepEqual(rows[0].connections.map(c=>c.name).join(','),'Route 134');a.equal(rows[1].connections.map(c=>c.name).join(','),'Slateport City');a.equal(rows[5].encounterSectors.reduce((n,s)=>n+s.rowCount,0),106);a.equal(rows[5].encounterSectors.reduce((n,s)=>n+s.hordeRowCount,0),13);a.equal(rows[5].items.length,1);a.equal(rows[5].trainers.length,9);});

test('seven new references keep Sunday gifts separate and incomplete tables explicit',()=>{const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;'),rows=["unova:lacunosa-town","unova:undella-bay","johto:dragon-s-den","kanto:lavender-town","hoenn:route-122","hoenn:route-123","unova:undella-town"].map(id=>routes.find(r=>r.id===id));A.validate(routes);for(const r of rows){a.equal(r.map.coordinates,null);a.equal(JSON.stringify(r),JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/'+r.id.replace(':','-')+'.json'),'utf8'))))}a.equal(rows.reduce((n,r)=>n+r.items.length,0),11);a.equal(rows.reduce((n,r)=>n+r.trainers.length,0),9);a.equal(rows[0].items.length,2);a.equal(rows[0].randomRewardPools[0].items.length,4);a.ok(rows[0].randomRewardPools[0].items.every(i=>i.rate===null));a.ok(!rows[1].connections.some(c=>c.name==='Pewter City'));a.ok(rows[2].items.find(i=>i.id==='dratini').requirementsUnknown);a.ok(rows[5].coverage.items.includes('Partial'));a.ok(rows[6].coverage.trainers.includes('Partial'));});
