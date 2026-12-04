/* Advisory progression overlay. Never certifies crossing geometry. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5ProgressionGates=api;})(globalThis,function(){
'use strict';
function index(routes,source,key){
 const result=new Map();if(!source)return result;
 const byId=new Map(),counts=new Map(),names=new Map();
 for(const r of routes){counts.set(r.id,(counts.get(r.id)||0)+1);byId.set(r.id,r);const k=key(r.region,r.name);names.set(k,(names.get(k)||0)+1);}
 for(const a of source.annotations(routes)){const from=byId.get(a.from),to=byId.get(a.to);if(!from||!to||counts.get(a.from)!==1||counts.get(a.to)!==1)continue;
 const x=key(from.region,from.name),y=key(to.region,to.name);if(names.get(x)!==1||names.get(y)!==1)continue;
 result.set(JSON.stringify([x,y,a.direction]),{...a.reference,region:from.region,geometryReviewed:false,routeEligible:false});
 }
 return result;
}
function scope(raw,character){
 const run=typeof raw?.run==='string'?raw.run.trim().slice(0,100):'';
 const valid=typeof character==='string'&&character.trim()&&run;
 const evidence=valid&&Array.isArray(raw?.evidence)?raw.evidence.filter(e=>e&&e.character===character&&e.run===run&&e.region==='Unova'&&typeof e.checkpoint==='string'&&['confirmed','unconfirmed'].includes(e.state)).slice(0,100):[];
 return {character,run,evidence};
}
function record(raw,character,run,checkpoint,confirmed,source){
 const label=typeof run==='string'?run.trim():'';
 if(!character||!label||label.length>100||typeof confirmed!=='boolean'||!source.list().some(r=>r.checkpoints.some(c=>c.id===checkpoint)))throw Error('Choose a run and documented checkpoint');
 const old=scope(raw,character),evidence=old.run===label?old.evidence.filter(e=>e.checkpoint!==checkpoint):[];
 return {run:label,evidence:[...evidence,{character,run:label,region:'Unova',checkpoint,state:confirmed?'confirmed':'unconfirmed'}]};
}
function requirements(edge,context={}){
 const a=edge.storyGate;if(!a||!Array.isArray(a.checkpoints))return [];
 const scoped=scope(context.storyReview,context.character);
 return a.checkpoints.map(c=>{const matches=scoped.evidence.filter(e=>e.region===a.region&&e.checkpoint===c.id),available=matches.length>0&&matches.every(e=>e.state==='confirmed');
 return {region:a.region,requirement:'Story checkpoint: '+c.label,available,reason:available?'Confirmed for this character and run; crossing access still needs review':scoped.run?'Checkpoint not confirmed for this run':'Choose a local run and review the checkpoint',kind:'story-checkpoint',guidance:null,source:a.sources?.[0],note:a.guidance};});
}
return {index,scope,record,requirements};
});
