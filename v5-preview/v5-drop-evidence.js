(function(root,factory){ const api=factory(); if(typeof module==='object'&&module.exports)module.exports=api;else root.V5DropEvidence=api; })(typeof globalThis!=='undefined'?globalThis:this,function buildDropEvidence(){
  const methods=Object.freeze({
    held:["pokemon"],pickup:["battle"],trainerPickup:["battle"],rockDirect:["rock"],rockHeld:["pokemon","rock"],headbutt:["tree","battle","pokemon"],phenomenon:["phenomenon"],raid:["raid"],event:["event","reward"],repeatable:["interaction","day"],other:["interaction"]
  });
  const regions=["Kanto","Johto","Hoenn","Sinnoh","Unova"];
  const clean=x=>typeof x==="string"?x.trim():"";
  const key=x=>clean(x).toLowerCase();
  const validDate=x=>/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+"T00:00:00Z"))&&new Date(x+"T00:00:00Z").toISOString().slice(0,10)===x;
  const heldMethod=m=>m==="held"||m==="rockHeld";
  const choices={outcome:["unknown","holder-observed","thief-acquired","covet-acquired","catch-acquired"],magnet:["unknown","inactive","active"],basis:["unknown","all-inspected","known-holders","eligible-rocks"]};
  const contextFields=["item","region","area","method","unit","species","encounter","boost","patch","conditions","heldOutcome","magnetState","denominatorBasis"];
  function context(row){
    if(!row||typeof row!=="object") throw Error("Missing observation");
    const {method,unit,region}=row;
    if(!Object.hasOwn(methods,method)||!methods[method].includes(unit)||!regions.includes(region)) throw Error("Invalid drop method, denominator or region");
    const c={item:clean(row.item),region,area:clean(row.area),method,unit,species:clean(row.species),encounter:clean(row.encounter),boost:clean(row.boost),patch:clean(row.patch),conditions:clean(row.conditions)};
    if(!c.item||!c.area||!c.encounter||!c.boost||!c.patch||!c.conditions) throw Error("Exact observation context required");
    if(unit==="pokemon"&&!c.species) throw Error("Species required for per-Pokemon evidence");
    if(heldMethod(method)){for(const [field,allowed] of [["heldOutcome",choices.outcome],["magnetState",choices.magnet],["denominatorBasis",choices.basis]]){c[field]=clean(row[field])||"unknown";if(!allowed.includes(c[field]))throw Error("Invalid held-item context: "+field);}if(c.denominatorBasis==="eligible-rocks"&&unit!=="rock"||unit==="rock"&&!["unknown","eligible-rocks"].includes(c.denominatorBasis))throw Error("Denominator basis must match count unit");if(c.denominatorBasis==="known-holders"&&c.heldOutcome==="holder-observed")throw Error("Use all inspected targets for holder frequency");}else{c.heldOutcome="";c.magnetState="";c.denominatorBasis="";}
    return c;
  }
  function signature(c){return JSON.stringify(Object.values(c).map(key));}
  function normalize(row){
    const c=context(row);
    const id=clean(row.id),date=clean(row.date);
    if(!id||!validDate(date)||!Number.isSafeInteger(row.attempts)||row.attempts<1||!Number.isSafeInteger(row.successes)||row.successes<0||row.successes>row.attempts) throw Error("Invalid sample identity, date or count");
    const itemCount=row.itemCount??null;if(itemCount!==null&&(!Number.isSafeInteger(itemCount)||itemCount<row.successes||(!row.successes&&itemCount!==0)))throw Error("Invalid total item quantity");if(c.heldOutcome==="holder-observed"&&itemCount!==null)throw Error("Observed holders are not acquired items");
    return {...c,id,date,attempts:row.attempts,successes:row.successes,itemCount};
  }
  function estimate(rows){
    if(!Array.isArray(rows)||!rows.length)return {status:"unknown",probability:null,interval95:null,attempts:0,successes:0};
    const seen=new Map();let c=null,n=0,s=0,quantity=0,quantityKnown=true;
    for(const row of rows){
      const r=normalize(row),sig=signature(context(r));
      if(c!==null&&c!==sig)throw Error("Cannot pool different methods, areas, patches or conditions");
      c=sig;
      const fingerprint=JSON.stringify(r);
      if(seen.has(r.id)){if(seen.get(r.id)!==fingerprint)throw Error("Conflicting sample identity");continue;}
      seen.set(r.id,fingerprint);n+=r.attempts;s+=r.successes;if(r.itemCount===null)quantityKnown=false;else quantity+=r.itemCount;
      if(!Number.isSafeInteger(n)||!Number.isSafeInteger(s)||!Number.isSafeInteger(quantity))throw Error("Sample total too large");
    }
    const p=s/n,z=1.959963984540054,z2=z*z,d=1+z2/n,mid=(p+z2/(2*n))/d,half=z*Math.sqrt((p*(1-p)+z2/(4*n))/n)/d;
    const first=context(rows[0]),forecastEligible=!heldMethod(first.method)||[first.heldOutcome,first.magnetState,first.denominatorBasis].every(x=>x!=="unknown");
    return {status:"observed",forecastEligible,itemCount:quantityKnown?quantity:null,itemsPerSuccess:quantityKnown&&s>0?quantity/s:null,probability:p,interval95:[s===0?0:Math.max(0,mid-half),s===n?1:Math.min(1,mid+half)],attempts:n,successes:s,samples:seen.size,unit:rows[0].unit};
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
  const additionalLeads=[
  {
    "region": "Kanto",
    "area": "Mt. Moon",
    "item": "Dome Fossil",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Mt. Moon",
    "item": "Everstone",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Mt. Moon",
    "item": "Hard Stone",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Mt. Moon",
    "item": "Moon Stone",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Kindle Road",
    "item": "Dome Fossil",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Kindle Road",
    "item": "Old Amber",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Kindle Road",
    "item": "Hard Stone",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Kindle Road",
    "item": "Nugget",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Mt. Ember",
    "item": "Charcoal",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Mt. Ember",
    "item": "Hard Stone",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Power Plant",
    "item": "Light Ball",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Power Plant",
    "item": "Magnet",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Power Plant",
    "item": "Metal Coat",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Power Plant",
    "item": "Thunderstone",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Pokémon Tower",
    "item": "Spell Tag",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Pokémon Tower",
    "item": "Thick Club",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Pallet Town",
    "item": "King's Rock",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Pallet Town",
    "item": "Mystic Water",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Pallet Town",
    "item": "Poison Barb",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Pallet Town",
    "item": "Water Stone",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Victory Road",
    "item": "Black Belt",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Victory Road",
    "item": "Hard Stone",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Victory Road",
    "item": "Thick Club",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Viridian Forest",
    "item": "Leaf Stone",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Viridian Forest",
    "item": "Light Ball",
    "method": "pickup",
    "unit": "battle",
    "source": "https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014",
    "note": "Source lists a Pickup reward; exact Trainer versus Pokémon Pickup eligibility and probability not established.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Kindle Road",
    "species": "Meowth",
    "item": "Amulet Coin",
    "method": "held",
    "unit": "pokemon",
    "source": "https://forums.pokemmo.com/index.php?/topic/186350-amulet-coin-farming-money-making-method-kanto-most-optimised-version/",
    "note": "Grass encounter or horde lead; verify current conditions.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Kindle Road",
    "species": "Meowth",
    "item": "Quick Claw",
    "method": "held",
    "unit": "pokemon",
    "source": "https://forums.pokemmo.com/index.php?/topic/186350-amulet-coin-farming-money-making-method-kanto-most-optimised-version/",
    "note": "Grass encounter or horde lead; verify current conditions.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Route 6",
    "species": "Magnemite",
    "item": "Metal Coat",
    "method": "held",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Horde",
    "note": "Grass horde listing.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Route 6",
    "species": "Magnemite",
    "item": "Magnet",
    "method": "held",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Horde",
    "note": "Grass horde listing.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Route 10",
    "species": "Magnemite",
    "item": "Metal Coat",
    "method": "held",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Horde",
    "note": "Grass horde listing.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Route 10",
    "species": "Magnemite",
    "item": "Magnet",
    "method": "held",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Horde",
    "note": "Grass horde listing.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Rock Tunnel",
    "species": "Geodude",
    "item": "Everstone",
    "method": "held",
    "unit": "pokemon",
    "source": "https://tomato-lettuce-37en.squarespace.com/guides/item-farming",
    "note": "Cave encounter lead.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Mt. Moon",
    "species": "Geodude",
    "item": "Everstone",
    "method": "held",
    "unit": "pokemon",
    "source": "https://tomato-lettuce-37en.squarespace.com/guides/item-farming",
    "note": "Cave encounter lead.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Kanto",
    "area": "Celadon City",
    "species": "Muk",
    "item": "Toxic Orb",
    "method": "held",
    "unit": "pokemon",
    "source": "https://tomato-lettuce-37en.squarespace.com/guides/item-farming",
    "note": "Pond encounter lead; verify ability and move constraints.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Johto",
    "area": "Route 39",
    "species": "Meowth",
    "item": "Amulet Coin",
    "method": "held",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Johto_Route_39",
    "note": "Grass; encounter varies by time and season.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Johto",
    "area": "Route 39",
    "species": "Meowth",
    "item": "Quick Claw",
    "method": "held",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Johto_Route_39",
    "note": "Grass; encounter varies by time and season.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Johto",
    "area": "Route 39",
    "species": "Magnemite",
    "item": "Metal Coat",
    "method": "held",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Johto_Route_39",
    "note": "Grass; verify encounter conditions.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Johto",
    "area": "Route 39",
    "species": "Magnemite",
    "item": "Magnet",
    "method": "held",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Johto_Route_39",
    "note": "Grass; verify encounter conditions.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Johto",
    "area": "Route 39",
    "species": "Miltank",
    "item": "Moomoo Milk",
    "method": "held",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Johto_Route_39",
    "note": "Grass encounter lead.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Johto",
    "area": "Union Cave",
    "species": "Onix",
    "item": "Hard Stone",
    "method": "held",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Union_Cave",
    "note": "B1F/B2F cave listings.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Johto",
    "area": "Union Cave",
    "species": "Onix",
    "item": "Lagging Tail",
    "method": "held",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Union_Cave",
    "note": "B1F/B2F cave listings.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Johto",
    "area": "Union Cave",
    "species": "Onix",
    "item": "Metal Coat",
    "method": "held",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Union_Cave",
    "note": "B1F/B2F cave listings.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Johto",
    "area": "Union Cave",
    "species": "Geodude",
    "item": "Everstone",
    "method": "held",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Union_Cave",
    "note": "B1F/B2F cave listings.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Johto",
    "area": "Union Cave",
    "species": "Geodude",
    "item": "Hard Stone",
    "method": "held",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Union_Cave",
    "note": "B1F/B2F cave listings.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Johto",
    "area": "Route 47",
    "species": "Chansey",
    "item": "Lucky Egg",
    "method": "held",
    "unit": "pokemon",
    "source": "https://tomato-lettuce-37en.squarespace.com/guides/item-farming",
    "note": "Verify exact egg variant and current encounter conditions.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Hoenn",
    "area": "New Mauville",
    "species": "Magnemite",
    "item": "Magnet",
    "method": "held",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Horde",
    "note": "Cave horde listing.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Hoenn",
    "area": "New Mauville",
    "species": "Magnemite",
    "item": "Metal Coat",
    "method": "held",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Horde",
    "note": "Cave horde listing.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Hoenn",
    "area": "Mt. Pyre",
    "species": "Vulpix",
    "item": "Charcoal",
    "method": "held",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Horde",
    "note": "Grass horde listing.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Hoenn",
    "area": "Mt. Pyre",
    "species": "Vulpix",
    "item": "Rawst Berry",
    "method": "held",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Horde",
    "note": "Grass horde listing.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Hoenn",
    "area": "Ever Grande City",
    "species": "Luvdisc",
    "item": "Heart Scale",
    "method": "held",
    "unit": "pokemon",
    "source": "https://tomato-lettuce-37en.squarespace.com/guides/item-farming",
    "note": "Fishing lead; Super Rod listed.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Hoenn",
    "area": "Ever Grande City",
    "species": "Corsola",
    "item": "Red Shard",
    "method": "held",
    "unit": "pokemon",
    "source": "https://tomato-lettuce-37en.squarespace.com/guides/item-farming",
    "note": "Fishing lead.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Hoenn",
    "area": "Route 120",
    "species": "Absol",
    "item": "Life Orb",
    "method": "held",
    "unit": "pokemon",
    "source": "https://tomato-lettuce-37en.squarespace.com/guides/item-farming",
    "note": "Verify current encounter conditions.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Sinnoh",
    "area": "Route 214",
    "species": "Geodude",
    "item": "Everstone",
    "method": "held",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Route_214",
    "note": "Grass listing; seasonal conditions apply.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Sinnoh",
    "area": "Route 214",
    "species": "Geodude",
    "item": "Everstone",
    "method": "rockHeld",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Route_214",
    "note": "Rock encounter, not direct rock reward.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Sinnoh",
    "area": "Route 214",
    "species": "Geodude",
    "item": "Hard Stone",
    "method": "rockHeld",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Route_214",
    "note": "Rock encounter, not direct rock reward.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Sinnoh",
    "area": "Route 214",
    "species": "Graveler",
    "item": "Everstone",
    "method": "rockHeld",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Route_214",
    "note": "Rock encounter, not direct rock reward.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Sinnoh",
    "area": "Route 214",
    "species": "Graveler",
    "item": "Hard Stone",
    "method": "rockHeld",
    "unit": "pokemon",
    "source": "https://pokemmo.shoutwiki.com/wiki/Route_214",
    "note": "Rock encounter, not direct rock reward.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Unova",
    "area": "Wellspring Cave",
    "species": "Roggenrola",
    "item": "Everstone",
    "method": "held",
    "unit": "pokemon",
    "source": "https://tomato-lettuce-37en.squarespace.com/guides/item-farming",
    "note": "Cave encounter lead.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Unova",
    "area": "Wellspring Cave",
    "species": "Roggenrola",
    "item": "Hard Stone",
    "method": "held",
    "unit": "pokemon",
    "source": "https://tomato-lettuce-37en.squarespace.com/guides/item-farming",
    "note": "Cave encounter lead.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Unova",
    "area": "Route 13",
    "species": "Absol",
    "item": "Life Orb",
    "method": "held",
    "unit": "pokemon",
    "source": "https://tomato-lettuce-37en.squarespace.com/guides/item-farming",
    "note": "Verify current encounter conditions.",
    "status": "community-listed",
    "probability": null
  },
  {
    "region": "Unova",
    "area": "Route 13",
    "species": "Heatmor",
    "item": "Flame Orb",
    "method": "held",
    "unit": "pokemon",
    "source": "https://tomato-lettuce-37en.squarespace.com/guides/item-farming",
    "note": "Horde lead; verify current conditions.",
    "status": "community-listed",
    "probability": null
  }
];
  const formNotes=[{species:"Basculin (Blue-Striped Form)",item:"Deep Sea Scale",previousItem:"Deep Sea Tooth",patch:"2026-10-30",source:"https://forums.pokemmo.com/index.php?/topic/201356-changelog-30102026/&do=findComment&comment=2248845",note:"Official correction for wild Blue-Striped Basculin. Older Tooth observations must not be treated as current Scale observations. Exact location, probability and other form's current held item are not established by this correction.",probability:null,routeEligible:false}];
  function formReferences(filters={}){return formNotes.filter(r=>["species","item"].every(k=>!clean(filters[k])||key(r[k]).includes(key(filters[k]))||k==="item"&&key(r.previousItem).includes(key(filters[k])))).map(r=>({...r}));}
  function searchLeads(filters={}){
    const fields=["item","region","area","method","species"];
    return [...leads,...additionalLeads].filter(r=>fields.every(f=>!clean(filters[f])||key(r[f]).includes(key(filters[f])))).map(r=>({...r}));
  }
  return {methods,contextFields,normalize,estimate,forecast,searchLeads,formReferences};
});
