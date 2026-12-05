(function(){
 const api=globalThis.V5EVItemReference,form=document.getElementById("evItemReference"),result=document.getElementById("evItemResult"),sources=document.getElementById("evItemSources");
 const add=(p,tag,text)=>{const n=document.createElement(tag);n.textContent=text;p.append(n);return n;};
 const links=[["Training Link — official introduction","trainingLink"],["Exp. Share and Macho Brace discussion","shareMacho"],["Item reference","itemDex"],["Breeding braces reference","braces"],["Power items and EV training discussion","noPowerEV"],["Exp. Reamplifier testing","reamplifier"]];
 for(const [title,key] of links){const p=add(sources,"p",""),a=add(p,"a",title);a.href=api.sources[key];a.target="_blank";a.rel="noopener noreferrer";}
 const reason={"missing-recipient":"Enter a recipient configuration.","unreviewed-held-item":"Choose the exact held item.","active-reamplifier":"Party-wide Reamplifier rules require a separate review; no raw award modeled.","unreviewed-reamplifier":"Confirm the party-wide Reamplifier state.","unreviewed-award-eligibility":"Review individual eligibility, including fainting and actual award conditions.","unreviewed-participation":"Confirm actual participation.","invalid-base-ev":"Enter a nonnegative whole base EV value."};
 form.addEventListener("input",e=>{if(e.target.name!=="eligible")form.elements.namedItem("eligible").checked=false;result.replaceChildren();});
 form.addEventListener("submit",e=>{e.preventDefault();result.replaceChildren();const d=new FormData(form),base=d.get("baseEV"),part=d.get("participated");const r=api.modelRecipient({held:d.get("held"),reamplifier:d.get("reamplifier"),eligible:d.get("eligible")==="on",participated:part==="yes"?true:part==="no"?false:null,baseEV:base==null||String(base).trim()===""?null:Number(base)});
 if(r.status!=="modeled"){add(result,"p",reason[r.reason]||"Review conditions before modeling.");return;}
 add(result,"strong",r.rawEV+" modeled raw EVs · multiplier "+r.multiplier+"×");
 if(r.blocksXP)add(result,"p","Training Link blocks experience gain.");
 if(r.halvesBattleSpeed)add(result,"p","Macho Brace halves this holder's battle speed.");
 if(r.breedingStat)add(result,"p","Power item: breeding stat "+r.breedingStat.toUpperCase()+"; no extra EV multiplier modeled.");
 add(result,"p","Before stat and total caps. Verify actual credited EVs, including other recipients. Not a confirmed gain.");
 });
})();
