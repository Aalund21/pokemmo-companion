const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-starter-dex.js'),G=require('../v5-evolution-guard.js'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../'+p),'utf8');
const s={id:9001,name:'Shroomish',egg_groups:['Fairy'],evolutions:[{id:9002,name:'Breloom',type:'LEVEL',val:23}]},t={id:9002,name:'Breloom',evolutions:[]};
const mon=(id,extra={})=>({object_id:id,species_id:9001,species_name:'Shroomish',form_id:0,location:'pc',level:20,...extra});
test('private owned candidates exclude account-only, duplicate, consumed and uncertain form records',()=>{
 const owned=[mon('a'),mon('b',{shiny:true}),mon('c',{location:'accountPC'}),mon('d'),mon('d'),mon('e'),mon('f',{form_id:1}),mon('g',{species_name:'Other'})],before=JSON.stringify(owned);
 const q=D.evolutionAcquisition(t,[s,t],owned,{9001:{ot:true}},{consumedIds:['e']},G);
 a.equal(q.paths.length,1);a.equal(q.paths[0].ownedCount,2);a.equal(q.paths[0].protectedCount,1);a.equal(q.paths[0].ot,true);a.ok(!('object_id' in q.paths[0].owned[0]));a.equal(JSON.stringify(owned),before);
 a.equal(q.paths[0].warnings[0].move,'Spore');a.equal(q.roots[0].name,'Shroomish');
});
test('directed multi-step paths preserve parallel evolution methods and never include descendants',()=>{
 const x={id:91,name:'First',evolutions:[{id:92,name:'Second',type:'LEVEL',val:10},{id:92,name:'Second',type:'ITEM',val:11}]},y={id:92,name:'Second',evolutions:[{id:93,name:'Third',type:'LEVEL',val:20}]},z={id:93,name:'Third',evolutions:[]};
 const q=D.evolutionAcquisition(z,[x,y,z],[]);a.equal(q.paths.length,2);a.equal(q.paths.find(p=>p.id===91).steps[0].methods.length,2);a.equal(q.roots[0].id,91);a.equal(D.evolutionAcquisition(x,[x,y,z],[]).paths.length,0);
});
test('duplicate identities, conflicting target names and cycles fail safely',()=>{
 a.equal(D.evolutionAcquisition(t,[s,t,{...t}],[]).status,'unresolved');
 a.equal(D.evolutionAcquisition(t,[s,t,{id:9003,name:'Breloom'}],[]).status,'unresolved');
 const bad={...s,evolutions:[{id:t.id,name:'Wrong'}]};a.equal(D.evolutionAcquisition(t,[bad,t],[]).paths.length,0);
 const cycle={...t,evolutions:[{id:s.id,name:s.name,type:'LEVEL',val:30}]};a.equal(D.evolutionAcquisition(cycle,[s,cycle],[]).truncated,true);
});
test('guard script loads before Find Pokémon and navigation validates selected target and earlier form',()=>{
 const html=read('index.html'),ui=read('v5-starter-dex-ui.js');a.ok(html.indexOf('src="v5-evolution-guard.js"')>=0);a.ok(html.indexOf('src="v5-evolution-guard.js"')<html.indexOf('src="v5-starter-dex-ui.js"'));
 const st=ui.indexOf('function evolutionPlanningPanel'),en=ui.indexOf('function detail(x,completionRow)',st);const listeners=[],calls=[],x={id:286,name:'Breloom',imported:t};
 const references=[s,t],empty=[],referenceLookup=D.createDetailReferenceLookup(require('../v5-reference.js').index);
 const panel=new Function('detailReference','D','V','v5Data','p','V5Optimizer','V5EvolutionGuard','V5Reference','details','esc','L','document','sub','prefs','index','window',ui.slice(st,en)+';return evolutionPlanningPanel;')(()=>referenceLookup(references,empty,empty),D,()=>({drafts:{}}),k=>k==='species'?[s,t]:k==='owned'?{records:[mon('a')]}:[],()=>({dex:{}}),{consumedParents:()=>({owned:new Set()}),reservationIndex:()=>({owned:new Set()})},G,require('../v5-reference.js'),(t,b)=>t+b,String,(u,t)=>t,{addEventListener:(_,fn)=>listeners.push(fn)},'Find Pokémon',()=>({selected:286}),()=>new Map([[286,x]]),{v5OpenRequestedSpecies:n=>calls.push(n)});
 const body=panel(x,D.evolutionAcquisition(t,[s,t],[mon('a')],{}, {},G));a.ok(body.includes('MUST cancel'));a.ok(body.includes('Shroomish'));a.ok(body.includes('Level 23'));a.ok(body.includes('not a guaranteed egg result'));
 const click=v=>{for(const listener of listeners)listener({button:0,target:{closest:selector=>selector==='[data-starter-evolution-source]'?{dataset:{starterEvolutionSource:JSON.stringify(v)}}:null}})};
 click([286,9001,'Shroomish']);click([285,9001,'Shroomish']);click([286,9001,'Breloom']);a.equal(JSON.stringify(calls),JSON.stringify(['Shroomish']));
});
