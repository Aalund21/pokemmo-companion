/* Batch exact-area indexing for historical Alpha references. No network or routing mutation. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5AlphaReferenceIndex=api;
})(globalThis,function(){
 'use strict';
 const norm=x=>String(x??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const key=(region,name)=>norm(region)+'|'+norm(name);
 function build(rows,routes){
  if(!Array.isArray(rows))throw Error('Expected historical Alpha records');
  const areas=new Map(),byArea=new Map(),byRecord=new Map(),unresolved=[];
  if(Array.isArray(routes))for(const r of routes){
   if(!r?.id)continue;
   const k=key(r.region,r.name),old=areas.get(k);
   // Null is deliberately ambiguous, even for duplicate entries with the same ID.
   areas.set(k,old===undefined?{id:r.id,name:r.name}:null);
  }
  let matched=0;
  for(const row of rows){
   let link;
   if(!row||!Array.isArray(routes))link={status:'unknown-record',areaId:null};
   else if(row.locationConflict)link={status:'source-conflict',areaId:null};
   else{
    // Exact named subzone only; never fall back to parent or cross regions.
    const area=areas.get(key(row.region,row.subzone||row.zone));
    link=area?{status:'matched-area-name',areaId:area.id,area:area.name,positionVerified:false,navigationVerified:false}
     :{status:area===null?'ambiguous-area':'unmatched-area',areaId:null};
   }
   byRecord.set(row,link);
   if(!link.areaId)unresolved.push({row,link});
   else{matched++;const bucket=byArea.get(link.areaId);if(bucket)bucket.push({row,link});else byArea.set(link.areaId,[{row,link}])}
  }
  return {byArea,byRecord,unresolved,matched,total:rows.length};
 }
 return {build};
});
