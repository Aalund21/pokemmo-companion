(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.V5BuildReferenceRead=factory();})(globalThis,function factory(){
 const kinds=["species","moves","items"],dbName="mmo-v5-preview-official";
 function read(indexedDB){
  return new Promise((resolve,reject)=>{
   if(!indexedDB||typeof indexedDB.open!=="function"){reject(Error("Browser reference storage unavailable"));return;}
   let db=null,finished=false;
   const fail=e=>{if(finished)return;finished=true;try{db?.close()}catch{}reject(e instanceof Error?e:Error(String(e?.message||e||"Reference storage read failed")));};
   let request;try{request=indexedDB.open(dbName);}catch(e){fail(e);return;}
   request.onupgradeneeded=()=>{try{request.transaction.abort()}catch{}fail(Error("No existing official reference database. Import in the main app first."));};
   request.onblocked=()=>fail(Error("Reference database busy; retry after closing other upgrade tabs."));
   request.onerror=()=>fail(request.error);
   request.onsuccess=()=>{
    db=request.result;if(finished){db.close();return;}
    try{
     const tx=db.transaction("data","readonly"),store=tx.objectStore("data"),records={};
     for(const kind of kinds){const r=store.get("reference:"+kind);r.onsuccess=()=>{records[kind]=r.result??null;};r.onerror=()=>fail(r.error);}
     tx.onerror=()=>fail(tx.error);tx.onabort=()=>fail(tx.error||Error("Reference read aborted"));
     tx.oncomplete=()=>{if(finished)return;try{const data={},metadata={};for(const kind of kinds){const row=records[kind];if(!row||!Array.isArray(row.data)||!row.data.length||typeof row.importedAt!=="string"||!Number.isFinite(Date.parse(row.importedAt)))throw Error("Missing or invalid imported "+kind+" reference; use main import center or local file fallback.");data[kind]=row.data;metadata[kind]=row.importedAt;}finished=true;db.close();resolve({data,metadata});}catch(e){fail(e);}};
    }catch(e){fail(e);}
   };
  });
 }
 return {read};
});
