(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./v5-drop-ledger.js'));else root.V5DropStore=factory(root.V5DropLedger);})(globalThis,function storeFactory(lib){
 const clean=x=>typeof x==="string"?x.trim():"";
 const maxRows=10000;
 function open(storage,scope){
   if(!storage||typeof storage.getItem!=="function"||typeof storage.setItem!=="function")throw Error("Storage unavailable");
   const account=clean(scope?.accountId),character=clean(scope?.characterId);
   if(!account||!character||account.length>128||character.length>128)throw Error("Explicit account and character scope required");
   const key="mmo-drop-observations-v1:"+JSON.stringify([account,character]);
   function decode(raw){
     const ledger=lib.createLedger();if(raw===null)return {revision:0,ledger};
     const state=JSON.parse(raw);if(state?.version!==1||!Number.isSafeInteger(state.revision)||state.revision<1||!Array.isArray(state.rows)||state.rows.length>maxRows)throw Error("Invalid saved drop history; original retained");
     for(const row of state.rows){if(row.kind==="sample")ledger.addSample(row);else if(row.kind==="sighting")ledger.addSighting(row);else throw Error("Unknown saved observation");}
     if(ledger.query().length!==state.rows.length)throw Error("Duplicate saved observation");
     return {revision:state.revision,ledger};
   }
   let raw=storage.getItem(key),current=decode(raw);
   function edit(mutator){
     const candidate=decode(raw);const changed=mutator(candidate.ledger);if(changed===false)return false;
     const rows=candidate.ledger.query();if(rows.length>maxRows)throw Error("Observation limit reached");
     const revision=current.revision+1;if(!Number.isSafeInteger(revision))throw Error("Revision limit reached");
     if(storage.getItem(key)!==raw)throw Error("History changed in another view; reload before editing");
     const next=JSON.stringify({version:1,revision,rows});storage.setItem(key,next);raw=next;current={revision,ledger:candidate.ledger};return true;
   }
   // One scoped, atomic edit for already-reviewed import observations. Never infer missing evidence.
   function addBatch(rows){
     if(!Array.isArray(rows)||rows.length>maxRows)throw Error("Invalid observation batch");
     if(!rows.length)return false;
     return edit(ledger=>{let changed=false;for(const row of rows){let added;if(row?.kind==="sample")added=ledger.addSample(row);else if(row?.kind==="sighting")added=ledger.addSighting(row);else throw Error("Unknown imported observation");if(added)changed=true;}return changed;});
   }
   return {addBatch,query:f=>current.ledger.query(f),summarize:f=>current.ledger.summarize(f),addSample:r=>edit(l=>l.addSample(r)),addSighting:r=>edit(l=>l.addSighting(r)),remove:id=>edit(l=>l.remove(id)),clear:()=>edit(l=>{if(!l.query().length)return false;l.clear();return true;}),reload:()=>{const next=storage.getItem(key),state=decode(next);raw=next;current=state;},revision:()=>current.revision};
 }
 return {open};
});
