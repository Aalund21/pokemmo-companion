(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.V5ResourceReadiness=factory();})(globalThis,function factory(){
 const str=(x,label,max=160)=>{if(typeof x!=="string"||!x.trim()||x.trim().length>max)throw Error("Invalid "+label);return x.trim();};
 const int=(x,label,max=Number.MAX_SAFE_INTEGER)=>{if(!Number.isSafeInteger(x)||x<0||x>max)throw Error("Invalid "+label);return x;};
 const clone=x=>JSON.parse(JSON.stringify(x));
 function create(scope,areas){
  const identity=[str(scope?.accountId,"account",128),str(scope?.characterId,"character",128)];
  const known=new Map(areas.map(a=>[a.id,{region:a.region,area:a.name}]));
  const rows=new Map();
  function get(id){const r=rows.get(id);if(!r)throw Error("Unknown resource");return r;}
  function add(input){
   const id=str(input.id,"resource identity"),areaId=str(input.areaId,"area ID"),area=known.get(areaId);
   if(!area||rows.has(id)||rows.size>=1000)throw Error("Unknown area, duplicate resource or resource limit");
   const kind=str(input.kind,"resource type"),landmark=str(input.landmark,"unique landmark"),floor=str(input.floor,"floor or sector"),patch=str(input.patch,"patch"),conditions=str(input.conditions,"conditions");
   if([...rows.values()].some(r=>r.areaId===areaId&&r.floor.toLowerCase()===floor.toLowerCase()&&r.landmark.toLowerCase()===landmark.toLowerCase()))throw Error("Resource location already recorded");
   let cooldown=null;
   if(input.cooldown!==null&&input.cooldown!==undefined){
    const c=input.cooldown;
    if(c.kind==="exact-assumption")cooldown={kind:c.kind,seconds:int(c.seconds,"cooldown",86400000)};
    else if(c.kind==="conditional-bounds"){const lo=int(c.lowerExclusive,"last absent",86400000),hi=int(c.upperInclusive,"first ready",86400000);if(hi<=lo)throw Error("Invalid cooldown interval");cooldown={kind:c.kind,lowerExclusive:lo,upperInclusive:hi};}
    else throw Error("Unknown cooldown model");
   }
   let tile=null;
   if(input.tile!==null&&input.tile!==undefined){
    const t=input.tile;if(t.confirmed!==true)throw Error("Tile must be manually confirmed");
    tile={mapId:str(t.mapId,"map ID"),x:int(t.x,"tile x",10000),y:int(t.y,"tile y",10000),confirmed:true};
    if([...rows.values()].some(r=>r.areaId===areaId&&r.tile?.mapId===tile.mapId&&r.tile.x===tile.x&&r.tile.y===tile.y))throw Error("Tile already recorded");
   }
   rows.set(id,{id,areaId,...area,kind,landmark,floor,patch,conditions,cooldown,tile,last:null});return clone(rows.get(id));
  }
  function mark(id,state,at){
   const r=get(id);int(at,"observation timestamp");
   if(!["collected","available","absent"].includes(state))throw Error("Invalid resource observation");
   if(r.last&&at<=r.last.at)throw Error("Observation must be newer");
   const collectedAt=state==="collected"?at:state==="available"?null:r.last?.collectedAt??null;
   r.last={state,at,collectedAt};return clone(r);
  }
  function readiness(id,now){
   const r=get(id),last=r.last,c=r.cooldown;int(now,"current timestamp");
   const result=(status,extra={})=>({status,confirmed:false,readyAfter:null,...extra});
   if(!last)return result("unobserved");
   if(now<last.at)return result("clock-inconsistent");
   if(last.state==="available")return result("last-seen-available",{observedAt:last.at,readyAfter:0});
   if(last.collectedAt===null||!c)return result("unknown",{observedAt:last.at});
   const elapsed=(now-last.collectedAt)/1000;
   if(c.kind==="exact-assumption"){
    if(last.state==="absent"&&(last.at-last.collectedAt)/1000>=c.seconds)return result("model-conflict");
    return result(elapsed>=c.seconds?"estimated-ready":"estimated-cooldown",{readyAfter:Math.max(0,c.seconds-elapsed),assumption:c.kind});
   }
   if(last.state==="absent"&&(last.at-last.collectedAt)/1000>=c.upperInclusive)return result("model-conflict");
   const status=elapsed<=c.lowerExclusive?"estimated-cooldown":elapsed<c.upperInclusive?"estimated-window":"estimated-ready";
   return result(status,{readyAfter:Math.max(0,c.upperInclusive-elapsed),earliestAfter:Math.max(0,c.lowerExclusive-elapsed),assumption:c.kind});
  }
  function handoff(id,now){
   const r=get(id),s=readiness(id,now);if(s.readyAfter===null)return null;
   return {areaId:r.areaId,resourceId:r.id,label:r.floor+" — "+r.landmark,readyAfter:s.readyAfter,cooldown:r.cooldown?.kind==="exact-assumption"?r.cooldown.seconds:null,cooldownBounds:r.cooldown?.kind==="conditional-bounds"?{lowerExclusive:r.cooldown.lowerExclusive,upperInclusive:r.cooldown.upperInclusive,assumption:"fixed-cooldown"}:null,status:s.status,requiresManualConfirmation:true};
  }
  return {add,mark,readiness,handoff,query:(areaId)=>[...rows.values()].filter(r=>!areaId||r.areaId===areaId).map(clone),remove:id=>rows.delete(id),scope:()=>[...identity]};
 }
 return {create};
});
