/* Directed area and floor connectivity. No inferred tile geometry. */
const V5PathGraph=(function(){
'use strict';
const clean=(x,max=120)=>{if(typeof x!=='string'||!x.trim()||x.trim().length>max)throw Error('Invalid area or connection label');return x.trim()};
const norm=x=>clean(x).normalize('NFKC').toLowerCase().replace(/\s+/g,' ');
const key=(region,area)=>JSON.stringify([norm(region),norm(area)]);
const unknownRequirements='Connection requirements not reviewed';
function graph(routes,manual=[]){
 if(!Array.isArray(routes)||!Array.isArray(manual)||manual.length>500)throw Error('Invalid connection records');
 const nodes=new Map(),edges=new Map();
 const source=typeof module==='object'&&module.exports?[require('./v5-unova-story-gates.js'),require('./v5-sinnoh-story-gates.js'),require('./v5-western-story-gates.js')]:[globalThis.V5UnovaStoryGates,globalThis.V5SinnohStoryGates,globalThis.V5WesternStoryGates];
 const overlay=typeof module==='object'&&module.exports?require('./v5-progression-gates.js'):globalThis.V5ProgressionGates;
 const gates=overlay?.index(routes,source,key)||new Map();
 function node(region,area){const id=key(region,area);if(!nodes.has(id))nodes.set(id,{id,region:clean(region),area:clean(area)});return id}
 function add(x){
 const from=node(x.fromRegion,x.from),to=node(x.toRegion,x.to);
 if(from===to)throw Error('Connection must join distinct areas');
 if(!Array.isArray(x.requires)||x.requires.length>20)throw Error('Invalid requirements');
 const requires=[...new Set(x.requires.map(y=>clean(y,80)))].sort();
 const edge={from,to,requires,direction:clean(x.direction||'Connection'),source:clean(x.source,500),authority:x.authority==='reviewed'?'reviewed':'manual'};
 if(x.requirementsUnknown===true)edge.requirementsUnknown=true;
 if(edge.authority==='reviewed'){const gate=gates.get(JSON.stringify([from,to,edge.direction]));if(gate){edge.storyGate=gate;edge.requirementsUnknown=true;}}
 const id=JSON.stringify([from,to,requires.map(norm),edge.direction,edge.authority,edge.requirementsUnknown===true]);if(!edges.has(id))edges.set(id,edge);
 }
 for(const r of routes){node(r.region,r.name);for(const c of r.connections||[])if(c.referenceOnly!==true)add({fromRegion:r.region,from:r.name,toRegion:r.region,to:c.name,requires:c.requires??[],requirementsUnknown:c.requires==null||c.requirementsUnknown===true,direction:c.direction,source:c.source||r.source?.revision||r.source?.url,authority:'reviewed'})}
 for(const x of manual){add({...x,authority:'manual'});if(x.bidirectional===true)add({...x,fromRegion:x.toRegion,from:x.to,toRegion:x.fromRegion,to:x.from,direction:'User-confirmed return',authority:'manual'})}
 return {nodes:[...nodes.values()].sort((a,b)=>a.region.localeCompare(b.region)||a.area.localeCompare(b.area)),edges:[...edges.values()]};
}
function find(g,from,to,unlocked=[],includeManual=true){
 if(!g.nodes.some(n=>n.id===from)||!g.nodes.some(n=>n.id===to))throw Error('Choose known start and destination');
 const abilities=new Set(unlocked.map(norm)),adj=new Map();
 for(const e of g.edges){if(!includeManual&&e.authority==='manual')continue;if(!adj.has(e.from))adj.set(e.from,[]);adj.get(e.from).push(e)}
 function search(mode){const q=[from],prev=new Map([[from,null]]);for(let i=0;i<q.length;i++){let at=q[i];if(at===to){const steps=[];while(prev.get(at)){let e=prev.get(at);steps.unshift(e);at=e.from}return steps}for(const e of adj.get(at)||[]){if(prev.has(e.to)||(mode!=='unreviewed'&&e.requirementsUnknown===true)||(mode==='available'&&e.requires.some(r=>!abilities.has(norm(r)))))continue;prev.set(e.to,e);q.push(e.to)}}return null}
 const path=search('available');if(path!==null)return {status:'connected',steps:path,missing:[]};
 // Keep a route with concrete but unmet gates ahead of an unreviewed shortcut.
 const possible=search('known gates')??search('unreviewed');return possible===null?{status:'unknown',steps:[],missing:[]}:{status:'gated',steps:possible,missing:[...new Set(possible.flatMap(e=>[...e.requires.filter(r=>!abilities.has(norm(r))),...(e.requirementsUnknown===true?[unknownRequirements]:[])]))]};
}
function sightings(g,rows,now=Date.now()){
 let ids;
 return rows.filter(s=>['Alpha','Swarm','Phenomenon','Legendary'].includes(s.kind)&&Number.isFinite(s.seen)&&s.seen<=now).map(s=>{
 let nodeId=null;try{const id=key(s.region,s.location);ids??=new Set(g.nodes.map(n=>n.id));if(ids.has(id))nodeId=id}catch{}
 return {id:s.id,kind:s.kind,species:s.species,region:s.region,location:s.location,nodeId,status:s.caught?'Caught':Number.isFinite(s.ends)&&s.ends>0?(s.ends<=now?'Expired':'Reported active'):'Expiry unknown',ends:Number.isFinite(s.ends)&&s.ends>0?s.ends:null}
 }).sort((a,b)=>(a.ends??Infinity)-(b.ends??Infinity));
}
return {key,graph,find,sightings,unknownRequirements};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5PathGraph;
