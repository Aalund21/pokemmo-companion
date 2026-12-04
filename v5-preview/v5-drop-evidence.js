(function(root,factory){ const api=factory(); if(typeof module==='object'&&module.exports)module.exports=api;else root.V5DropEvidence=api; })(typeof globalThis!=='undefined'?globalThis:this,function buildDropEvidence(){
  const methods=Object.freeze({
    held:["pokemon"],pickup:["battle"],trainerPickup:["battle"],rockDirect:["rock"],rockHeld:["pokemon","rock"],headbutt:["tree","battle","pokemon"],phenomenon:["phenomenon"],raid:["raid"],event:["event","reward"],repeatable:["interaction","day"],other:["interaction"]
  });
  const regions=["Kanto","Johto","Hoenn","Sinnoh","Unova"];
  const clean=x=>typeof x==="string"?x.trim():"";
  const key=x=>clean(x).toLowerCase();
  const validDate=x=>/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+"T00:00:00Z"))&&new Date(x+"T00:00:00Z").toISOString().slice(0,10)===x;
  function context(row){
    if(!row||typeof row!=="object") throw Error("Missing observation");
    const {method,unit,region}=row;
    if(!Object.hasOwn(methods,method)||!methods[method].includes(unit)||!regions.includes(region)) throw Error("Invalid drop method, denominator or region");
    const c={item:clean(row.item),region,area:clean(row.area),method,unit,species:clean(row.species),encounter:clean(row.encounter),boost:clean(row.boost),patch:clean(row.patch),conditions:clean(row.conditions)};
    if(!c.item||!c.area||!c.encounter||!c.boost||!c.patch||!c.conditions) throw Error("Exact observation context required");
    if(unit==="pokemon"&&!c.species) throw Error("Species required for per-Pokemon evidence");
    return c;
  }
  function signature(c){return JSON.stringify(Object.values(c).map(key));}
  function normalize(row){
    const c=context(row);
    const id=clean(row.id),date=clean(row.date);
    if(!id||!validDate(date)||!Number.isSafeInteger(row.attempts)||row.attempts<1||!Number.isSafeInteger(row.successes)||row.successes<0||row.successes>row.attempts) throw Error("Invalid sample identity, date or count");
    return {...c,id,date,attempts:row.attempts,successes:row.successes};
  }
  function estimate(rows){
    if(!Array.isArray(rows)||!rows.length)return {status:"unknown",probability:null,interval95:null,attempts:0,successes:0};
    const seen=new Map();let c=null,n=0,s=0;
    for(const row of rows){
      const r=normalize(row),sig=signature(context(r));
      if(c!==null&&c!==sig)throw Error("Cannot pool different methods, areas, patches or conditions");
      c=sig;
      const fingerprint=JSON.stringify(r);
      if(seen.has(r.id)){if(seen.get(r.id)!==fingerprint)throw Error("Conflicting sample identity");continue;}
      seen.set(r.id,fingerprint);n+=r.attempts;s+=r.successes;
      if(!Number.isSafeInteger(n)||!Number.isSafeInteger(s))throw Error("Sample total too large");
    }
    const p=s/n,z=1.959963984540054,z2=z*z,d=1+z2/n,mid=(p+z2/(2*n))/d,half=z*Math.sqrt((p*(1-p)+z2/(4*n))/n)/d;
    return {status:"observed",probability:p,interval95:[s===0?0:Math.max(0,mid-half),s===n?1:Math.min(1,mid+half)],attempts:n,successes:s,samples:seen.size,unit:rows[0].unit};
  }
  function forecast(probability,attempts){
    if(probability===null)return {expectedSuccessfulAttempts:null,chanceAtLeastOne:null};
    if(typeof probability!=="number"||!Number.isFinite(probability)||probability<0||probability>1||!Number.isSafeInteger(attempts)||attempts<0)throw Error("Invalid forecast");
    return {expectedSuccessfulAttempts:probability*attempts,chanceAtLeastOne:attempts===0?0:probability===1?1:-Math.expm1(attempts*Math.log1p(-probability))};
  }
  const source="https://pokemmo.shoutwiki.com/wiki/Pickup";
  const leads=[
    ["Johto","Route 34","TwistedSpoon"],["Johto","Route 42","Poison Barb"],
    ["Hoenn","Route 110","Magnet"],["Hoenn","Route 111","Shiny Stone"],["Hoenn","Fiery Path","Fire Stone"],
    ["Hoenn","Granite Cave","Metal Coat"],["Hoenn","Meteor Falls","Sun Stone"],
    ["Sinnoh","Route 211","Metal Coat"],["Sinnoh","Route 227","Earth Plate"]
  ].map(([region,area,item])=>({region,area,item,method:"pickup",unit:"battle",probability:null,status:"community-listed",source}));
  function searchLeads(filters={}){
    const fields=["item","region","area","method"];
    return leads.filter(r=>fields.every(f=>!clean(filters[f])||key(r[f]).includes(key(filters[f])))).map(r=>({...r}));
  }
  return {methods,normalize,estimate,forecast,searchLeads};
});
