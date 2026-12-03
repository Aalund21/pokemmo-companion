import { createDirectTradeTools } from './direct-trade-reference.mjs';
// Optional DOM integration helper. Call only in the private owned-Pokémon view; callbacks render existing app forms. No automatic posting, game actions or network calls. Caller supplies current selected record and reviewed attribute mapping.
export function mountOwnedTradeActions(container, {getSelected, getContext, openSearch, openListingDraft, showError, document:doc=container?.ownerDocument}={}){
 if(!container||!doc||typeof getSelected!=="function"||typeof getContext!=="function"||typeof openSearch!=="function"||typeof openListingDraft!=="function"||typeof showError!=="function")throw TypeError("Missing trade action integration");
 const tools=createDirectTradeTools();
 const panel=doc.createElement("div");panel.className="owned-trade-actions";
 panel.setAttribute("aria-label","Companion trade tools");
 const makeButton=(label,fn)=>{
   const b=doc.createElement("button");b.type="button";b.textContent=label;
   b.addEventListener("click",()=>{try{const selected=getSelected();if(!selected)throw Error("Select an imported Pokémon first.");
     const context=getContext();
     const owned=tools.fromOwned(selected.record,selected.reviewedAttributes,context);
     fn(owned);
   }catch(e){showError(e instanceof Error?e.message:"Unable to prepare trade action.");}});
   panel.appendChild(b);return b;
 };
 const search=makeButton("Search similar Pokémon",owned=>openSearch(tools.comparableSearch(owned,"minimum")));
 const exact=makeButton("Search exact stats",owned=>openSearch(tools.comparableSearch(owned,"exact")));
 const listing=makeButton("List for direct sale",owned=>{
   if(owned.tradeable!==true)throw Error("Confirm that this Pokémon can be traded before listing it.");
   // No price or listing submission inferred. Existing app opens a private review form.
   openListingDraft(owned);
 });
 const note=doc.createElement("p");note.textContent="Uses your selected imported Pokémon. Review the details and complete any trade manually in PokeMMO.";panel.appendChild(note);
 container.appendChild(panel);
 return {panel,search,exact,listing,remove:()=>panel.remove()};
}
