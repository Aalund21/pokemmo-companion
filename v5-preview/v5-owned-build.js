(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.V5OwnedBuild=factory();})(globalThis,function factory(){
 const norm=v=>typeof v==="string"?v.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," "):"";
 const stats=(a,max)=>Array.isArray(a)&&a.length===6&&a.every(n=>Number.isInteger(n)&&n>=0&&n<=max);
 function read(dbApi,profile){
  if(typeof profile!=="string"||!profile.trim()||profile.length>160||!dbApi?.open)return Promise.reject(Error("Enter an exact local character profile label"));
  return new Promise((resolve,reject)=>{
   let db,done=false;function fail(e){if(done)return;done=true;db?.close();reject(e instanceof Error?e:Error(e?.message||"Snapshot read failed"));}
   let req;try{req=dbApi.open("mmo-v5-preview-official");}catch(e){fail(e);return;}
   req.onupgradeneeded=()=>{try{req.transaction.abort()}catch{}fail(Error("No existing official export database"));};req.onblocked=()=>fail(Error("Database busy"));req.onerror=()=>fail(req.error);
   req.onsuccess=()=>{db=req.result;if(done){db.close();return;}try{const tx=db.transaction("data","readonly"),r=tx.objectStore("data").get(JSON.stringify([profile,"owned"]));let value;r.onsuccess=()=>{value=r.result};r.onerror=()=>fail(r.error);tx.onerror=()=>fail(tx.error);tx.onabort=()=>fail(tx.error);tx.oncomplete=()=>{if(done)return;try{if(!value||!Array.isArray(value.data?.records)||typeof value.importedAt!=="string"||!Number.isFinite(Date.parse(value.importedAt)))throw Error("No valid owned Pokémon snapshot for this exact local profile");done=true;db.close();resolve({profile,importedAt:value.importedAt,records:value.data.records});}catch(e){fail(e);}};}catch(e){fail(e);}};
  });
 }
 function compare(snapshot,input){
  if(!snapshot||!Array.isArray(snapshot.records)||snapshot.records.length>100000||!norm(input?.species)||!Array.isArray(input.moves)||input.moves.length>4||input.moves.some(x=>!norm(x))||new Set(input.moves.map(norm)).size!==input.moves.length)throw Error("Invalid snapshot or exact build requirements");
  for(const [v,max] of [[input.ivMin,31],[input.evMin,252]])if(v!=null&&(!Array.isArray(v)||v.length!==6||v.some(x=>x!==null&&(!Number.isInteger(x)||x<0||x>max))))throw Error("Invalid six-stat targets");
  if(input.levelMin!=null&&(!Number.isInteger(input.levelMin)||input.levelMin<1||input.levelMin>100))throw Error("Invalid minimum level");
  const result=[],seen=new Set();for(const p of snapshot.records){
   if(!p||typeof p.object_id!=="string"||!p.object_id||seen.has(p.object_id))throw Error("Missing or duplicate Pokémon identity");seen.add(p.object_id);
   if(norm(p.species_name)!==norm(input.species))continue;
   const accountOnly=p.location==="accountPC"||!["party","pc"].includes(p.location);if(accountOnly&&input.includeAccountPC!==true)continue;
   const fields=[],push=(label,state)=>fields.push({label,state});
   for(const m of input.moves)push(m,Array.isArray(p.moves)?p.moves.some(x=>norm(x?.move_name)===norm(m))?"met":p.moves.every(x=>norm(x?.move_name))?"missing":"unknown":"unknown");
   if(input.ability)push("Ability: "+input.ability,norm(p.ability_name)?norm(p.ability_name)===norm(input.ability)?"met":"missing":"unknown");
   if(input.heldItem)push("Held item: "+input.heldItem,norm(p.held_item_name)?norm(p.held_item_name)===norm(input.heldItem)?"met":"missing":"unknown");
   if(input.emptySlot===true)push("Empty held-item slot",norm(p.held_item_name)?"missing":p.held_item_id===0||p.held_item_name===""&&p.held_item_id===null?"met":"unknown");
   if(input.levelMin!=null)push("Minimum level "+input.levelMin,Number.isInteger(p.level)?p.level>=input.levelMin?"met":"missing":"unknown");
   for(const [target,actual,max,name] of [[input.ivMin,p.iv,31,"IV"],[input.evMin,p.ev,252,"EV"]])if(target)for(let i=0;i<6;i++)if(target[i]!=null)push(["HP","Atk","Def","SpA","SpD","Spe"][i]+" "+name+" ≥ "+target[i],stats(actual,max)?actual[i]>=target[i]?"met":"missing":"unknown");
   const missing=fields.filter(x=>x.state==="missing").length,unknown=fields.filter(x=>x.state==="unknown").length;
   result.push({species:p.species_name,level:Number.isInteger(p.level)?p.level:null,location:p.location,accountOnly,ability:p.ability_name??null,heldItem:p.held_item_name??null,iv:stats(p.iv,31)?[...p.iv]:null,ev:stats(p.ev,252)?[...p.ev]:null,fields,missing,unknown,status:accountOnly?"account-storage-review":missing?"needs-preparation":unknown?"review":"snapshot-match",routeEligible:false});
  }
  return result.sort((a,b)=>Number(a.accountOnly)-Number(b.accountOnly)||a.missing-b.missing||a.unknown-b.unknown);
 }
 return {read,compare};
});
