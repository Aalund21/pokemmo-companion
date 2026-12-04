(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.V5EVDraft=factory();})(globalThis,function(){
 const value=(v)=>String(v??"").trim();
 const zero="0,0,0,0,0,0",target="0,252,0,0,0,252";
 function pending(kind,fields){
  if(!fields||typeof fields!=="object")throw Error("Missing draft fields");
  if(kind==="party")return Boolean(value(fields.label)||(value(fields.participation)&&fields.participation!=="unknown")||fields.confirmed==="on"||fields.confirmed===true||Object.entries(fields).some(([k,v])=>/^(current|target|yield)[0-5]$/.test(k)&&value(v)!=="0"));
  if(kind==="member")return Boolean(value(fields.label)||value(fields.current)!==zero||value(fields.target)!==target);
  if(kind==="option")return Boolean(value(fields.label)||value(fields.seconds)||value(fields.setup)||fields.reviewed==="on"||fields.reviewed===true||Object.entries(fields).some(([k,v])=>k.startsWith("gain-")&&value(v)!==zero||k.startsWith("confirm-")&&(v==="on"||v===true)));
  throw Error("Unknown EV draft kind");
 }
 function requireClear(kind,fields){if(pending(kind,fields))throw Error("Add or clear the unfinished "+(kind==="option"?"training configuration":"party member")+" before calculating.");}
 return {pending,requireClear};
});
