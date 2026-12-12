(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./v5-ev-preparation.js'));else root.V5EVTransfer=factory(root.V5EVPreparation);})(globalThis,function(ev){
 const key="v5:ev-target-transfer:1",ttl=10*60*1000;
 const destinations=["party","optimizer"];
 function rows(members){if(!Array.isArray(members)||!members.length||members.length>6)throw Error("Choose 1–6 Pokémon spreads");return members.map(m=>{const d=ev.deficits(m.current,m.target);return {current:d.current,target:d.target};});}
 function put(storage,to,members,now=Date.now()){
  if(!destinations.includes(to)||!Number.isSafeInteger(now)||now<0)throw Error("Invalid transfer destination");
  const data={version:1,to,created:now,members:rows(members)};if(to==="party"&&data.members.length!==1)throw Error("Transfer one member to the party draft");
  storage.setItem(key,JSON.stringify(data));return data.members.length;
 }
 function read(storage,to,now=Date.now()){
  if(!destinations.includes(to)||!Number.isSafeInteger(now)||now<0)throw Error("Invalid transfer destination");
  const raw=storage.getItem(key);if(!raw)return null;
  let data;try{if(raw.length>4096)throw Error("Oversized transfer");data=JSON.parse(raw);if(data.version!==1||!destinations.includes(data.to)||!Number.isSafeInteger(data.created)||data.created>now||now-data.created>=ttl)throw Error("Expired or invalid transfer");if(data.to!==to)return null;const m=rows(data.members);if(to==="party"&&m.length!==1)throw Error("Invalid party transfer");return m;}catch(e){storage.removeItem(key);throw Error("Expired or invalid EV transfer; send again from the previous tool.");}
 }
 function take(storage,to,now=Date.now()){const data=read(storage,to,now);if(data)storage.removeItem(key);return data;}
 function clear(storage){storage.removeItem(key);}
 return {put,read,take,clear};
});
