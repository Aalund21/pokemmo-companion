import { createScopedImportQueue } from './scoped-import-queue.mjs';
// Private import review panel. Caller provides trusted local owner context and storage adapter. Does not read files, select active game profile, or infer progress. Owner confirmation and commit are separate. No network.
export function mountScopedImportReview(panel,{storage,context,clock=()=>Date.now(),document:doc=panel.ownerDocument}){
 const queue=createScopedImportQueue();
 const el=(tag,value)=>{const n=doc.createElement(tag);if(value!==undefined)n.textContent=value;return n};
 const status=el("p");status.setAttribute("role","status");
 const body=el("div");panel.replaceChildren(el("h2","Private export review"),el("p","Confirm the exact export and its owner. The active gameplay profile never determines where an export goes."),status,body);
 const profiles=context.profiles.filter(p=>p.ownerReviewed===true);
 const label=p=>`${p.accountLabel??p.accountId} / ${p.characterLabel??p.characterId}`;
 const getCtx=()=>({...context,now:clock()});
 let state=null,busy=false,viewIndex="";
 function makeButton(text,fn){const b=el("button",text);b.type="button";b.disabled=busy;b.addEventListener("click",fn);return b}
 function selectProfile(value,change){
   const s=el("select"),empty=el("option","Choose account and character");empty.value="";s.append(empty);
   for(let i=0;i<profiles.length;i++){const o=el("option",label(profiles[i]));o.value=String(i);s.append(o);}
   s.value=value;s.disabled=busy;s.addEventListener("change",()=>change(s.value));return s;
 }
 function field(parent,text,node){const l=el("label",text);l.append(node);parent.append(l)}
 const date=n=>Number.isSafeInteger(n)?new Date(n).toISOString():"Unknown";
 function draw(){
   body.replaceChildren();
   if(!state){body.append(el("p","No saved import state loaded."));return;}
   body.append(el("h3",`Pending exports (${state.pending.length})`));
   if(!state.pending.length)body.append(el("p","No exports waiting for review."));
   for(const row of state.pending){
     const card=el("section"),c=row.candidate;
     card.append(el("h4","Owned Pokémon export"),el("p","Export time: "+date(c.exportedAt)),el("p","File fingerprint: "+c.digest));
     for(const p of row.parts)card.append(el("p",`${p.kind==="owned-account"?"Shared account PC":"Personal PC and party"}: ${p.records.length} records`));
     if(row.battleBoxRequiresReview)card.append(el("p","Battle box details require separate review."));
     if(row.approval){
       const p=profiles.find(x=>x.accountId===row.approval.accountId&&x.characterId===row.approval.characterId);
       card.append(el("p","Confirmed owner: "+(p?label(p):"Owner no longer available")),el("p","Confirmation expires: "+date(row.approval.expiresAt)));
     }
     let selected="",confirmed=false;
     const picker=selectProfile("",v=>{selected=v;confirmed=false;check.checked=false;});
     field(card,"Confirm the destination",picker);
     const check=el("input");check.type="checkbox";check.disabled=busy;check.addEventListener("change",()=>{confirmed=check.checked});
     field(card,"I checked which account and character produced this exact export.",check);
     card.append(makeButton("Confirm owner",()=>{
       if(selected===""||!confirmed||!profiles[Number(selected)]){status.textContent="Choose and explicitly confirm the export owner.";return;}
       const p=profiles[Number(selected)];return apply({type:"confirm-owner",id:row.id,digest:c.digest,accountId:p.accountId,characterId:p.characterId,confirmed:true,expiresAt:clock()+10*60*1000});
     }));
     // Commit is separate from owner confirmation, even if a trusted identity may eventually support automatic import.
     if(row.approval)card.append(makeButton("Import confirmed export",()=>apply({type:"commit",id:row.id})));
     card.append(makeButton("Discard pending export",()=>apply({type:"discard",id:row.id})));
     body.append(card);
   }
   body.append(el("h3","Saved character inventory"));
   field(body,"View account and character",selectProfile(viewIndex,v=>{viewIndex=v;draw()}));
   if(viewIndex!==""&&profiles[Number(viewIndex)]){
     const p=profiles[Number(viewIndex)],v=queue.accountView(state,p.accountId,p.characterId,getCtx());
     const personal=JSON.stringify([p.accountId,p.characterId]),shared=JSON.stringify([p.accountId,null]);
     for(const [title,data,target,kind] of [["Personal PC and party",v.personal,personal,"owned-character"],["Shared account PC",v.shared,shared,"owned-account"]]){
       const cp=state.checkpoints.find(x=>x.destination===target&&x.kind===kind);
       body.append(el("p",`${title}: ${data?data.records.length:"Not imported"} · Last export: ${cp?date(cp.exportedAt):"Unknown"}`));
     }
     body.append(el("p",`${v.conflictCount} conflicting asset identities excluded; ${v.complete?"both inventory sections available":"inventory incomplete or unresolved"}.`));
     body.append(el("p","No Pokédex or story progress inferred from ownership."));
   }
 }
 async function refresh(){
   if(busy)return;busy=true;status.textContent="Reading private import state…";
   try{state=await storage.read(getCtx());if(state.owner!==context.owner)throw Error("Storage owner mismatch");status.textContent="Private import state loaded.";}
   catch(e){state=null;status.textContent="Cannot read import state: "+e.message}
   finally{busy=false;draw()}
 }
 async function apply(action){
   if(busy||!state)return;busy=true;const revision=state.revision;draw();
   try{
     const r=await storage.transition(getCtx(),{...action,expectedRevision:revision});
     state=await storage.read(getCtx());
     if(state.owner!==context.owner)throw Error("Storage owner mismatch");
     status.textContent=r.ok?`Saved: ${r.status}${r.conflictCount?` · ${r.conflictCount} inventory conflicts require review`:""}.`:`Not saved: ${r.reason}. Review current state.`;
   }catch(e){status.textContent="Import operation failed: "+e.message;try{state=await storage.read(getCtx());if(state.owner!==context.owner)state=null}catch{state=null}}
   finally{busy=false;draw()}
 }
 return {refresh,apply};
}
