(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.V5BuildLeadTransfer=factory();})(globalThis,function(){
 const key="v5:build-acquisition-lead:1",ttl=600000;
 const str=(v,n,max)=>{if(typeof v!=="string"||!v.trim()||v.length>max)throw Error("Invalid "+n);return v.trim();};
 function lead(v){const kind=v.kind;if(!["listed-item","encounter-lead"].includes(kind))throw Error("Invalid acquisition kind");const source=str(v.source,"source",500);if(!/^https:\/\//i.test(source))throw Error("Invalid reference URL");return {kind,target:str(v.target,"target",160),area:str(v.area,"area",160),region:str(v.region,"region",80),source};}
 function put(storage,row,now=Date.now()){if(!Number.isSafeInteger(now)||now<0)throw Error("Invalid transfer time");storage.setItem(key,JSON.stringify({version:1,created:now,lead:lead(row)}));}
 function take(storage,now=Date.now()){const raw=storage.getItem(key);if(!raw)return null;storage.removeItem(key);try{if(raw.length>4096)throw Error();const v=JSON.parse(raw);if(v.version!==1||!Number.isSafeInteger(v.created)||!Number.isSafeInteger(now)||v.created<0||v.created>now||now-v.created>=ttl)throw Error();return lead(v.lead);}catch{throw Error("Expired or invalid acquisition lead; send again.");}}
 function clear(storage){storage.removeItem(key);}
 return {put,take,clear};
});
