/* Advisory progression overlay. Never certifies crossing geometry. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5ProgressionGates=api;})(globalThis,function(){
'use strict';
const regions=['Kanto','Johto','Hoenn','Sinnoh','Unova'];
const providers=source=>(Array.isArray(source)?source:[source]).filter(Boolean);
const regionOf=r=>r.region||regions.find(x=>r.from?.startsWith(x.toLowerCase()+':'));
// One operation-local index, shared by the regional providers. Duplicate IDs
// within a region cannot resolve; index() additionally checks global ambiguity.
function canonicalMatcher(routes){
 let regionsById;
 return (region,rule)=>{
  if(!regionsById){
   regionsById=new Map();
   routes.forEach(area=>{
    const region=area.region,id=area.id;
    if(!regionsById.has(region))regionsById.set(region,new Map());
    const ids=regionsById.get(region);
    ids.set(id,ids.has(id)?null:area);
   });
  }
  const ids=regionsById.get(region),from=ids?.get(rule.from),to=ids?.get(rule.to);
  if(!from||!to||to.name!==rule.target)return null;
  const links=(from.connections||[]).filter(c=>c.name===rule.target);
  return links.length===1&&links[0].referenceOnly!==true?links[0]:null;
 };
}
function annotations(routes,source,context){
 const match=canonicalMatcher(routes);
 return providers(source).flatMap(s=>s.annotations(routes,context,match));
}
function index(routes,source,key){
 const result=new Map();if(!source)return result;
 const byId=new Map(),counts=new Map(),names=new Map();
 for(const r of routes){counts.set(r.id,(counts.get(r.id)||0)+1);byId.set(r.id,r);const k=key(r.region,r.name);names.set(k,(names.get(k)||0)+1);}
 for(const a of annotations(routes,source)){const from=byId.get(a.from),to=byId.get(a.to);if(!from||!to||counts.get(a.from)!==1||counts.get(a.to)!==1)continue;
 const x=key(from.region,from.name),y=key(to.region,to.name);if(names.get(x)!==1||names.get(y)!==1)continue;
 result.set(JSON.stringify([x,y,a.direction]),{...a.reference,region:from.region,geometryReviewed:false,routeEligible:false});
 }
 return result;
}
function scope(raw,character){
 const run=typeof raw?.run==='string'?raw.run.trim().slice(0,100):'';
 const valid=typeof character==='string'&&character.trim()&&run;
 const evidence=valid&&Array.isArray(raw?.evidence)?raw.evidence.filter(e=>e&&e.character===character&&e.run===run&&regions.includes(e.region)&&typeof e.checkpoint==='string'&&['confirmed','unconfirmed'].includes(e.state)).slice(0,100):[];
 return {character,run,evidence};
}
function record(raw,character,run,checkpoint,confirmed,source,region='Unova'){
 const label=typeof run==='string'?run.trim():'';
 if(!character||!label||label.length>100||typeof confirmed!=='boolean'||!regions.includes(region)||!providers(source).some(s=>s.list().some(r=>regionOf(r)===region&&r.checkpoints.some(c=>c.id===checkpoint))))throw Error('Choose a run and documented checkpoint');
 const old=scope(raw,character),evidence=old.run===label?old.evidence.filter(e=>e.region!==region||e.checkpoint!==checkpoint):[];
 return {run:label,evidence:[...evidence,{character,run:label,region,checkpoint,state:confirmed?'confirmed':'unconfirmed'}]};
}
function requirements(edge,context={}){
 const a=edge.storyGate;if(!a||!Array.isArray(a.checkpoints))return [];
 const scoped=scope(context.storyReview,context.character);
 return a.checkpoints.map(c=>{const matches=scoped.evidence.filter(e=>e.region===a.region&&e.checkpoint===c.id),available=matches.length>0&&matches.every(e=>e.state==='confirmed');
 return {region:a.region,requirement:'Story checkpoint: '+c.label,available,reason:available?'Confirmed for this character and run; crossing access still needs review':scoped.run?'Checkpoint not confirmed for this run':'Choose a local run and review the checkpoint',kind:'story-checkpoint',guidance:null,source:a.sources?.[0],note:a.guidance};});
}
return {index,annotations,canonicalMatcher,regionOf,scope,record,requirements};
});
