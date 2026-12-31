/* Shared source-scoped service/trade directory; never an inferred actor or map pin. */
const V5NpcReferenceRecords=(()=>{
'use strict';
const F=typeof module==='object'&&module.exports?require('./v5-canonical-area-records.js'):V5CanonicalAreaRecords;
// Service notes are area references, not identities or map pins. Only a trade
// whose source is explicitly tied to a unique canonical NPC may join its card.
function compactNpcReferences(routes,r,A){
 if(!Array.isArray(routes)||!F.validArea(r)||r.referenceOnly||routes.filter(x=>x.id===r.id).length!==1||routes.find(x=>x.id===r.id)!==r)return {services:[],trades:[]};
 const services=A.npcServiceNotes(r),trades=A.npcTradeReferences(routes,r.id).map(t=>{
  const id=t.id.startsWith('npc:')?t.id.slice(4):null,actor=id&&F.resolveAreaRecord(routes,JSON.stringify([r.id,'npcs',id]));
  const item=t.status==='source-listed'&&t.itemKey?F.resolveAreaRecord(routes,t.itemKey):null;
  return {...t,actorId:actor?.kind==='npcs'?id:null,rewardKey:item?.kind==='items'&&item.record.name===t.held?t.itemKey:null};
 });
 const unique=list=>{const counts=F.idCounts(list);return list.filter(x=>counts.get(x.id)===1&&typeof x.source==='string'&&x.source.startsWith('https://'));};
 return {services:unique(services),trades:unique(trades)};
}
function compactNpcReferenceMatches(row,query=''){
 const norm=v=>String(v??'').replace(/♀/g,' female ').replace(/♂/g,' male ').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const hay=norm([row.name,row.detail,row.location,row.input,row.output,row.gender,row.held,row.status,row.input!==undefined?'trade':'service',row.source].filter(Boolean).join(' '));
 return norm(query).split(' ').filter(Boolean).every(w=>['male','female'].includes(w)?hay.split(' ').includes(w):hay.includes(w));
}
function compactTradeTarget(routes,r,A,id,side,target){
 const rows=compactNpcReferences(routes,r,A).trades.filter(x=>x.id===id);
 if(rows.length!==1||rows[0].status!=='source-listed')return false;
 const q=rows[0];
 return side==='reward'?!!q.rewardKey&&q.rewardKey===target:['input','output'].includes(side)&&!!q[side]&&q[side]===target;
}

function entries(routes,r,A){
 const q=compactNpcReferences(routes,r,A);
 return [['service',q.services],['trade',q.trades]].flatMap(([kind,rows])=>rows.map(record=>({kind,record,key:JSON.stringify([r.id,kind,record.id])})));
}
function resolve(routes,key,A){
 if(!Array.isArray(routes)||typeof key!=='string'||key.length>500)return null;
 let a;try{a=JSON.parse(key)}catch{return null}
 if(!Array.isArray(a)||a.length!==3||!a.every(x=>typeof x==='string'&&x.length>0&&x.length<=200)||!['service','trade'].includes(a[1])||JSON.stringify(a)!==key)return null;
 const hits=routes.filter(r=>r?.id===a[0]);if(hits.length!==1)return null;
 const area=hits[0],entry=entries(routes,area,A).find(x=>x.key===key);
 return entry?{area,...entry}:null;
}
return {compactNpcReferences,compactNpcReferenceMatches,compactTradeTarget,entries,resolve};
})();
if(typeof module==='object'&&module.exports)module.exports=V5NpcReferenceRecords;
