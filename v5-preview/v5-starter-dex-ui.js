(function(){
'use strict';
const D=V5StarterDex,empty=Object.freeze([]);
const typeChoices=V5DexTypeFilter.types;
function prefs(){
 const u=V().ui.starterDexV5??={query:'',generation:'all',region:'',method:'',evidence:'all',page:0,selected:null};
 // Clear obsolete saved Fairy filters without changing either search or egg-group preferences.
 for(const key of ['typeFirst','typeSecond'])if(u[key]&&!typeChoices.includes(u[key])){u[key]='';u.page=0;}
 return u;
}
let cache=null,acquisitionCache=null,evolutionLookupCache=null,openSpecies=null;
const detailReferenceLookup=D.createDetailReferenceLookup((...args)=>V5Reference.index(...args));
function detailReference(){return detailReferenceLookup(v5Data('species')||empty,v5Data('items')||empty,v5Data('moves')||empty);}
function evolutionLookup(){const species=v5Data('species')||empty;if(!evolutionLookupCache||evolutionLookupCache.species!==species)evolutionLookupCache={species,byId:D.uniqueEvolutionLookup(species)};return evolutionLookupCache.byId;}
function index(){const species=v5Data('species')||empty,rs=typeof V5Routes==='undefined'?empty:V5Routes;if(!cache||cache.species!==species||cache.rs!==rs)cache={species,rs,I:D.build(names,species,rs)};return cache.I}

const progressFields=[
 ['seen','Seen','Seen in your character’s records'],['caught','Caught','Personally caught; not implied by ownership, trade, or evolution'],
 ['ot','OT','Original trainer; only explicit confirmation'],['owned','Owned','In your character’s last party or PC snapshot, or manually marked'],
 ['shiny','Shiny','Shiny marked or recorded'],['alpha','Alpha','Alpha marked or recorded']
];
let progressEvidence=null;
function progressIndex(){
 const owned=v5Data('owned')?.records,history=V().drafts.personalEventsV5?.dex;
 if(progressEvidence?.owner===state.current&&progressEvidence.owned===owned&&progressEvidence.history===history)return progressEvidence;
 const records=Array.isArray(owned)?owned.filter(r=>r.location==='pc'||r.location==='party'||r.locations?.some(k=>k==='pc'||k==='party')):[];
 const observed=typeof V5Evidence==='undefined'?{}:V5Evidence.ownedFlags(names,records).flags;
 const caught=new Set(Array.isArray(history)?history.filter(x=>x?.kind==='catch').map(x=>x.species):[]);
 return progressEvidence={owner:state.current,owned,history,observed,caught};
}
function progressEvidenceFor(id){const known=progressIndex(),found=known.observed[id];return {...found,owned:!!found,caught:known.caught.has(id)};}
function progressMarked(id,field){return p().dex?.[id]?.[field]===true||progressEvidenceFor(id)[field]===true;}
function progressMarkup(x,inline=false){
 const saved=p().dex?.[x.id],evidence=progressEvidenceFor(x.id);
 return '<div class="dex-progress-flags" data-dex-progress aria-label="Character Pokédex progress">'+progressFields.map(([field,label,info])=>{
  const observed=evidence[field]===true,manual=saved?.[field]===true,marked=observed||manual;
  const desc=label+(marked?' marked':' not recorded')+' · '+info+(observed?' · From a local record':'');
  return '<button class="dex-progress-flag" type="button" data-dex-mark-progress="'+field+'" data-marked="'+marked+'" title="'+esc(desc)+'" aria-label="'+esc(inline?x.name+': '+label:label)+'" aria-pressed="'+marked+'"'+
   (observed?' aria-disabled="true"':'')+'><span aria-hidden="true">'+(marked?'✓':'–')+' </span>'+label+'</button>';
 }).join('')+'</div>';
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-dex-mark-progress]'),field=el?.dataset.dexMarkProgress;
 if(!el||sub!=='Find Pokémon'||!progressFields.some(([key])=>key===field))return;
 const footer=el.closest('#starter-dex-popup .dex-progress-footer');
 const result=el.closest('[data-dex-live-results] [data-starter-select]');
 const id=Number(footer?footer.closest('dialog').dataset.species:result?.dataset.starterSelect),species=index().get(id);
 if(!species||(!result&&(!footer||openSpecies?.owner!==state.current||openSpecies.id!==id))||progressEvidenceFor(id)[field]===true)return;
 const dex=p().dex,old=dex[id]||{};
 dex[id]={...old,[field]:old[field]!==true};save();
 const selector='[data-dex-mark-progress="'+field+'"]',rowSelector='[data-dex-live-results] [data-starter-select="'+id+'"]';
 if(footer)footer.querySelector('[data-dex-progress]').outerHTML=progressMarkup(species);
 if(prefs().completion&&prefs().completion!=='all')refreshResults();
 else {
  const row=document.querySelector(rowSelector)?.querySelector('[data-dex-progress]');
  if(row)row.outerHTML=progressMarkup(species,true);
 }
 (footer?.querySelector(selector)||document.querySelector(rowSelector+' '+selector)||document.querySelector('[data-starter-dex] [name="query"]'))?.focus({preventScroll:true});
});

const completionLookup=D.createCompletionLookup();
function completionIndex(I){
 const rs=typeof V5Routes==='undefined'?empty:V5Routes,F=typeof V5Fossils==='undefined'?null:V5Fossils,E=typeof V5FossilRevivalEvidence==='undefined'?null:V5FossilRevivalEvidence;
 if(!acquisitionCache||acquisitionCache.rs!==rs||acquisitionCache.F!==F||acquisitionCache.E!==E)acquisitionCache={rs,F,E,data:typeof V5RouteTools==='undefined'?new Map():V5RouteTools.npcAcquisitionDirectory(rs,F,E)};
 return completionLookup(I,acquisitionCache.data,p().dex||{});
}
const completionLabels={ot:'OT marked',seen:'Seen; OT not marked',unmarked:'Not marked seen or OT',unresolved:'Tracker identity unresolved'};
const evolutionAcquisitionLookup=D.createEvolutionAcquisitionLookup();
function evolutionContext(x){
 const projects=V().drafts.savedBreedingPlansV5||[],optimizer=typeof V5Optimizer==='undefined'?null:V5Optimizer;
 return evolutionAcquisitionLookup(x.imported,v5Data('species'),v5Data('owned')?.records,p().dex||{},{consumedIds:[...(optimizer?.consumedParents(projects).owned||[])],reservedIds:[...(optimizer?.reservationIndex(projects).owned||[])],protectedIds:V().protectedV5||[]},typeof V5EvolutionGuard==='undefined'?null:V5EvolutionGuard);
}
function acquisitionOverview(x,row,ev){
 const methods=D.acquisitionComparison(row,ev);
 return card('Acquisition comparison · '+esc(x.name),'<p><b>'+esc(completionLabels[row.status])+'</b> · '+esc(row.obtainable===false?'Not marked obtainable in export':row.obtainable===true?'Marked obtainable in export':'Availability unknown')+'</p>'+(methods.length?methods.map(m=>'<div class="vrow"><div><b>'+esc(m.label)+'</b><small>'+esc(m.detail)+'</small></div><small>Review</small></div>').join(''):'<p>No named acquisition evidence in the current local references. Not proof of unavailability.</p>')+'<small>Compare detailed references below. No method is ranked as fastest or cheapest without verified access, costs and conditions. No acquisition method grants OT or challenge credit automatically.</small>');
}
function dexTravelTargets(x,row,ev){
 if(typeof V5FlyTargets==='undefined'||typeof V5PathGraph==='undefined'||typeof V5Routes==='undefined')return [];
 return D.acquisitionTravelTargets(x,row,ev,index(),V5FlyTargets.sharedTargetIndex(V5Routes,V5PathGraph.key));
}
function dexTravelPanel(x,row,ev){
 const rows=dexTravelTargets(x,row,ev),u=prefs(),draft=u.travelReview?.speciesId===x.id?u.travelReview:null,context=globalThis.V5FlyNavigation?.reviewContext?.(),queue=Array.isArray(u.acquisitionRevisit)?u.acquisitionRevisit:[],selected=rows.find(q=>q.key===draft?.target&&q.target),page=V5Catalog.page(rows,draft?.page||0,15);
 let review='';
 if(selected&&draft?.compare===true){
  try{const q=D.acquisitionTravelReview(rows,selected.key,context,id=>globalThis.V5FlyNavigation?.reviewTarget?.(id));review='<p><b>'+esc({available:'At least one route available under recorded access',conditional:'Additional access required',unknown:'No reviewed route confirmed','choose-start':'Choose and save starting area in Walking & Fly',interregional:'Regional travel required',unresolved:'Travel reference unresolved'}[q.status]||q.status)+'</b></p>'+q.options.map(o=>'<p>'+esc((o.method==='fly'?'Fly to ':'Walk from ')+(o.start||'Unknown')+' · '+o.status+(o.walkingTransitions==null?'':' · '+o.walkingTransitions+' area transitions'))+'</p>'+o.reasons.map(r=>'<small>'+esc(r)+'</small>').join('')).join('');}
  catch(err){review='<p>Travel comparison unavailable: '+esc(err.message)+'</p>';}
 }
 const list=page.rows.map(t=>'<div class="vrow"><div><b>'+esc(t.region+' · '+t.area)+'</b>'+t.notes.map(n=>'<small>'+esc(n.method+' · '+n.detail)+'</small>'+(n.source?L(n.source,'Source'):'')).join('')+'</div>'+(t.target?'<button type="button" data-dex-travel-select="'+esc(JSON.stringify([x.id,t.key]))+'">Compare access</button><button type="button" data-fly-route-target="'+esc(t.target.id)+'">Plan walking &amp; Fly</button>':'<small>Exact area/floor unresolved</small>')+'</div>').join('');
 const saved=queue.filter(q=>q.speciesId===x.id);
 return details('Acquisition travel and revisit planning ('+rows.length+')','<p>Saved starting area is a manual reference, not live position. Travel access never confirms encounter timing, NPC availability or exact tiles.</p>'+btn('go','Set starting area and Fly access','Adventure|Walking & Fly')+(context?.from?'<p>Saved origin: '+esc(context.region+' · '+(V5FlyTargets.sharedTargetIndex(V5Routes,V5PathGraph.key).nodes.find(n=>n.id===context.from)?.area||'Unresolved'))+'</p>':'<p>No starting area saved.</p>')+(list||'<p>No exact acquisition areas in local references.</p>')+'<p>Page '+(page.index+1)+' / '+page.pages+'</p><button type="button" data-dex-travel-page="'+(page.index-1)+'" '+(!page.index?'disabled':'')+'>Previous</button> <button type="button" data-dex-travel-page="'+(page.index+1)+'" '+(page.index+1>=page.pages?'disabled':'')+'>Next</button>'+(selected?'<h3>'+esc(selected.region+' · '+selected.area)+'</h3>'+review+'<form data-dex-revisit="1">'+field('reason','Return condition or reason','','text','required maxlength="240"')+'<button type="submit">Save return-later reminder</button></form>':'')+'<h3>Saved return-later reminders</h3>'+saved.map(q=>{const t=rows.find(t=>t.key===q.target&&t.target);return '<div class="vrow"><div><b>'+esc(t?t.region+' · '+t.area:'Reference no longer resolved')+'</b><small>'+esc(q.reason)+'</small></div><button type="button" data-dex-revisit-remove="'+esc(JSON.stringify([x.id,q.target]))+'">Remove</button></div>';}).join('')+'<small>Advisory reminders only; do not change story gates, OT or challenge obligations.</small>','dex-travel-'+x.id);
}
function activeDexTravel(){
 const u=prefs(),x=index().get(u.selected);if(!x)return null;
 const row=completionIndex(index()).rows.get(x.id),ev=evolutionContext(x);return {u,x,rows:dexTravelTargets(x,row,ev)};
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-dex-travel-select],[data-dex-travel-page],[data-dex-revisit-remove]');if(!b||sub!=='Find Pokémon')return;
 const ctx=activeDexTravel();if(!ctx)return;const {u,x,rows}=ctx;
 if(b.dataset.dexTravelPage!==undefined){const page=V5Catalog.page(rows,Number(b.dataset.dexTravelPage)||0,15);u.travelReview={...(u.travelReview?.speciesId===x.id?u.travelReview:{}),speciesId:x.id,page:page.index};}
 else{let v;try{v=JSON.parse(b.dataset.dexTravelSelect??b.dataset.dexRevisitRemove)}catch{return}
  if(!Array.isArray(v)||v.length!==2||v[0]!==x.id||typeof v[1]!=='string')return;
  if(b.dataset.dexTravelSelect!==undefined){if(!rows.some(t=>t.key===v[1]&&t.target))return;u.travelReview={speciesId:x.id,target:v[1],compare:true,page:u.travelReview?.speciesId===x.id?u.travelReview.page||0:0};}
  else u.acquisitionRevisit=D.updateAcquisitionRevisit(u.acquisitionRevisit,{speciesId:x.id,target:v[1]},rows,true);
 }
 save();rerender();
});
document.addEventListener('submit',e=>{
 if(!e.target.dataset.dexRevisit||sub!=='Find Pokémon')return;e.preventDefault();const ctx=activeDexTravel();if(!ctx)return;
 const {u,x,rows}=ctx;if(u.travelReview?.speciesId!==x.id)return;
 u.acquisitionRevisit=D.updateAcquisitionRevisit(u.acquisitionRevisit,{speciesId:x.id,target:u.travelReview.target,reason:formData(e.target).reason},rows);save();rerender();
});
// Exact national-name handoff; clear stale filters without marking any Pokédex entry.
window.v5OpenNationalSpecies=function(id,name){
 if(!Number.isSafeInteger(id)||typeof name!=='string')return false;
 const x=index().get(id);if(!x||x.name!==name)return false;
 const u=prefs();Object.assign(u,{query:x.name,generation:'all',region:'',method:'',evidence:'all',completion:'all',eggGroup:'',typeFirst:'',typeSecond:'',tier:'',page:0,selected:x.id});
 openSpecies={owner:state.current,id:x.id};save();go('Adventure','Find Pokémon');return true;
};
window.v5OpenRequestedSpecies=function(name){
 if(typeof name!=='string'||!name.trim())return false;
 const matches=[...index().values()].filter(x=>D.norm(x.name)===D.norm(name));
 return matches.length===1?window.v5OpenNationalSpecies(matches[0].id,matches[0].name):false;
};
function breedingPanel(x){
 const B=V5BreedingAbilityReference,q=B.reference(x.imported,v5Data('species')||[]);
 const abilities=q.abilities.map(a=>'<div class="vrow"><div><b>'+esc(a.name)+'</b><small>'+esc(a.kind==='hidden'?'Hidden ability listed':a.kind==='ordinary'?'Ordinary ability listed':'Ability slot not established by export')+'</small></div><button type="button" data-starter-breed="'+x.id+'" data-breed-ability="'+esc(a.name)+'">Use as breeding goal</button></div>').join('');
 return '<h3>Breeding &amp; abilities</h3><p>Egg groups: '+esc(q.groups.join(', ')||'Unknown')+' · Possible genders: '+esc(q.genders.join(', ')||'Unknown')+'</p>'+(abilities||'<p>No local ability details. Check species reference above.</p>')+'<p>Hidden ability access differs from the active ability and Alpha status. Community guidance describes inheritance through an eligible parent of the offspring line; unrelated hidden-ability donors and Ditto alone do not unlock the target line. Verify the daycare preview before consuming parents.</p><p>'+L(B.source.guide,'Hidden ability breeding reference')+' · '+L(B.source.official,'Official Alpha / Pearl update')+' · '+L(B.source.patch,'Starter Ability Patch restrictions')+'</p>'+
 (q.status==='special-case'?'<p>Special family or non-breedable stage: review evolution, incense and Ditto rules separately.</p>':'')+
 '<details><summary>Candidate parent species ('+q.candidates.length+')</summary><p>Shared egg group or same-line candidates from local records; actual offspring family, gender, form, IVs, egg moves and hidden ability eligibility are not certified.</p>'+q.candidates.slice(0,30).map(c=>'<p>'+esc(c.name+' · '+c.kind+' · '+c.genders.join(' / '))+'</p>').join('')+(q.candidates.length>30?'<p>First 30 candidates shown; use the existing breeding planner for full pairing search.</p>':'')+'</details>';
}
function abilityItemsPanel(x){
 const A=V5AbilityItems,u=prefs(),f=u.abilityItems?.[x.id]||{},q=A.compare(x.id,f),p=q.patch;
 const opts=(k,label,values)=>select(k,label,values,f[k]||'');
 const number=(k,label,placeholder='')=>field(k,label,f[k]??placeholder,'number','min="0" max="1000000000" step="1"');
 const rows=q.rows.map(r=>'<div class="vrow"><div><b>'+esc(r.name)+'</b><small>'+esc(r.status==='candidate'?'Conditional candidate':r.status==='blocked'?'Source restriction':'Needs review')+'</small><p>'+esc(r.note)+'</p></div><b>'+esc(r.cost===null?'Cost unresolved':money(r.cost))+'</b></div>').join('');
 return details('Ability items & cost comparison','<p>Compare changing an existing Pokémon with a replacement breed. Use manually confirmed ability slot and unlock status; imported flags alone do not confirm active ability.</p><p>Ability Pill: listed daycare price 35,000 Pokéyen in all five regions. '+L(A.sources.pill,'Pill source')+'</p><p>Ability Patch: regional caught-OT Pokédex completion reward tied to the chosen starter type; tradeable. '+L(A.sources.patch,'Patch compatibility / attribution (CC BY 4.0)')+'</p>'+(p?'<p>'+esc(p.type+' starter family · '+p.region+' · '+p.status.replaceAll('-',' '))+'</p>':'<p>No listed starter-patch family for this national identity.</p>')+'<p>Prismatic Pearls: Baron Moray shiny exchange or trade; transferring access removes it from the donor. Confirm the required quantity and current eligibility in game. '+L(A.sources.pearl,'Pearl reference')+' · '+L(A.sources.official,'Official announcement')+' · '+L(A.sources.baron,'Baron locations / exchange guide')+'</p><form data-ability-items="'+x.id+'">'+grid(opts('goal','Desired ability slot',[['','Choose'],['ordinary','Ordinary'],['hidden','Hidden']])+opts('access','Current hidden ability access',[['','Choose'],['unlocked','Unlocked'],['locked','Locked'],['unknown','Unknown']])+opts('active','Current active ability',[['','Unknown'],['matches','Already matches goal'],['different','Different']])+opts('activation','Extra Ability Pill after unlock',[['','Unknown'],['needed','Confirmed needed'],['not-needed','Confirmed not needed']])+number('pillPrice','Pill price (listed estimate)',35000)+number('patchPrice','Patch price / opportunity value')+number('pearlPrice','Price per Pearl')+number('pearlCount','Required Pearl quantity')+number('donorCost','Donor cost / lost HA value')+number('breedCost','All-in replacement breed cost'))+'<label class="check"><input type="checkbox" name="donorConfirmed" '+(f.donorConfirmed?'checked':'')+'>Confirmed donor eligibility and transfer in game preview</label><label class="check"><input type="checkbox" name="breedReviewed" '+(f.breedReviewed?'checked':'')+'>Reviewed equivalent replacement plan and all costs</label><button type="submit">Compare ability options</button></form>'+rows+(q.comparable.length?'<p>Lowest entered conditional cost: '+esc(q.comparable[0].name+' · '+money(q.comparable[0].cost))+'. Unpriced or unreviewed options are not ranked. Review non-price tradeoffs before committing.</p>':'<p>No priced, reviewed candidate yet.</p>')+'<small>Local estimates only. Does not spend items, consume Pokémon, or change progress.</small>','ability-items-'+x.id);
}
document.addEventListener('submit',e=>{const id=Number(e.target.dataset.abilityItems);if(!id||!index().has(id))return;e.preventDefault();const f=formData(e.target),u=prefs();(u.abilityItems??={})[id]={...f,donorConfirmed:f.donorConfirmed===true,breedReviewed:f.breedReviewed===true};save();rerender()});
function tradeAcquisitionPanel(x){
 if(typeof V5RouteTools==='undefined'||typeof V5Routes==='undefined')return '';
 const rows=V5RouteTools.npcTradeAcquisition(V5Routes,x.name);if(!rows.length)return '';
 const state=V5RouteTools.npcTradeDexStatus(x.imported,p().dex||{});
 const labels={'ot-recorded':'OT marked in your tracker','seen-recorded':'Seen marked; OT not marked','not-marked':'Neither seen nor OT marked','unresolved':'Tracker identity unresolved; import unique species details'};
 const targets=typeof V5FlyTargets!=='undefined'&&typeof V5PathGraph!=='undefined'?V5FlyTargets.sharedTargetIndex(V5Routes,V5PathGraph.key):null;
 return details('NPC trade acquisition references ('+rows.length+')','<p>'+esc(labels[state])+'</p><p>Separate from wild encounters. Receiving a Pokémon in an NPC trade does not establish OT credit or checklist completion; verify the actual Pokédex result in game.</p>'+rows.map(q=>{
  const target=targets?.resolve(q.region,q.area);
  return '<div class="vrow"><div><b>'+esc(q.region+' · '+q.area)+'</b><p>'+esc(q.input?'Offer '+q.input+(q.gender?' ('+q.gender+')':'')+' → receive '+q.output:'Reported reward: '+q.output+'; required offer unresolved')+'</p><small>'+esc(q.status==='source-listed'?'Source-listed; current terms not verified':'Incomplete terms — review in game')+'</small><p>'+esc(q.location)+'</p>'+L(q.source,'Source')+'</div><button type="button" data-starter-npc-trade="'+esc(JSON.stringify([x.id,q.areaId,q.id]))+'">Open area</button>'+(target?'<button type="button" data-fly-route-target="'+esc(target.id)+'">Plan walking &amp; Fly</button>':'<small>Navigation target unresolved.</small>')+'</div>';
 }).join(''),'starter-npc-trades-'+x.id);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-starter-npc-trade]');if(!b||sub!=='Find Pokémon')return;
 let v;try{v=JSON.parse(b.dataset.starterNpcTrade)}catch{return}
 if(!Array.isArray(v)||v.length!==3||v[0]!==prefs().selected||typeof v[1]!=='string'||typeof v[2]!=='string')return;
 const x=index().get(v[0]);if(!x)return;
 if(V5RouteTools.npcTradeAcquisition(V5Routes,x.name).some(q=>q.areaId===v[1]&&q.id===v[2]))window.v5OpenAreaReference?.(v[1]);
});
function otherAcquisitionPanel(x){
 if(typeof V5RouteTools==='undefined'||typeof V5Routes==='undefined')return '';
 const gifts=V5RouteTools.npcGiftAcquisition(V5Routes,x.name),fossil=typeof V5Fossils!=='undefined'&&typeof V5FossilRevivalEvidence!=='undefined'?V5RouteTools.fossilDexAcquisition(V5Routes,x.name,V5Fossils,V5FossilRevivalEvidence):null;
 if(!gifts.length&&!fossil)return '';
 const targets=typeof V5FlyTargets!=='undefined'&&typeof V5PathGraph!=='undefined'?V5FlyTargets.sharedTargetIndex(V5Routes,V5PathGraph.key):null;
 const buttons=(q,kind,id)=>{const n=targets?.resolve(q.region,q.area);return '<button type="button" data-starter-other-acquisition="'+esc(JSON.stringify([x.id,kind,id,q.areaId]))+'">'+(q.itemKey?'Open collectible reference':'Open area')+'</button>'+(n?'<button type="button" data-fly-route-target="'+esc(n.id)+'">Plan walking &amp; Fly</button>':'');};
 const method={gift:'Gift Pokémon',egg:'Gift egg',starter:'Starter choice',purchase:'NPC purchase'};
 const giftRows=gifts.map(q=>'<div class="vrow"><div><b>'+esc(method[q.method]+' · '+q.region+' · '+q.area)+'</b><p>'+esc(q.location)+'</p><small>'+esc(q.status==='prose-lead'?'Prose reference; conditions unverified':'Source-listed; confirm current availability')+'</small>'+L(q.source,'Source')+'</div>'+buttons(q,'gift',q.id)+'</div>').join('');
 const fossilRows=fossil?'<h3>Fossil revival</h3><p>'+esc(fossil.item)+' '+L(fossil.source,'Species reference')+'</p><p>Cross-region revival is documented; fees, resulting level, wait time and access require in-game confirmation. '+L(fossil.rule.source,'Official update')+'</p>'+fossil.stations.map(q=>'<div class="vrow"><div><b>'+esc(q.region+' · '+q.area)+'</b><p>'+esc(q.location)+'</p>'+L(q.source,'Station reference')+'</div>'+buttons(q,'station',q.areaId)+'</div>').join('')+(fossil.unresolved?'<p>Johto revival station remains unconfirmed.</p>':'')+(fossil.pickups.length?'<h3>Listed fossil pickups</h3>'+fossil.pickups.map(q=>'<div class="vrow"><div><b>'+esc(q.region+' · '+q.area)+'</b><p>'+esc([q.floor,q.location,q.choiceGroup?'Alternative choice — not both guaranteed':''].filter(Boolean).join(' · '))+'</p>'+L(q.source,'Source')+'</div>'+buttons(q,'pickup',q.itemKey)+'</div>').join(''):'<p>No exact fixed pickup recorded here; other farming or market methods may exist.</p>'):'';
 return details('Other acquisition methods','<p>Source references, not confirmed availability or OT credit. Opening a reference does not claim a gift, hatch an egg, revive a fossil, or change your tracker.</p>'+giftRows+fossilRows,'starter-other-acquisition-'+x.id);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-starter-other-acquisition]');if(!b||sub!=='Find Pokémon')return;
 let v;try{v=JSON.parse(b.dataset.starterOtherAcquisition)}catch{return}
 if(!Array.isArray(v)||v.length!==4||v[0]!==prefs().selected||!v.slice(1).every(y=>typeof y==='string'))return;
 const x=index().get(v[0]);if(!x)return;
 let q;if(v[1]==='gift')q=V5RouteTools.npcGiftAcquisition(V5Routes,x.name).find(y=>y.id===v[2]&&y.areaId===v[3]);
 else if(['station','pickup'].includes(v[1])&&typeof V5Fossils!=='undefined'&&typeof V5FossilRevivalEvidence!=='undefined'){
  const f=V5RouteTools.fossilDexAcquisition(V5Routes,x.name,V5Fossils,V5FossilRevivalEvidence);
  q=v[1]==='station'?f?.stations.find(y=>y.areaId===v[2]&&y.areaId===v[3]):f?.pickups.find(y=>y.itemKey===v[2]&&y.areaId===v[3]);
 }
 if(q){if(q.itemKey)window.v5OpenAreaCheckpoint?.(q.itemKey);else window.v5OpenAreaReference?.(q.areaId);}
});
function evolutionPlanningPanel(x,q=evolutionContext(x)){
 if(!x.imported)return '<p>Import unique species details to compare evolution and breeding acquisition paths.</p>';
 if(q.status!=='reference-only')return '<p>Evolution identity needs review; no path guessed.</p>';
 const I=detailReference();
 const link=(id,name)=>'<button type="button" data-starter-evolution-source="'+esc(JSON.stringify([x.id,id,name]))+'">Find '+esc(name)+'</button>';
 const rows=q.paths.map(y=>'<div class="vrow"><div><b>'+esc(y.name+' · '+y.steps.length+' evolution step(s)')+'</b><small>'+esc(y.ownedCount+' matching imported individuals · '+y.protectedCount+' protected or reserved · '+y.locations+' listed encounter records'+(y.ot?' · Earlier species OT marked':''))+'</small>'+y.steps.map(s=>'<p>'+esc(s.fromName+' → '+s.toName+' · '+s.methods.map(m=>V5Reference.evolutionText(m,I)).join(' OR '))+'</p>').join('')+y.warnings.map(w=>'<p><b>'+esc(w.kind==='retain-ability'?'MUST cancel evolution for this build':'MUST cancel until required move is learned for this build')+'</b> '+esc(w.note)+' '+L(w.source,'Source')+'</p>').join('')+y.owned.map(o=>'<small>'+esc('Lv '+(o.level??'?')+' · '+o.location+(o.protected?' · Protected/reserved — review first':''))+'</small>').join('')+(y.ownedCount>20?'<small>First 20 matching individuals displayed.</small>':'')+'</div>'+link(y.id,y.name)+'</div>').join('');
 return details('Evolution and breeding acquisition planning','<p>Imported evolution relationships; confirm actual requirements, moves, abilities, form and eligibility in game. Earlier species OT does not establish evolved species OT.</p>'+(!q.ownedSnapshot?'<p>No character-owned snapshot imported.</p>':'<p>Owned comparison is from your current character snapshot only; no automatic evolution.</p>')+(rows||'<p>No earlier forms resolved in this import.</p>')+'<h3>Earliest known family species</h3>'+q.roots.map(y=>'<p>'+esc(y.name+' · '+(y.groups.join(' / ')||'Egg groups unknown'))+' '+link(y.id,y.name)+'</p>').join('')+'<p>Breeding is a separate conditional route: earliest known species is not a guaranteed egg result. Verify compatible parents, gender, incense, special cases, OT and offspring preview before consuming parents.</p>'+(q.truncated?'<p>Evolution graph contains a cycle or exceeds the review bounds; paths may be incomplete.</p>':''),'starter-evolution-planning-'+x.id);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-starter-evolution-source]');if(!b||sub!=='Find Pokémon')return;
 let v;try{v=JSON.parse(b.dataset.starterEvolutionSource)}catch{return}
 if(!Array.isArray(v)||v.length!==3||v[0]!==prefs().selected||!Number.isInteger(v[1])||typeof v[2]!=='string')return;
 const x=index().get(v[0]);if(!x?.imported)return;
 const q=D.evolutionAcquisition(x.imported,v5Data('species'),null);
 if([...q.paths,...q.roots].some(y=>y.id===v[1]&&y.name===v[2]))window.v5OpenRequestedSpecies?.(v[2]);
});
const speciesTypeColors={normal:'#d4dbe2',fire:'#ffad84',water:'#97c5ff',electric:'#f8db70',grass:'#a8e294',ice:'#acf0f4',fighting:'#ffa2a2',poison:'#e1b5f0',ground:'#e5bc87',flying:'#c1c8ff',psychic:'#ffafd5',bug:'#cbe182',rock:'#dfce91',ghost:'#c9b8ef',dragon:'#c1b2ff',dark:'#d6c4b6',steel:'#c2d6e1',fairy:'#ffbce8'};
function speciesTypeChips(types){
 return types.map(value=>String(value).trim().toLowerCase()).filter(Boolean).map(type=>{
  const color=Object.hasOwn(speciesTypeColors,type)?speciesTypeColors[type]:null;
  const name=type[0].toUpperCase()+type.slice(1);
  return '<span class="tag dex-type-chip" data-dex-type="'+esc(type)+'"'+(color?' style="--dex-type-color:'+color+'"':'')+'>'+esc(name)+'</span>';
 }).join('');
}
const dexBaseStats=[['HP','hp'],['Attack','attack'],['Defense','defense'],['Sp. Atk','sp_attack'],['Sp. Def','sp_defense'],['Speed','speed']];
const dexCompactStats=['HP','Atk','Def','SpA','SpD','Spe'];
function statData(p,ref){
 const local=dexBaseStats.map(([,k])=>{const n=p?.stats?.[k];return Number.isInteger(n)&&n>0?n:null});
 const imported=local.some(n=>n!==null),values=imported?local:ref?.stats;
 return {imported,values,total:values?.every(n=>Number.isInteger(n))?values.reduce((a,b)=>a+b,0):null};
}
function speciesStatSummary(p,ref){
 const {imported,values,total}=statData(p,ref);
 const source=imported?'PokeMMO base stats (imported)':'National reference base stats';
 return '<section data-dex-base-stats aria-label="'+source+'"><div class="dex-stats-heading"><strong>Base stats</strong>'+(total!==null?'<small>BST '+total+'</small>':'')+'</div>'+
 (values?'<dl class="dex-stat-grid">'+dexBaseStats.map(([label,k],i)=>{
  const n=values[i],known=Number.isInteger(n)&&n>0;
  const meter=known?' data-dex-stat-meter="'+n+'" style="--dex-stat-fill:'+Math.min(100,n/255*100).toFixed(2)+'%"':'';
  return '<div data-dex-stat="'+k+'"'+meter+'><dt>'+label+'</dt><dd>'+(n??'—')+'</dd></div>';
 }).join('')+'</dl>':'<small>Not loaded</small>')+'</section>';
}
function speciesMatchups(types,source,compact=false){
 const normalized=Array.isArray(types)?types.map(t=>String(t).trim().toUpperCase()):[];
 let groups;try{groups=V5DexDetail.defense(normalized)}catch{groups=[]}
 const output=groups.length?[
  ['Weak','Weaknesses',[4,2]],['Resist','Resistances',[.5,.25]],['Immune','Immunities',[0]]
 ].map(([short,label,mults])=>{
  const heading='<b aria-label="'+label+'">'+short+'</b>',fallback='<span class="dex-match-none">—</span>';
  const present=mults.map(mult=>groups.find(g=>g.mult===mult)).filter(row=>row?.types.length);
  const content=present.map(({mult,types},index)=>{
   const unit=({4:'4×',2:'2×',.5:'½×',.25:'¼×',0:'0×'})[mult],lead='<strong>'+unit+'</strong>';
   const chips=compact?'<span class="dex-match-lead">'+(index===0?heading:'')+lead+speciesTypeChips(types.slice(0,1))+'</span>'+speciesTypeChips(types.slice(1)):lead+speciesTypeChips(types);
   return '<span class="dex-match-unit" data-dex-damage-multiplier="'+mult+'">'+chips+'</span>';
  }).join('');
  return '<span class="dex-match-line">'+(compact&&content?'':heading)+'<span class="dex-match-units">'+(content||fallback)+'</span></span>';
 }).join(''):'<span class="dex-match-none">Not available for listed types</span>';
 const title=source;
 return '<span class="dex-matchups'+(compact?' dex-matchups-mini':'')+'" data-dex-type-matchups aria-label="Weaknesses, resistances and immunities" title="'+title+' · Type chart only">'+(!compact?'<strong>Type matchups</strong>':'')+output+'</span>';
}
function dexPublicEntry(x){
 return V5DexPublicAbilities.get(x.id)?.speciesURL||x.sourceURL;
}
function speciesAbilities(p,x){
 const imported=Array.isArray(p?.abilities),ref=imported?null:V5DexPublicAbilities.get(x.id);
 const rows=imported?V5DexDetail.abilityRows(p):ref?.rows||[];
 const label=a=>a.slot==='unknown'?'Slot not verified':(a.slot==='hidden'?'Hidden':'Ordinary')+(a.slotSource==='national'?' · National reference':'');
 const item=a=>{
  const name=esc(a.name),link=imported&&!a.identityConflict?'<button type="button" data-dex-ability-guide="'+esc(a.key)+'">'+name+'</button>':a.url?L(a.url,a.name):'<b>'+name+'</b>';
  return '<li>'+link+' <small>('+esc(label(a))+')</small></li>';
 };
 return '<section data-dex-combat-summary aria-label="Abilities"><h3 tabindex="-1">Abilities</h3>'+
  (rows.length?'<ul class="dex-ability-list">'+rows.map(item).join('')+'</ul>':'<p>'+(imported?'No abilities listed in your export.':'No abilities loaded.')+'</p>')+
  (ref?'<small>'+(ref.speciesURL?L(ref.speciesURL,'Community reference'):'Names from '+L(V5DexPublicAbilities.wiki,'PokeMMO Wiki')+'; slot hints use '+L(V5DexPublicAbilities.national,'National data'))+'. A listed ability does not prove it can be unlocked in PokeMMO.</small>':'')+'</section>';
}
const profileTargets=D.createReferenceMapLookup(I=>new Map([...I.values()].filter(x=>x.imported).map(x=>[x.imported.id,x])));
const learnsetCatalog=D.createReferenceMapLookup(moves=>new Map(moves.map(m=>[m.id,m])));
function importedSpeciesProfile(p){
 if(!p||typeof V5DexDetail==='undefined'||typeof V5Reference==='undefined')return '';
 const tiers=Array.isArray(p.tiers)?p.tiers:[];
 const I=detailReference();
 const targets=profileTargets(index());
 const evolutions=Array.isArray(p.evolutions)?p.evolutions:[],rows=evolutions.map(e=>{
  const target=targets.get(e.id),name=target?.name||I.sp.get(e.id)?.name||e.name||'#'+e.id;
  return '<div class="vrow"><div><b>'+esc(name)+'</b><small>'+esc(V5Reference.evolutionText(e,I))+'</small></div>'+(target?'<button type="button" data-dex-result-evolution-target="'+esc(target.id)+'">View Pokémon</button>':'')+'</div>';
 }).join('');
 const held=Array.isArray(p.held_items)?p.held_items:[];
 return '<details data-dex-species-profile><summary>Species profile &amp; next evolutions</summary><p><b>Experience group:</b> '+esc(p.exp_type_name??'Unknown')+' · <b>PvP tier:</b> '+esc(tiers.join(' / ')||'Not listed')+'</p><p><b>Height / weight (export units):</b> '+esc(p.height??'Unknown')+' / '+esc(p.weight??'Unknown')+'</p><p><b>Possible wild held items:</b> '+esc(held.map(y=>y.name||I.it.get(y.id)?.name||'#'+y.id).join(' / ')||'Not listed')+'<br><small>Possible holders, not confirmed drop rates.</small></p><h4>Next evolutions</h4>'+(rows||'<p>No outgoing evolution listed in this export.</p>')+'<small>Imported relationships only. Check actual evolution requirements, move or ability retention and eligibility before evolving.</small></details>';
}
function importedLearnset(p,x){
 const id=x.id;
 const key='dex-learnset-'+id,open=V().ui['detail:'+key]?'open':'';
 const start='<details data-dex-learnset data-vdetails="'+key+'" '+open+'><summary>Learnable moves';
 if(typeof V5DexDetail==='undefined')return start+'</summary><p>No learnset loaded for this Pokémon.</p></details>';
 const catalog=learnsetCatalog(v5Data('moves')||empty),selected=V5DexDetail.currentLearnset(V5DexDetail.selectLearnset(id,p?.moves,catalog,{includeSelectedMethods:true,includeReviewedAdditions:true}));
 const publicRef=selected.kind==='public'?selected:null,entries=selected.rows;
 if(selected.kind==='unavailable')return start+'</summary><p>No learnset loaded for this Pokémon. '+L(dexPublicEntry(x),'Check the species reference')+'</p></details>';
 const labels={level:'Level-up',MACHINE:'TM / HM',TUTOR:'Tutor','TM??':'Machine (export reference)',EGG:'Egg',PREVO:'Previous evolution',SPECIAL:'Special',EVOLVE:'Evolution','EGG & ITEM':'Egg / item'};
 const groups=new Map();
 for(const m of entries){const k=Object.hasOwn(labels,m.method)?m.method:'Other';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(m);}
 const methods=[...groups].sort(([a],[b])=>Number(b==='level')-Number(a==='level'));
 const controls=methods.length>1?'<div class="dex-move-methods" role="group" aria-label="How to learn moves">'+methods.map(([k,ms],i)=>'<button type="button" data-dex-move-method="'+esc(k)+'" aria-pressed="'+(i===0)+'">'+esc(labels[k]||'Other')+' <span>'+ms.length+'</span></button>').join('')+'</div>':'';
 const sections=methods.map(([k,ms],i)=>{
  const list=k==='level'?[...ms].sort((a,b)=>(a.level??Infinity)-(b.level??Infinity)||a.name.localeCompare(b.name)):ms;
  return '<details data-dex-move-group="'+esc(k)+'"'+(methods.length>1&&i!==0?' hidden':'')+'><summary>'+esc(labels[k]||'Other')+' ('+list.length+')</summary><div class="dex-move-grid">'+list.map(m=>{
   const type=String(m.type??'').trim().toLowerCase(),color=Object.hasOwn(speciesTypeColors,type)?speciesTypeColors[type]:null;
   const stat=(label,value)=>'<span><small>'+label+'</small><b>'+esc(value??'—')+'</b></span>';
   return '<article class="dex-move-card" data-dex-move-card'+(color?' style="--dex-move-color:'+color+'"':'')+'><div class="dex-move-heading"><b>'+esc(m.name)+'</b>'+(m.level===null?'':'<span data-dex-move-level>Lv '+esc(m.level)+'</span>')+'</div><div class="dex-move-type">'+(type?speciesTypeChips([type]):'<small>Type unknown</small>')+'<small class="dex-move-category">'+esc(m.category||'Category unknown')+'</small></div><div class="dex-move-stats">'+stat('Power',m.power)+stat('Accuracy',m.accuracy)+stat('PP',m.pp)+'</div>'+(m.balancePatch?'<small data-dex-balance-patch>'+esc((publicRef?'Dec 31: ':'Current Dec 31 patch: ')+m.balancePatch)+'</small>':'')+(!m.known?'<small class="dex-move-missing">Move metadata not imported</small>':'')+'</article>';
  }).join('')+'</div></details>';
 }).join('');
 const documented=publicRef?.nonLevelReview?.documentedTMs;
 const patchNote=documented?.length?'<p><small><b>Documented TM changes:</b> '+esc(documented.join(', '))+'</small></p>':'';
 return start+' ('+entries.length+')</summary>'+(publicRef?'<p><small>'+(publicRef.selectedMethods?'Public PokeMMO reference. Additional methods shown are selected, not a complete compatibility list. ':publicRef.nonLevelReview?esc(publicRef.nonLevelReview.note)+' ':'Public level-up reference only; other methods not loaded. ')+publicRef.sourceURLs.map((url,i)=>L(url,'Source '+(i+1))).join(' · ')+'</small></p>':'<p><small>Imported species learnset. Machine entries are references, not confirmed current compatibility; missing move metadata is not inferred.</small></p>')+(selected.balanceSource?'<p><small>'+L(selected.balanceSource,'Dec 31 balance update')+(publicRef?' · Current values shown for changed moves.':' · Imported stats retained; current changed values shown alongside.')+'</small></p>':'')+patchNote+controls+(sections||'<p>No move entries listed in this export.</p>')+'</details>';
}
function encounterRequirements(l,record,setup,safari){
 const value=v=>Array.isArray(v)?v.join(', '):typeof v==='object'?JSON.stringify(v):String(v);
 const fields=record.conditions.map(({key,value:v})=>[key.replace(/^is_/,'').replaceAll('_',' ').replace(/^./,c=>c.toUpperCase()),v===true?'Yes':value(v)]);
 const rarity=Object.entries(record.rarity).filter(([,v])=>v!==null).map(([k,v])=>k+': '+value(v));
 const words=[['Method',record.method],['Floor',l.floor_name??l.floor],['Season',record.season],['Level',l.min_level!=null?l.min_level+(l.max_level!=null&&l.min_level!==l.max_level?'–'+l.max_level:''):null],['Horde',record.hordes.length?record.hordes.join('× / ')+'×':null],...fields,[safari?'Listed spawn rarity (not capture probability)':'Listed rarity',rarity.length?rarity.join(' · '):null]].filter(([,v])=>v!==null&&v!==undefined&&v!=='');
 const review=setup.review.filter(v=>!v.startsWith('Verify ')||v.startsWith('Verify temporary'));
 return (words.length?'<small>'+esc(words.map(([k,v])=>k+': '+v).join(' · '))+'</small>':'')+
  (setup.requirements.length?'<small><b>Requires:</b> '+esc(setup.requirements.join(', '))+'</small>':'')+
  (review.length?'<small>'+esc(review.join(' · '))+'</small>':'');
}
const encounterSeasons=['Spring','Summer','Autumn','Winter'];
function visibleInEncounterSeason(value,season){
 if(!season||!value)return true;
 const listed=encounterSeasons.filter(n=>new RegExp('\\b'+(n==='Autumn'?'(?:Autumn|Fall)':n)+'\\b','i').test(String(value)));
 return !listed.length||listed.includes(season);
}
const encounterColumns=[['region','Region'],['area','Area'],['method','Method'],['level','Levels'],['morning','Morning'],['day','Day'],['night','Night']];
const encounterKinds=[['','Any group'],['single','Singles'],['horde','Any horde'],['3','3× hordes'],['5','5× hordes'],['lure','Lure references'],['special','Special references']];
function encounterFilterValues(methods){
 const u=prefs();
 return {region:regions.includes(u.cardEncounterRegion)?u.cardEncounterRegion:'',season:encounterSeasons.includes(u.cardEncounterSeason)?u.cardEncounterSeason:'',
  group:encounterKinds.some(([id])=>id===u.cardEncounterGroup)?u.cardEncounterGroup:'',method:methods.includes(u.cardEncounterMethod)?u.cardEncounterMethod:'',methods,
  sort:encounterColumns.some(([id])=>id===u.cardEncounterSort)?u.cardEncounterSort:'',descending:u.cardEncounterDescending===true};
}
// Only values explicitly expressed as percentages are displayed as rates; keep the original range.
function encounterPercentText(value){
 const part='(?:[0-9]+(?:[.][0-9]+)?|[.][0-9]+)';
 const m=typeof value==='string'&&value.trim().match(new RegExp('^('+part+')(?: *%? *[-–] *('+part+'))? *%$'));
 return m&&Number(m[1])<=100&&(m[2]===undefined||Number(m[2])<=100&&Number(m[1])<=Number(m[2]))?{text:value.trim(),upper:Number(m[2]??m[1])}:null;
}
let encounterDestination;
function encounterMapLink(region,name,floor,species=null){
 encounterDestination??=D.createEncounterDestinationLookup(V5Routes,()=>window.v5CompactAreaDirectory?.(),(region,area)=>V5Locations.publicEncounterAreaAlias(region,area));
 const destination=encounterDestination(region,name);
 if(destination?.kind==='reference'||V5Locations.isPromotedEncounterArea(destination?.area?.id)){
  const r=destination.area,sourceURL=r.sourceURL||r.source?.url;
  if(!/^https:\/\//i.test(sourceURL||''))return esc(name);
  const key=species?V5Locations.dexEncounterReferenceKey(species):null;
  const internal=(!species||key)?' data-dex-area-reference="'+esc(r.id)+'"':'';
  return '<a href="'+esc(sourceURL)+'"'+internal+(key?' data-dex-encounter-key="'+esc(key)+'"':'')+' aria-label="'+esc(name+' encounter reference, '+region)+'">'+esc(name)+' <small>Encounter reference</small></a>';
 }
 const r=destination?.area;
 floor=floor||destination?.overview;
 return r?'<a href="'+esc(r.source.url)+'" data-dex-area-map="'+esc(r.id)+'" aria-label="'+esc(name+(floor?' area map overview, ':' area map, ')+region)+(floor?'" title="Area overview; floor-specific map not selected':'')+'">'+esc(name)+(floor?' <small>Map overview</small>':'')+'</a>':esc(name);
}
document.addEventListener('click',e=>{
 const link=e.target.closest('[data-dex-area-reference]');
 if(!link||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||typeof window.v5OpenCompactArea!=='function')return;
 const key=link.dataset.dexEncounterKey;
 if(key){
  // A stale dialog or changed import must not activate another species.
  if(!openSpecies||openSpecies.owner!==state.current||V5Locations.dexEncounterReferenceKey(index().get(openSpecies.id))!==key){e.preventDefault();return;}
  if(window.v5OpenCompactAreaEncounter?.(link.dataset.dexAreaReference,key)===true){e.preventDefault();dismissSpecies();}
  return; // no exact row: preserve the original source hyperlink
 }
 if(window.v5OpenCompactArea(link.dataset.dexAreaReference)===true){e.preventDefault();dismissSpecies();}
});
function rankedEncounterRows(x,f,snapshot){
 const ranked=snapshot.rank(l=>{
  const r=snapshot.condition(l);
  return visibleInEncounterSeason(l.season,f.season)&&(!f.method||r.method===f.method)&&
   D.encounterCardGroupMatches(f.group,r,l);
 },f.region);
 const hints=x.hints.filter(l=>(!f.region||l.region===f.region)&&(!f.method||l.method===f.method)&&(!f.group||f.group==='lure'));
 const floorLabel=(g,l)=>l.floor_name??l.floor??(l.location_name_full&&l.location_name_full!==g.area?l.location_name_full:null);
 const lead=(g,l,record,requirements)=>[
  floorLabel(g,l),
  record.season,D.encounterFormLabel(record),
  record.conditions.some(({key})=>key==='condition_special')?'Special reference':null,
  D.isLureEncounter(record)?'Lure reference':null,
  ...record.conditions.flatMap(({key,value})=>!(value===true&&/^(?:condition_|is_)?lure$/i.test(key))&&/weather|lure|swarm|phenomen|time|alpha|event/i.test(key)&&(value===true||typeof value==='string'&&value.length<=42)?[value===true?key.replace(/^(is_|condition_)/,'').replaceAll('_',' '):value]:[]),
  ...requirements
 ].filter(v=>v!==null&&v!==undefined&&v!=='');
 const rows=ranked.flatMap(g=>g.rows.map(({row:l})=>{
  const record=snapshot.condition(l),safari=D.isSafariEncounter(l);
  const time=Object.fromEntries(Object.entries(record.rarity).map(([k,v])=>[k,encounterPercentText(v)]));
  const region=regions.find(r=>r.toLowerCase()===String(g.region).toLowerCase())||g.region;
  const level=l.min_level==null?null:Number(l.min_level),method=record.method;
  const order={region,area:g.area,method,level:Number.isFinite(level)?level:null,...Object.fromEntries(Object.entries(time).map(([k,v])=>[k,v?.upper??null]))};
  return {g,l,record,safari,time,region,level,method,order};
 }));
 if(f.sort){
  const cmp=(a,b)=>a==null||a===''?(b==null||b===''?0:1):b==null||b===''?-1:(typeof a==='number'?a-b:a.localeCompare(b,undefined,{numeric:true}))*(f.descending?-1:1);
  rows.sort((a,b)=>cmp(a.order[f.sort],b.order[f.sort]));
 }
 const body=rows.map(({g,l,record,safari,time,region,level,method})=>{
  const setup=D.huntSetup(record),notes=[...new Set(lead(g,l,record,setup.requirements))],sources=D.publicEncounterSources(l);
  const size=record.hordes.length?record.hordes.map(n=>n+'×').join(' / ')+' horde':l.is_horde===true&&!/horde/i.test(method||'')?'Horde':null;
  const levels=Number.isFinite(level)?String(level)+(l.max_level!=null&&Number(l.max_level)!==level?'–'+l.max_level:''):'—';
  return '<div class="dex-encounter-line" role="row" data-dex-encounter-row>'+
   '<span role="cell">'+esc(region||'—')+'</span><strong role="cell" data-dex-map-place>'+encounterMapLink(region,g.area,l.floor_name??l.floor??/\b(?:B?\d+F|Floor \d+)\b/i.test(l.location_name_full??''),x)+'</strong>'+
   '<span role="cell">'+esc(method||'—')+(size?'<small>'+esc(size)+'</small>':'')+'</span><span role="cell">'+esc(levels)+'</span>'+
   ['morning','day','night'].map(k=>'<span role="cell" data-dex-time="'+k+'" title="'+(time[k]?(safari?'Safari spawn rate, not catch rate':'Listed encounter rate'):'Rate not listed')+'">'+esc(time[k]?.text||'—')+'</span>').join('')+
   '<details class="dex-encounter-more" role="cell"><summary aria-label="Encounter conditions for '+esc(g.area)+'">Info</summary>'+encounterRequirements(l,record,setup,safari)+
   (l.reference_snapshot_date?'<small>'+esc('Reference date: '+l.reference_snapshot_date)+'</small>':'')+
   (sources.length?'<small>'+sources.map((u,i)=>L(u,'Source '+(i+1))).join(' · ')+'</small>':'')+'</details>'+
   (notes.length?'<span class="dex-encounter-notes" role="cell">'+notes.map(v=>'<span class="dex-encounter-chip">'+esc(v)+'</span>').join('')+'</span>':'')+'</div>';
 }).join('');
 const header='<div class="dex-encounter-head dex-encounter-line" role="row">'+encounterColumns.map(([id,label])=>
  '<span role="columnheader"'+(f.sort===id?' aria-sort="'+(f.descending?'descending':'ascending')+'"':'')+'><button type="button" data-dex-encounter-sort="'+id+'">'+label+(f.sort===id?(f.descending?' ↓':' ↑'):'')+'</button></span>').join('')+'<span role="columnheader">Info</span></div>';
 const leads=hints.length?'<h4>Additional lure references · rate not listed</h4>'+hints.map(l=>'<p>'+esc([l.region,l.area,l.sector,l.method,l.level!=null?'Lv '+l.level:'',l.condition].filter(Boolean).join(' · '))+'</p>').join(''):'';
 return (body?'<div class="dex-encounter-table" role="table" aria-label="Wild encounters">'+header+body+'</div>':'')+leads||
  (activeEncounterFilterCount(f)&&(x.hints.length||snapshot.rows.some(l=>[l?.location_name,l?.location_name_full].some(name=>typeof name==='string'&&name.trim())))
   ?'<p role="status">No encounters match these filters.</p><button type="button" data-dex-encounter-clear>Clear filters</button>'
   :'<p role="status">No encounter locations loaded. That doesn’t mean the Pokémon is unobtainable.</p>');
}
const encounterFilterFields=['Region','Season','Method','Group'];
function activeEncounterFilterCount(f){return encounterFilterFields.filter(key=>f[key.toLowerCase()]).length}
function encounterFilterSummary(f){const n=activeEncounterFilterCount(f);return 'Advanced filters'+(n?' ('+n+' active)':'')}
function permanentRaidEncounterPanel(x){
 const rows=typeof V5RaidReference==='undefined'?[]:(V5RaidReference.rows||[]).filter(q=>q.boss===x.name);
 if(!rows.length)return '';
 return '<section aria-label="Permanent raid" data-dex-permanent-raid><h4>Permanent raid</h4>'+rows.map(q=>
  '<p><strong>'+esc(q.region)+' · '+encounterMapLink(q.region,q.area)+'</strong></p><p>'+esc(q.notes)+'</p>'+
  '<small>Raid location reference, not a wild encounter. '+L(q.source,'Location guide')+
  (q.extra?' · '+L(q.extra,'Official update'):'')+'</small>').join('')+'</section>';
}
function roamingLegendaryEncounterPanel(x){
 const entry=typeof V5RoamingCalendar==='undefined'?null:V5RoamingCalendar.speciesReference(x.name);
 if(!entry)return '';
 return '<section aria-label="Rotating legendary" data-dex-rotating-legendary><h4>Rotating legendary</h4>'+
  '<p><strong>'+esc(entry.region)+' · Outdoor roaming</strong></p><p>'+esc(entry.unlock)+
  '. Look for this Pokémon only when it is in the monthly rotation. This is regional guidance, not a fixed route or a live sighting.</p>'+
  '<small>'+L(entry.faq,'Roaming FAQ')+' · '+L(entry.source,'Official update')+'</small></section>';
}
function specialLegendaryEncounterPanel(x){
 const q=typeof V5RaidReference==='undefined'?null:V5RaidReference.specialAcquisition?.(x.name);
 if(!q)return '';
 const place=q.region?esc(q.region)+' · '+encounterMapLink(q.region,q.area,q.overview):q.where?esc(q.where):'';
 return '<section aria-label="'+esc(q.label)+'" data-dex-special-legendary><h4>'+esc(q.label)+'</h4>'+
  (place?'<p><strong>'+place+'</strong></p>':'')+'<p>'+esc(q.detail)+'</p><small>'+L(q.source,'Source')+
  (q.extra?' · '+L(q.extra,'Additional reference'):'')+'</small></section>';
}
function encounterAreaPanel(x,hunt,other,snapshot){
 const f=encounterFilterValues(snapshot.methods),key='dex-encounters-'+x.id,raid=permanentRaidEncounterPanel(x);
 const source=x.locations.length?'Imported encounter rows':snapshot.rows.length?'Bundled encounter references':'No encounter rows loaded';
 const control=(field,label,options,value)=>'<label class="vfield">'+label+'<select data-dex-encounter-'+field+' aria-label="'+label+'">'+options.map(([id,name])=>'<option value="'+esc(id)+'"'+(id===value?' selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label>';
 return '<details data-dex-encounter-locations data-vdetails="'+key+'" '+(V().ui['detail:'+key]?'open':'')+'><summary>Where to find it</summary>'+raid+roamingLegendaryEncounterPanel(x)+specialLegendaryEncounterPanel(x)+
  '<details class="dex-encounter-filter-menu" data-vdetails="dex-encounter-filters"><summary data-dex-encounter-filter-summary>'+encounterFilterSummary(f)+'</summary><div class="dex-encounter-filters">'+
  control('region','Encounter region',[['','All regions'],...regions.map(n=>[n,n])],f.region)+
  control('season','Encounter season',[['','All seasons'],...encounterSeasons.map(n=>[n,n])],f.season)+control('group','Encounter group',encounterKinds,f.group)+
  control('method','Encounter method',[['','All methods'],...f.methods.map(n=>[n,n])],f.method)+'</div></details>'+
  '<p class="dex-reference-count" data-dex-encounter-coverage>'+esc(source)+'.</p><small>Tap a column to sort. A dash means no rate is listed. Season filters keep encounters whose season isn’t specified. Safari percentages are spawn rates, not catch rates. Rates from different encounter methods or pools are not directly comparable; coverage may be incomplete.</small>'+
  '<div data-dex-ranked-results>'+rankedEncounterRows(x,f,snapshot)+'</div>'+(hunt?'<div class="flex vactions">'+hunt+'</div>':'')+other+'</details>';
}
function trackerSpeciesMeta(id,p){
 const N=V5DexNationalSummary,b=N.breedingReference(id);
 const g=typeof V5DexDetail==='undefined'?null:V5DexDetail.genderProfile(p?.gender_ratio);
 const importedGroups=Array.isArray(p?.egg_groups)?[...new Set(p.egg_groups.map(N.eggGroupName).filter(Boolean))]:[];
 const typing=V5DexTypeFilter.cardTyping(id,p?.types,N.get(id)?.types);
 const ratio=g?.known?V5DexDetail.genderPercentages(p.gender_ratio):b?.gender||null;
 const female=b?.gender?.female,male=b?.gender?.male,refSymbols=[male>0?'♂':'',female>0?'♀':''].filter(Boolean).join(' ');
 const refGender=b?{label:b.gender.genderless?'Genderless':male+'% male / '+female+'% female',symbols:refSymbols}:null;
 return {gender:g?.known?g:refGender,ratio,groups:importedGroups.length?importedGroups:b?.eggGroups||[],types:typing.types,typing,refGender:!g?.known&&!!refGender,refGroups:!importedGroups.length&&!!b?.eggGroups.length};
}
let trackerMetaIndex=null,trackerMetaCache=new Map();
window.v5DexTrackerMeta=id=>{
 const I=index();
 if(I!==trackerMetaIndex){trackerMetaIndex=I;trackerMetaCache=new Map();}
 if(!trackerMetaCache.has(id))trackerMetaCache.set(id,trackerSpeciesMeta(id,I.get(id)?.imported));
 return trackerMetaCache.get(id);
};
const dexSymbols=g=>[g?.symbols.includes('♂')?v5GenderIcon('male'):'',g?.symbols.includes('♀')?v5GenderIcon('female'):''].filter(Boolean).join(' ');
const dexEgg=()=>V().ui.externalArtworkV5!==false&&typeof V5ArtworkSources!=='undefined'?V5ArtworkSources.eggMarkup():'';
function speciesBreedingIdentity(p,id){
 const {ratio,groups,refGender,refGroups}=trackerSpeciesMeta(id,p);
 const source=ref=>ref?'National reference':'PokeMMO import';
 const ratioRow=(sex,value)=>'<span class="dex-ratio-value">'+(value>0?v5GenderIcon(sex):'')+esc(value+'% '+sex)+'</span>';
 const left='<div class="dex-side dex-side-ratio" data-dex-ratios title="'+esc(ratio?source(refGender):'')+'"><b>Gender</b>'+
  (!ratio?'<span>Not loaded</span>':ratio.genderless?'<span>Genderless</span>':ratioRow('male',ratio.male)+ratioRow('female',ratio.female))+'</div>';
 const right='<div class="dex-side dex-side-egg" data-dex-egg-groups title="'+esc(groups.length?source(refGroups):'')+'"><b class="dex-egg-label">'+(groups.length?dexEgg():'')+
  'Egg '+(groups.length>1?'groups':'group')+'</b><span class="dex-egg-names">'+(groups.length?groups.map(n=>'<span>'+esc(n)+'</span>').join('<span aria-hidden="true">/</span>'):'Not loaded')+'</span></div>';
 const notes=(refGender?'<li>Gender percentages use National reference data until a PokeMMO import supplies them.</li>':'')+
  (refGroups?'<li>Egg groups use National reference data until a PokeMMO import supplies them.</li>':'');
 return {left,right,notes};
}
window.v5DexTrackerBadges=(m,id)=>{
 const source=k=>m[k]?' · National reference':' · PokeMMO import';
 const egg=dexEgg();
 const genders=m.gender?'<span data-dex-row-gender title="'+esc(m.gender.label+source('refGender'))+'" aria-label="'+esc(m.gender.label)+'">'+(m.gender.symbols?dexSymbols(m.gender):esc(m.gender.label))+'</span>':'';
 const groups=m.groups.length?'<span data-dex-row-eggs title="'+esc('Egg Groups'+source('refGroups'))+'">'+egg+' '+esc(m.groups.join(' / '))+'</span>':'';
 const types=m.types.length?'<span data-dex-row-types title="'+esc(m.typing.label)+'">'+speciesTypeChips(m.types)+'</span>':'';
 return '<span class="dex-row-badges" id="dex-row-badges-'+id+'">'+groups+genders+types+'</span>';
};

function detail(x,completionRow){
 const p=x.imported,loc=x.locations,ev=evolutionContext(x);
 const moves=Array.isArray(p?.moves)?p.moves.length:V5DexDetail.reviewedLearnset(x.id)?.rows.length||0;
 const encounterSnapshot=D.encounterCardSnapshot(x),count=encounterSnapshot.rows.length;
 const shortcuts='<div class="dex-detail-shortcuts" role="group" aria-label="Pokémon detail shortcuts">'+
  [['ability','Abilities',null],['moves','Moves',moves],['encounters','Encounters',count]].map(([key,label,n])=>'<button type="button" data-dex-detail-jump="'+key+'">'+label+(n?' · '+n:'')+'</button>').join('')+'</div>';
 const artVariant=['normal','shiny','alpha','shiny-alpha'].includes(prefs().artVariant)?prefs().artVariant:'normal';
 const art=V().ui.externalArtworkV5!==false?V5ArtworkSources.markup(V5ArtworkSources.officialReference(x.name,names,artVariant),112,{captions:false}):'';
 const variants='<div class="dex-art-variants" role="group" aria-label="Artwork variant">'+[['normal','Normal'],['shiny','Shiny'],['alpha','Alpha'],['shiny-alpha','Shiny Alpha']].map(([v,label])=>'<button type="button" data-dex-art-variant="'+v+'" aria-pressed="'+(v===artVariant)+'">'+label+'</button>').join('')+'</div>';
 const breedingIdentity=speciesBreedingIdentity(p,x.id);
 const artFallback=typeof V5ArtUI!=='undefined'?V5ArtUI.trackerIcon(x.id,x.name):'';
 const summary=V5DexNationalSummary.get(x.id),typing=window.v5DexTrackerMeta(x.id).typing;
 const {types}=typing,hasImportedTypes=typing.kind==='import';
 const identity='<div data-dex-species-identity class="dex-species-type-line"><span class="dex-result-types" aria-label="'+esc(typing.label)+'">'+speciesTypeChips(types)+'</span><small data-dex-generation>Gen '+x.generation+'</small>'+shinyTierTag(x,true)+'</div>';
 const catchRef=typeof V5CatchRateCards==='undefined'?null:V5CatchRateCards,catchData={types,catch_rate:p?.catch_rate,referenceTypes:!hasImportedTypes};
 const advice=catchRef?.ballAdvice(catchData);
 const catching='<section data-dex-standard-catch><h3>Standard catching</h3><div class="dex-catch-overview">'+
  (p&&catchRef?catchRef.baseLabel(p.catch_rate):'<p data-v5-catch-base><b>PokeMMO catch rate:</b> Not loaded</p>')+
  (advice?'<p data-dex-ball-advice><b>Best ball depends on your setup.</b> '+esc(advice.opening)+'; '+esc(advice.followUp)+'. '+esc(advice.special)+(advice.verifyTypes?' Verify the actual Pokémon’s typing.':'')+'</p>':'')+'</div>'+
  (advice?catchRef.panel(catchData,{ratingShown:true}):'')+'</section>';
 const shiny='<section data-dex-shiny-catch><h3>Shiny catching</h3><p><b>Shiny catch chance:</b> No separate rate verified. The calculator above estimates ordinary wild catches only, not special encounter rules.</p>'+
  (typeof V5ShinyOdds==='undefined'?'':'<p>'+V5ShinyOdds.badge({showSource:false,encounterLabel:true})+'</p>')+'</section>';
 const hunt=typeof window.v5OpenHuntingTask==='function'?'<button class="primary" type="button" data-task-hunt-species="'+esc(x.name)+'">Where to catch &amp; shiny hunt</button>':'';
 const trade=tradeAcquisitionPanel(x),other=otherAcquisitionPanel(x);
 const encounter=encounterAreaPanel(x,hunt,encounterEvolutionLead(x,encounterSnapshot.rows)+trade+other,encounterSnapshot);
 const setup=!p?'<div class="flex vactions">'+btn('go','Set up Pokédex data','Settings|Profile setup')+'</div>':'';
 const dataDetails=(p?
  '<p>'+esc(x.obtainable===true?'Marked obtainable in export':x.obtainable===false?'Not marked obtainable in export':'Availability unknown')+'</p><button type="button" data-starter-full="'+esc(p.id)+'">Open full imported details</button>'
  :'');
 const acquisition=(p||loc.length||x.hints.length||trade||other?acquisitionOverview(x,completionRow,ev)+dexTravelPanel(x,completionRow,ev):'')+
  (p?evolutionPlanningPanel(x,ev)+breedingPanel(x)+abilityItemsPanel(x):'');
 const advanced=setup+dataDetails+acquisition+(p&&typeof V5ArtUI!=='undefined'?'<h4>Imported artwork</h4>'+V5ArtUI.namedSpecies(x.name)+'<div class="flex vactions">'+btn('go','Check artwork coverage','Settings|Artwork coverage')+'</div>':'');
 const sources='<details data-dex-card-sources data-vdetails="dex-sources-'+x.id+'" '+(V().ui['detail:dex-sources-'+x.id]?'open':'')+'><summary>Sources</summary><ul><li>'+L(x.sourceURL,'PokeMMO Wiki: '+x.name)+'</li>'+(summary?'<li>'+L(summary.source,'PokéAPI National reference data')+'</li>':'')+(typeof V5ShinyOdds!=='undefined'?'<li>'+L(V5ShinyOdds.source,'Official PokeMMO Shiny encounter odds')+'</li>':'')+(typeof V5ShinyTiers!=='undefined'?'<li>'+L(V5ShinyTiers.source,'Shiny Wars 2026 tiers')+'</li>':'')+x.hints.filter(l=>l.source).map(l=>'<li>'+L(l.source,'Lure reference: '+l.region+' · '+l.area)+'</li>').join('')+(typing.url?'<li>'+L(typing.url,'PokeMMO base-species typings')+'</li>':typing.kind==='national-reference'?'<li>Types use National reference data; PokeMMO forms may differ.</li>':'')+breedingIdentity.notes+(resultEggOdds(x,trackerSpeciesMeta(x.id,p).groups,resultEncounters(x).hasMulti)?'<li>'+L(V5ShinyOdds.eggOdds().source,'PokeMMO staff: baseline odds for eligible eggs')+'</li>':'')+'<li>Matchups use the base PokeMMO 17-type chart. Abilities, moves and battle conditions can change damage.</li>'+(summary?'<li>Without an applicable import, base stats, EV yields and Gen I–V evolution relationships use PokéAPI National reference data, not verified PokeMMO values or availability.</li>':'')+
  (art?'<li>Artwork © The Pokémon Company · PokéAPI. Appearance previews, including the illustrative Alpha aura, do not confirm obtainable forms.</li>':'')+'</ul></details>';
 const appearance='<div data-dex-appearance><div class="dex-art-identity" data-dex-combat>'+speciesStatSummary(p,summary)+
  '<div class="dex-sprite" data-dex-center-sprite>'+(art||artFallback)+'</div>'+speciesMatchups(types,typing.label)+'</div>'+
  (art?variants:'')+'<div class="dex-detail-breeding" data-dex-breeding-identity>'+breedingIdentity.left+speciesEvYield(x,p,true)+breedingIdentity.right+'</div></div>';
 const training=resultTraining(x,p,trackerSpeciesMeta(x.id,p).groups,true);
 // Nidoran’s suffix is part of the species name. Color it without adding a second symbol.
 const suffix=x.name.endsWith('♀')?'female':x.name.endsWith('♂')?'male':'';
 const headingName=suffix?'<span aria-label="'+esc(x.name)+'">'+esc(x.name.slice(0,-1))+v5GenderIcon(suffix)+'</span>':esc(x.name);
 return card('<span class="dex-title-heading"><span class="dex-title-identity"><span data-dex-title-name>'+headingName+'</span></span><span>· #'+x.id+'</span></span>','<div data-starter-species-summary>'+identity+appearance+shortcuts+speciesAbilities(p,x)+training+evolutionChain(x)+catching+shiny+(typeof V5ShinyOdds==='undefined'?'':V5ShinyOdds.panel({compact:true}))+importedLearnset(p,x)+encounter+importedSpeciesProfile(p)+'</div>'+'<details data-dex-advanced data-vdetails="dex-advanced-'+x.id+'" '+(V().ui['detail:dex-advanced-'+x.id]?'open':'')+'><summary>Details &amp; acquisition planning</summary>'+advanced+'</details>'+sources);
}
function selectDexMoveMethod(root,key){
 const groups=[...root.querySelectorAll('[data-dex-move-group]')];
 if(!groups.some(g=>g.dataset.dexMoveGroup===key))return false;
 const controls=[...root.querySelectorAll('[data-dex-move-method]')];
 for(const b of controls)b.setAttribute('aria-pressed',String(b.dataset.dexMoveMethod===key));
 for(const g of groups){const selected=g.dataset.dexMoveGroup===key;g.hidden=controls.length>0&&!selected;g.open=selected;}
 return true;
}
document.addEventListener('click',e=>{
 const method=e.target.closest('[data-dex-move-method]');
 if(method){const root=method.closest('[data-dex-learnset]');if(root)selectDexMoveMethod(root,method.dataset.dexMoveMethod);return;}
 const jump=e.target.closest('[data-dex-detail-jump]'),pane=jump?.closest('[data-starter-species-summary]');
 if(pane){
  const selectors={ability:'[data-dex-combat-summary] h3',moves:'[data-dex-learnset]',encounters:'[data-dex-encounter-locations]'};
  const target=pane.querySelector(selectors[jump.dataset.dexDetailJump]);if(!target)return;
  if(target.matches('details'))target.open=true;
  if(jump.dataset.dexDetailJump==='moves'){
   const first=target.querySelector('[data-dex-move-group="level"]')||target.querySelector('[data-dex-move-group]');if(first)selectDexMoveMethod(target,first.dataset.dexMoveGroup);
  }
  const focus=target.matches('details')?target.querySelector(':scope > summary'):target;
  focus?.focus({preventScroll:true});focus?.scrollIntoView({block:'start'});
  return;
 }
 const button=e.target.closest('[data-dex-ability-guide]');
 if(!button?.closest('#starter-dex-detail'))return;
 const p=index().get(prefs().selected)?.imported;
 const q=V5DexDetail.abilityLookup(detailReference(),p?.id,button.dataset.dexAbilityGuide);if(!q)return;
 Object.assign(V().ui.referenceV5??={}, {kind:'species',q:'',page:0,filter:'all',selected:p.id,spFilter:'all',spQuery:'',ability:{speciesId:p.id,key:q.ability.key,page:0}});
 V().ui['detail:v5refform'+p.id]=true;
 dismissSpecies();save();go('Adventure','Linked reference');
 queueMicrotask(()=>{const guide=document.querySelector('[data-ref-ability-guide]');guide?.focus({preventScroll:true});guide?.scrollIntoView({block:'nearest'})});
});
function refreshEncounterResults(panel,x,focusKey){
 const snapshot=D.encounterCardSnapshot(x),f=encounterFilterValues(snapshot.methods);
 const results=panel.querySelector('[data-dex-ranked-results]');
 if(results)results.innerHTML=rankedEncounterRows(x,f,snapshot);
 const summary=panel.querySelector('[data-dex-encounter-filter-summary]');
 if(summary)summary.textContent=encounterFilterSummary(f);
 if(focusKey)results?.querySelector('[data-dex-encounter-sort="'+focusKey+'"]')?.focus({preventScroll:true});
}
document.addEventListener('change',e=>{
 const field=e.target.closest('[data-dex-encounter-region],[data-dex-encounter-season],[data-dex-encounter-method],[data-dex-encounter-group]');
 const panel=field?.closest('[data-dex-encounter-locations]'),x=panel&&index().get(prefs().selected);
 if(!x||sub!=='Find Pokémon')return;
 for(const part of encounterFilterFields){
  const el=panel.querySelector('[data-dex-encounter-'+part.toLowerCase()+']');
  if(el)prefs()['cardEncounter'+part]=el.value;
 }
 refreshEncounterResults(panel,x);
 save();
});
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-dex-encounter-sort],[data-dex-encounter-clear]'),panel=button?.closest('[data-dex-encounter-locations]');
 const x=panel&&index().get(prefs().selected),key=button?.dataset.dexEncounterSort;
 if(!x||sub!=='Find Pokémon')return;
 const u=prefs();
 if(button.hasAttribute('data-dex-encounter-clear')){
  for(const part of encounterFilterFields){
   u['cardEncounter'+part]='';
   const field=panel.querySelector('[data-dex-encounter-'+part.toLowerCase()+']');
   if(field)field.value='';
  }
  refreshEncounterResults(panel,x);
  panel.querySelector('[data-dex-encounter-filter-summary]')?.focus({preventScroll:true});
  save();
  return;
 }
 if(!encounterColumns.some(([id])=>id===key))return;
 u.cardEncounterDescending=u.cardEncounterSort===key?!u.cardEncounterDescending:['level','morning','day','night'].includes(key);
 u.cardEncounterSort=key;
 refreshEncounterResults(panel,x,key);
 save();
});
function regionalItineraryData(I,completion,region){
 if(typeof V5FlyTargets==='undefined'||typeof V5PathGraph==='undefined'||typeof V5Routes==='undefined')return null;
 const u=prefs(),origin=globalThis.V5FlyNavigation?.reviewContext?.(),targets=V5FlyTargets.sharedTargetIndex(V5Routes,V5PathGraph.key);
 return D.regionalCompletionItinerary(I,completion,targets,{region,origin:origin?.region===region?origin.from:'',revisits:u.acquisitionRevisit||[],window:u.itinerary?.window||{}});
}
function orderedItineraryPanel(q,f){
 const button='<button type="button" data-dex-itinerary-order="1">'+(f.order?'Refresh reviewed travel order':'Build reviewed travel order')+'</button>';
 if(!f.order)return '<p>Optional: compare travel order using saved regional access and starting area.</p>'+button;
 let v;try{v=globalThis.V5FlyNavigation?.reviewItinerary?.(q.region,q.stops.map(t=>({id:t.target.id,count:t.assigned.length})));}catch(err){return button+'<p>Travel order unavailable: '+esc(err.message)+'</p>';}
 if(!v||v.status!=='reviewed')return button+'<p>Choose a saved starting area in this region in Walking &amp; Fly.</p>';
 const by=new Map(q.stops.map(t=>[t.target.id,t])),name=id=>{try{return JSON.parse(id)[1]||id;}catch{return id;}};
 const rows=v.legs.map((l,i)=>'<div class="vrow"><div><b>'+esc((i+1)+'. '+by.get(l.to).area)+'</b><small>'+esc(l.count+' assigned species · '+(l.method==='fly'?'Fly to '+name(l.start)+' then walk':'Walk')+' · '+l.walkingTransitions+' area transitions')+'</small>'+l.steps.map(s=>'<small>'+esc(name(s.from)+' → '+name(s.to)+' · '+s.direction+(s.requires.length?' · '+s.requires.join(', '):''))+'</small>').join('')+'</div><button type="button" data-fly-route-target="'+esc(l.to)+'">Open travel planner</button></div>').join('');
 return details('Reviewed travel order ('+v.legs.length+'/'+q.stops.length+')',button+'<p>'+v.walkingTransitions+' walking area transitions · '+v.flights+' initial Fly leg(s). Nearest reviewed stop first, using one transition for a flight as a heuristic; not shortest time or a global optimum. Later legs require walking because only the saved starting area has explicit departure evidence. Check in-area access, conditions and starting side after every stop.</p>'+rows+(v.unplaced.length?'<h4>Not placed in this sequence ('+v.unplaced.length+')</h4>'+v.unplaced.map(s=>'<p>'+esc(by.get(s.id)?.area||s.id)+' · '+esc(s.status==='limit'?'Sequence limit; continue from next confirmed origin':'No confirmed onward route discovered')+'</p>').join(''):'')+(v.truncated?'<p>Search bound reached; additional routes may exist.</p>':'')+'<small>Advisory plan only. No game movement or Pokédex completion is recorded.</small>','dex-ordered-itinerary');
}
function itineraryConditionNote(n){
 const r=n.condition,parts=r?[r.season?'Season: '+r.season:'',...Object.entries(r.rarity||{}).filter(([k,v])=>v!==null&&v!==undefined).map(([k,v])=>k+': '+v),r.hordes?.length?'Hordes: '+r.hordes.join('× / ')+'×':''].filter(Boolean):[];
 return '<small>'+esc(n.detail+(parts.length?' · '+parts.join(' · '):''))+'</small>'+(n.window?'<small>'+esc(({mismatch:'Planned window mismatch',review:'Conditions need review','no-listed-conflict':'No listed conflict; availability unconfirmed'}[n.window.status]||'Review')+(n.window.reasons.length?' · '+n.window.reasons.join(' · '):''))+'</small>':'');
}
function itineraryPrepData(q){
 const d=V().drafts.atlasRegionalAccessV5||{},items=v5Data('items')||[];
 let fieldStatus=[];try{fieldStatus=V5TilePath.regionalAccess(d.records||[],p().checks||{},d.flyMaps||[]).status}catch{}
 return D.itineraryHuntPreparation(q.stops,q.region,{fieldStatus,hmEntries:typeof V5HMReference==='undefined'?[]:V5HMReference.entries,routes:V5Routes,stock:V().drafts.supplyV5?.stock||[],items});
}
function itineraryCatchingTeam(q){
 const projects=V().drafts.savedBreedingPlansV5||[],optimizer=typeof V5Optimizer==='undefined'?null:V5Optimizer,owned=v5Data('owned'),cap=V().drafts.partyReadinessV5?.caps?.[q.region]??null;
 const v=D.catchingTeamReadiness(q.stops,index(),owned?.records,v5Data('moves')||[],{cap,consumedIds:[...(optimizer?.consumedParents(projects).owned||[])],reservedIds:[...(optimizer?.reservationIndex(projects).owned||[])],protectedIds:V().protectedV5||[]});
 const roleRows=v.roles.map(r=>'<details><summary>'+esc(r.label+' · '+r.partyCount+' party / '+r.storageCount+' PC / '+r.reviewCount+' review')+'</summary><p>'+esc(r.moves.join(' / '))+'</p>'+['party','storage','review'].map(k=>r[k].map(x=>'<div class="vrow"><div><b>'+esc(x.name+' Lv '+x.level+' · '+x.location)+'</b><small>'+esc(x.moves.join(' / ')+(x.ability?' · '+x.ability:''))+'</small>'+x.flags.map(f=>'<small>'+esc(f)+'</small>').join('')+'</div></div>').join('')+(r[k+'Count']>20?'<p>First 20 shown in this category.</p>':'')).join('')+(r.status==='not-found'?'<p>No exact matching move found in the eligible snapshot; this is not proof that no suitable Pokémon exists.</p>':'')+'</details>').join('');
 const warnings=v.targets.slice(0,40).map(x=>'<div class="vrow"><div><b>'+esc(x.name+' · '+(x.types.join(' / ')||'Unknown type'))+'</b>'+x.warnings.map(w=>'<small>'+esc(w)+'</small>').join('')+'</div><button type="button" data-dex-itinerary-species="'+esc(JSON.stringify([q.region,x.id]))+'">Pokédex</button></div>').join('');
 const refs=typeof V5FarmRoles==='undefined'?[]:V5FarmRoles.list('catch');
 return details('Catching team readiness','<p>Exact move matches from the active-character import. Party and PC candidates are separate; reserved, valuable, above-cap and incomplete records require review. No team is automatically selected. Current HP, PP, battle eligibility, target ability, move success, escape and self-KO risk are not confirmed.</p><p>'+esc(v.snapshot?'Owned snapshot loaded':'Import Possessed Pokémon to compare your roster')+' · '+esc(v.cap===null?'Regional cap not recorded':'Recorded cap '+v.cap)+'</p>'+roleRows+'<h3>Target-specific checks ('+v.reviewCount+')</h3>'+warnings+(v.reviewCount>40?'<p>First 40 target checks shown; inspect remaining targets individually.</p>':'')+'<p>Existing catcher reference builds: '+refs.map(r=>L(r.source,r.pokemon+' · '+(r.variant||'Catcher'))).join(' · ')+'</p>'+btn('go','Review catching resources','Workshop|Hunting resources')+'<small>Reference-based warnings only; verify current PokeMMO mechanics and exact encounter conditions in game.</small>','dex-catching-team');
}
function itineraryPrepPanel(q,f){
 const prep=itineraryPrepData(q),items=v5Data('items')||[],balls=items.filter(x=>typeof x.name==='string'&&/(?:^|\s)ball$/i.test(x.name)&&!/master ball/i.test(x.name)),b=D.itineraryBallBudget(prep,items,f.prep?.ballId,f.prep?.throws);
 const eq=prep.equipment.map(x=>'<div class="vrow"><div><b>'+esc(x.name)+'</b><small>'+esc(x.required+' species with this equipment listed across all retained method options · '+x.alternative+' species with alternative options')+'</small><small>'+esc({'field-recorded':'Regional field access recorded','field-not-confirmed':'Regional field access not confirmed','field-unknown':'Field access unknown','stock-recorded':'Manual stock recorded','stock-zero':'Manual stock zero','stock-unknown':'Manual stock unknown'}[x.status])+'</small>'+x.missing.map(m=>'<small>'+esc(m)+'</small>').join('')+(x.hm?'<p>'+esc('HM reference: '+x.hm.location+' · '+(x.hm.badgeName||'Badge unresolved')+' · '+x.hm.status)+'</p>':'')+x.pickups.map(t=>'<p>'+esc(t.area+' · '+t.location)+(t.source?' '+L(t.source,'Source'):'')+'</p>').join('')+'</div></div>').join('');
 const checks=prep.checks.map(x=>'<p>'+esc(x.label+' · '+x.count+' species')+'</p>').join('');
 const form=balls.length?'<form data-dex-itinerary-prep="1">'+grid(select('ballId','Selected ball for budget',[['','Choose ball'],...balls.map(x=>[String(x.id),x.name])],String(f.prep?.ballId??''))+field('throws','Planned maximum throws per target',f.prep?.throws??'','number','min="1" max="100" step="1" required'))+'<button type="submit">Calculate ball allowance</button></form>':'<p>Import official item references for an exact ball selection.</p>';
 return details('Hunting preparation · '+prep.targets+' assigned species','<p>Equipment candidates and manual supply checks only. Alternative encounter methods are not cumulative requirements. Check conditions, access, rod ownership, catcher moves and healing before leaving. No live inventory or catch rates assumed.</p>'+eq+checks+'<p>Review False Swipe / status options, type immunity, escape and self-KO risks. For hordes, review Sweet Scent and PP recovery separately; do not assume every horde can be caught.</p>'+btn('go','Review field access','Adventure|Map atlas')+btn('go','Hunting resources and PP / healing budgets','Workshop|Hunting resources')+form+(b?'<p>'+esc(b.name)+' × '+b.qty+' planned maximum throws across '+b.targets+' targets. Not a guarantee of capture.</p>'+(typeof V5SupplyUI==='undefined'?'':V5SupplyUI.button('dex-itinerary:'+q.region,'Pokédex itinerary: '+q.region,[{id:b.id,qty:b.qty}])):'')+btn('go','Review manual stock and saved requirements','Workshop|Supply list')+'<small>Saved supply requests are snapshots; replace them after the itinerary changes.</small>','dex-itinerary-prep');
}
document.addEventListener('submit',e=>{
 if(!e.target.dataset.dexItineraryPrep||sub!=='Find Pokémon')return;e.preventDefault();
 const f=prefs().itinerary;if(!regions.includes(f?.region))return;const I=index(),q=regionalItineraryData(I,completionIndex(I),f.region);if(!q)return;
 const v=formData(e.target),ballId=Number(v.ballId),throws=Number(v.throws);
 if(!v.ballId||!D.itineraryBallBudget(itineraryPrepData(q),v5Data('items')||[],ballId,throws))return;
 f.prep={ballId,throws};save();rerender();
});
function regionalItineraryPanel(I,completion){
 const u=prefs(),f=u.itinerary||{},region=regions.includes(f.region)?f.region:'',form='<form data-dex-itinerary="1">'+select('region','Region',[['','Choose region'],...regions],region)+grid(select('windowMode','Encounter condition handling',[['all','Show all listed encounters'],['exclude-mismatch','Exclude explicit time / season mismatches'],['reviewed-only','Exclude mismatches and conditions needing review']],f.window?.mode||'all')+select('time','Planned in-game time',[['','Unknown'],['morning','Morning'],['day','Day'],['night','Night']],f.window?.time||'')+select('season','Planned in-game season',[['','Unknown'],['spring','Spring'],['summer','Summer'],['autumn','Autumn'],['winter','Winter']],f.window?.season||''))+'<button type="submit">Build area groups</button></form>';
 if(!region)return details('Regional Pokédex completion itinerary','<p>Group missing tracked species by listed encounter area and review acquisition alternatives.</p>'+form,'dex-regional-itinerary');
 const q=regionalItineraryData(I,completion,region);if(!q)return details('Regional Pokédex completion itinerary',form+'<p>Navigation references are not ready.</p>','dex-regional-itinerary');
 const page=V5Catalog.page(q.stops,f.page||0,10),selected=q.stops.find(t=>t.key===f.compare),context=globalThis.V5FlyNavigation?.reviewContext?.();
 const speciesButton=(s)=>'<button type="button" data-dex-itinerary-species="'+esc(JSON.stringify([region,s.id]))+'">'+esc(s.name)+'</button>';
 const rows=page.rows.map(t=>'<details><summary>'+esc(t.area+' · '+t.assigned.length+' assigned species')+'</summary><p>'+t.listed+' pending species listed at this area; already assigned species are not counted again.</p>'+t.assigned.map(s=>'<div class="vrow"><div>'+speciesButton(s)+(s.otherAreas?'<small>'+s.otherAreas+' other listed area(s) in this plan</small>':'')+s.notes.map(itineraryConditionNote).join('')+'</div></div>').join('')+'<button type="button" data-dex-itinerary-compare="'+esc(t.key)+'">Compare access from saved origin</button> <button type="button" data-fly-route-target="'+esc(t.target.id)+'">Plan walking &amp; Fly</button></details>').join('');
 let travel='';if(selected){try{const v=D.acquisitionTravelReview(q.stops,selected.key,context,id=>globalThis.V5FlyNavigation?.reviewTarget?.(id));travel='<h3>Travel review: '+esc(selected.area)+'</h3><p>'+esc({available:'A route meets recorded access',conditional:'Additional access required',unknown:'No reviewed route confirmed','choose-start':'Choose and save a starting area in Walking & Fly',interregional:'Regional travel required',unresolved:'Travel unresolved'}[v.status]||v.status)+'</p>'+v.options.map(o=>'<p>'+esc(o.method+' · '+(o.start||'Unknown')+' · '+o.status+(o.walkingTransitions==null?'':' · '+o.walkingTransitions+' area transitions'))+'</p>'+o.reasons.map(r=>'<small>'+esc(r)+'</small>').join('')).join('');}catch(err){travel='<p>'+esc(err.message)+'</p>';}}
 const reviewList=(title,items)=>details(title+' ('+items.length+')',items.slice(0,30).map(s=>'<div class="vrow"><div>'+speciesButton(s)+s.areas.slice(0,5).map(t=>'<small>'+esc(t.area+' · '+t.notes.map(n=>n.method+' '+n.detail+(n.window?.reasons?.length?' · '+n.window.reasons.join(' · '):'')).join(' / '))+'</small>').join('')+(s.areas.length>5?'<small>Additional areas in species details</small>':'')+'</div></div>').join('')+(items.length>30?'<p>First 30 species shown; individual Pokédex pages retain all references.</p>':'' )||'<p>None listed.</p>','dex-itinerary-'+region+'-'+title);
 return details('Regional Pokédex completion itinerary',form+'<p>'+q.counts.assigned+' of '+q.counts.pending+' tracked, marked-obtainable species with exact local encounter references assigned to '+q.counts.stops+' suggested area groups.</p><p>Greedy grouping prioritizes the largest number of unassigned species, using the saved origin only to break ties. This is not a travel order, shortest route, regional Pokédex denominator or confirmation of current availability. Check conditions and access at each stop.</p><p>Time and season are manually selected planning assumptions, not a live game clock. Weather, lure, swarm and other local conditions require in-game review. Raw rarity codes are displayed without guessing their meanings.</p>'  +orderedItineraryPanel(q,f)+itineraryPrepPanel(q,f)+itineraryCatchingTeam(q)+rows+'<p>Page '+(page.index+1)+' / '+page.pages+'</p><button type="button" data-dex-itinerary-page="'+(page.index-1)+'" '+(!page.index?'disabled':'')+'>Previous</button> <button type="button" data-dex-itinerary-page="'+(page.index+1)+'" '+(page.index+1>=page.pages?'disabled':'')+'>Next</button>'+travel+reviewList('Conditional gift, trade and fossil references',q.alternatives)+reviewList('Excluded by selected encounter conditions',q.conditionReview)+reviewList('Saved return-later locations',q.deferred)+reviewList('Identity or availability review',q.review)+reviewList('Unresolved exact areas or floors',q.unmatched)+'<small>Evolution and breeding paths remain in individual Pokémon details. Nonwild references and reminders never change completion or challenge credit. Review lists may overlap.</small>','dex-regional-itinerary');
}
document.addEventListener('submit',e=>{
 if(!e.target.dataset.dexItinerary||sub!=='Find Pokémon')return;e.preventDefault();const v=formData(e.target),region=v.region;if(region&&!regions.includes(region))return;const mode=['all','exclude-mismatch','reviewed-only'].includes(v.windowMode)?v.windowMode:'all',time=['morning','day','night'].includes(v.time)?v.time:'',season=['spring','summer','autumn','winter'].includes(v.season)?v.season:'';prefs().itinerary={region,page:0,window:{mode,time,season}};save();rerender();
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-dex-itinerary-page],[data-dex-itinerary-compare],[data-dex-itinerary-species],[data-dex-itinerary-order]');if(!b||sub!=='Find Pokémon')return;
 const u=prefs(),f=u.itinerary;if(!regions.includes(f?.region))return;
 const I=index(),q=regionalItineraryData(I,completionIndex(I),f.region);if(!q)return;
 if(b.dataset.dexItineraryOrder!==undefined){f.order=true;}
 else if(b.dataset.dexItineraryPage!==undefined){f.page=V5Catalog.page(q.stops,Number(b.dataset.dexItineraryPage)||0,10).index;}
 else if(b.dataset.dexItineraryCompare!==undefined){if(!q.stops.some(t=>t.key===b.dataset.dexItineraryCompare))return;f.compare=b.dataset.dexItineraryCompare;}
 else{let v;try{v=JSON.parse(b.dataset.dexItinerarySpecies)}catch{return}if(!Array.isArray(v)||v.length!==2||v[0]!==f.region||!Number.isInteger(v[1]))return;const x=I.get(v[1]);if(!x||![...q.stops.flatMap(t=>t.assigned),...q.review,...q.deferred,...q.unmatched,...q.alternatives,...q.conditionReview].some(s=>s.id===x.id))return;window.v5OpenRequestedSpecies?.(x.name);return;}
 save();rerender();
});
document.addEventListener('click',e=>{const b=e.target.closest('[data-dex-art-variant]');if(!b||!['normal','shiny','alpha','shiny-alpha'].includes(b.dataset.dexArtVariant))return;prefs().artVariant=b.dataset.dexArtVariant;save();rerender();syncPopup();const group=document.querySelector('[data-dex-appearance]');if(group)group.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true})});
function revealSpecies(id,opener=null){
 const I=index(),x=I.get(id),results=document.querySelector('[data-dex-live-results]')?.closest('.card');
 if(!x||!results||sub!=='Find Pokémon')return;
 const previous=document.getElementById('starter-dex-popup');
 if(previous?.open)previous.close();
 previous?.remove();
 openSpecies={owner:state.current,id,opener:opener&&!previous?.contains(opener)?opener:openSpecies?.opener};prefs().selected=id;
 results.insertAdjacentHTML('afterend',popupMarkup(x,completionIndex(I).rows.get(id)));
 syncPopup();
}
function dismissSpecies(){
 if(!openSpecies)return;
 const {id,opener}=openSpecies;openSpecies=null;prefs().selected=null;
 const dialog=document.getElementById('starter-dex-popup');
 dialog?.close();dialog?.remove();
 (opener?.isConnected?opener:document.querySelector('[data-starter-select="'+id+'"] [data-starter-card-open]')||document.querySelector('[data-starter-dex] [name="query"]'))?.focus({preventScroll:true});
}
let backdropDown=false;
document.addEventListener('pointerdown',e=>{backdropDown=isDexBackdrop(e)});
function isDexBackdrop(e){
 if(e.target.id!=='starter-dex-popup')return false;
 const b=e.target.getBoundingClientRect();
 return e.clientX<b.left||e.clientX>=b.right||e.clientY<b.top||e.clientY>=b.bottom;
}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-dex-popup-close]')||(backdropDown&&isDexBackdrop(e)))dismissSpecies();
 backdropDown=false;
});
const resultArt=(x,size=42)=>V().ui.externalArtworkV5!==false?V5ArtworkSources.markup(V5ArtworkSources.officialReference(x.name,names),size,{captions:false}):'';
const resultEncounterCache=new WeakMap();
function resultEncounters(x){
 if(!resultEncounterCache.has(x))resultEncounterCache.set(x,D.resultEncounterAreas(D.displayEncounterRows(x)));
 return resultEncounterCache.get(x);
}
let nationalEvolvedForms;
function resultEggOdds(x,groups,hasMulti){
 if(hasMulti||x.obtainable===false||typeof V5ShinyOdds==='undefined'||!groups?.some(g=>!['ditto','undiscovered','noeggsdiscovered','noeggsgroup','none','unknown'].includes(D.norm(g))))return null;
 nationalEvolvedForms??=new Set(names.flatMap((_,i)=>V5DexNationalSummary.trainingReference(i+1)?.next||[]));
 // A Pokémon with a known earlier form is not normally the one in the egg.
 if(nationalEvolvedForms.has(x.id))return null;
 return V5ShinyOdds.eggOdds();
}
function compactHiddenAbility(x){
 const rows=Array.isArray(x.imported?.abilities)?V5DexDetail.abilityRows(x.imported):V5DexPublicAbilities.get(x.id)?.rows||[];
 return rows.find(a=>a.slot==='hidden'&&!a.identityConflict);
}
function compactAbilityButton(x){
 const a=compactHiddenAbility(x);
 return a?'<button type="button" class="dex-compact-ability" data-dex-compact-ability="'+x.id+'" aria-haspopup="dialog" aria-label="'+esc('Hidden ability: '+a.name)+'" title="'+esc('Hidden ability: '+a.name)+'"><span aria-hidden="true">Hidden</span><span>'+esc(a.name)+'</span></button>':'';
}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-dex-compact-ability]');
 if(!button)return;
 const x=index().get(Number(button.dataset.dexCompactAbility)),a=x&&compactHiddenAbility(x);
 if(!a)return;
 const d=document.createElement('dialog');
 d.className='dex-compact-ability-dialog';
 d.setAttribute('aria-labelledby','dex-compact-ability-title');
 const effect=V5DexPublicAbilities.effect(a.name),effectSource=V5DexPublicAbilities.effectSource(a.name);
 const evidence=Array.isArray(x.imported?.abilities)?'Slot from imported Pokédex.':a.slotSource==='national'?'Hidden slot from National reference.':'Hidden slot from community reference.';
 d.innerHTML='<header><h3 id="dex-compact-ability-title">'+esc(a.name)+'</h3><form method="dialog"><button aria-label="Close hidden ability" autofocus>Close</button></form></header>'+
  '<p><strong>'+esc(x.name)+' · Hidden ability</strong></p><p>'+esc(effect||'No effect description is available in the reference.')+'</p>'+(effectSource?'<p><small>'+L(effectSource,'Dec 31 balance update')+'</small></p>':'')+
  '<small>'+esc(evidence)+' A listed ability does not confirm it can be unlocked in PokeMMO. The effect summary does not cover every game-specific rule.</small>';
 document.body.append(d);
 d.addEventListener('close',()=>{d.remove();if(button.isConnected)button.focus({preventScroll:true});},{once:true});
 d.showModal();
});
function resultLocation(kind,spot,egg=null,detail=false,species=null){
 const label=egg?'Egg Shiny':kind==='single'?'Single':'Multi';
 const name=egg?'1 in '+egg.denominator.toLocaleString('en-US'):spot?.area||'Not listed';
 const regionName=['Kanto','Johto','Hoenn','Sinnoh','Unova'].find(r=>r.toLowerCase()===String(spot?.region||'').toLowerCase());
 const region=regionName&&!egg&&spot?.area?'<span class="dex-result-region" title="'+esc(regionName)+'">'+esc(regionName)+'</span>'+(detail?' · ':' '):'';
 const place=detail&&!egg&&regionName&&spot?.area?encounterMapLink(regionName,spot.area,null,species):esc(name);
 const safari=!!spot&&D.isSafariEncounter(spot),formLabel=D.encounterFormLabel(spot?.record),form=formLabel==='Form #0'?'':formLabel;
 const suffix=[spot?.rate?spot.rate.percent+'%'+(safari?' spawn':''):safari?'Safari':'',form].filter(Boolean);
 const extra=suffix.join(detail?' · ':' ');
 const title=egg?'No multi encounter is listed in the loaded references; that is not proof none exists. Baseline per eligible egg from two compatible non-Shiny parents, without boosts. Confirm the actual offspring in daycare.':spot?
  ['Highest listed rate among loaded references, not a confirmed global best',safari?'Safari spawn rate only; capture and flee probabilities are separate':null,form?form+' · Form-specific listed rate; not a combined species probability':null,spot.region,spot.area,spot.rate?(spot.rate.percent+'% · '+spot.rate.time):'Rate unknown',spot.rate?.season??spot.record?.season,spot.rate?.method??spot.record?.method,spot.hordes?.length?spot.hordes.join('× / ')+'× horde':null,...(spot.record?.conditions||[]).filter(({key})=>key!=='condition_form'||formLabel!=='Form #0').map(({key,value})=>key+': '+String(value))].filter(Boolean).join(' · '):
  'No ranked '+kind+' encounter in loaded references. This does not imply absence in game.';
 return '<span class="dex-result-pair" data-dex-result-'+kind+(egg?' data-dex-result-egg-odds':'')+' title="'+esc(title)+'"><b>'+label+'</b><span class="dex-result-value dex-result-location-value"><span class="dex-result-place">'+region+place+'</span>'+(extra?'<span class="dex-result-rate">'+(detail?' · ':' ')+esc(extra)+'</span>':'')+'</span></span>';
}
let compactEvolutionIndex=null,compactEvolutions;
function evolutionLinks(){
 const I=index();
 if(compactEvolutionIndex!==I){compactEvolutionIndex=I;compactEvolutions=D.resultEvolutionLookup(I,evolutionLookup(),V5DexNationalSummary.trainingReference);}
 return compactEvolutions;
}
function encounterEvolutionLead(x,rows){
 // A filtered-out table is not missing data. Keep ordinary rows and other acquisition references intact.
 if(rows.length||x.hints.length)return '';
 const I=index(),links=evolutionLinks(),family=D.evolutionFamily(links,x.id);
 if(!family)return '';
 const parents=new Set();
 function collect(node){
  if(node.children.some(child=>child.id===x.id))parents.add(node.id);
  node.children.forEach(collect);
 }
 family.roots.forEach(collect);
 const describe=e=>V5Reference.evolutionText(e,detailReference());
 const paths=[...parents].map(id=>{
  const parent=I.get(id),relation=links.get(id);
  const requirement=D.evolutionRequirements(parent,x,evolutionLookup(),V5DexNationalSummary.evolutionLevel,describe);
  if(!requirement.methods.length)return '';
  const national=requirement.kind==='national-reference'||(!relation.imported&&requirement.kind!=='pokemmo-reference');
  const button='<button class="dex-evolution-link" type="button" data-dex-result-evolution-target="'+id+'" aria-haspopup="dialog">'+esc(parent.name)+'</button>';
  return '<li>'+button+': '+requirement.methods.map(esc).join(' or ')+
   (national?' <small>National reference; confirm in PokeMMO.</small>':
    requirement.source?' <small>'+L(requirement.source,'PokeMMO reference')+'</small>':' <small>Imported evolution requirement.</small>')+'</li>';
 }).filter(Boolean);
 return paths.length?'<section data-dex-encounter-evolution aria-label="Evolution path"><h4>Evolution path</h4><ul>'+paths.join('')+'</ul></section>':'';
}
function evolutionChain(x){
 const I=index(),family=D.evolutionFamily(evolutionLinks(),x.id);
 if(!family)return '';
 const methodSources=new Set();
 let nationalMethods=false;
 const describe=e=>V5Reference.evolutionText(e,detailReference());
 const draw=(nodes,parent=null)=>'<ul>'+nodes.map(n=>{
  const species=I.get(n.id),name=esc(species.name),art=resultArt(species)||(typeof V5ArtUI!=='undefined'?V5ArtUI.trackerIcon(n.id,species.name):'');
  const body='<span class="dex-evolution-portrait" aria-hidden="true">'+art+'</span><span>'+name+'</span>';
  const card=n.id===x.id?'<span class="dex-evolution-stage" aria-current="true">'+body+'</span>':
   '<button type="button" class="dex-evolution-stage" aria-label="View '+name+' details" data-dex-result-evolution-target="'+n.id+'">'+body+'</button>';
  const method=parent?D.evolutionRequirements(parent,species,evolutionLookup(),V5DexNationalSummary.evolutionLevel,describe):null;
  if(method?.source)methodSources.add(method.source);
  if(method?.kind==='national-reference')nationalMethods=true;
  const requirement=method?'<small class="dex-evolution-requirement" data-dex-evolution-method="'+method.kind+'" data-from="'+parent.id+'" data-to="'+species.id+'" aria-label="'+esc('From '+parent.name+': '+(method.methods.join(' or ')||'Check in-game Pokédex'))+'">'+
   (method.methods.length?method.methods.map(esc).join(' <span>or</span> '):'Check in-game Pokédex')+(method.kind==='national-reference'?'<sup title="National reference">†</sup>':'')+'</small>':'';
  return '<li><div class="dex-evolution-step">'+card+requirement+'</div>'+(n.children.length?'<span class="dex-evolution-arrow" aria-hidden="true">→</span>'+draw(n.children,species):'')+'</li>';
 }).join('')+'</ul>';
 const tree=draw(family.roots);
 const notes=(nationalMethods?'† National reference method; confirm in PokeMMO. ':'')+(family.partial?'Some evolution links need review.':'');
 return '<section class="dex-evolution-chain" data-dex-evolution-chain aria-label="Evolution chain"><h3>Evolution chain</h3>'+tree+(notes?'<small>'+notes+'</small>':'')+
  (methodSources.size?'<details class="dex-evolution-sources"><summary>Evolution sources</summary>'+[...methodSources].map((url,i)=>'<p>'+L(url,'PokeMMO reference '+(i+1))+'</p>').join('')+'</details>':'')+'</section>';
}

function resultEvolution(x){
 const row=evolutionLinks().get(x.id);
 const forms=row.forms.map(e=>e.id&&e.id!==x.id?'<button class="dex-evolution-link" type="button" data-dex-result-evolution-target="'+e.id+'" aria-haspopup="dialog">'+esc(e.name)+'</button>':esc(e.name)).join(' / ');
 return '<span class="dex-result-pair" data-dex-result-evolution'+(row.fallback?' data-dex-national-training title="National evolution reference"':'')+'><b>'+row.label+'</b><span class="dex-result-value">'+(forms||(row.unresolved?'Names not loaded':'None listed'))+'</span></span>';
}
function speciesEvYield(x,p,detail=false){
 const ref=V5DexNationalSummary.trainingReference(x.id);
 const yields=dexBaseStats.map(([,k])=>p?.yields?.['ev_'+k]);
 const evImported=yields.some(n=>Number.isInteger(n)&&n>0)||yields.every(n=>Number.isInteger(n)&&n>=0);
 const evList=(evImported?yields:ref?.evs||[]).flatMap((n,i)=>n>0?[{stat:dexBaseStats[i][1],label:dexCompactStats[i]+' +'+n}]:[]);
 const ev=evList.length?evList.map(entry=>entry.label).join(' · '):evImported?'None listed':ref?'None':'Not loaded';
 const colored=evList.length?evList.map(({stat,label})=>'<span data-dex-stat="'+stat+'">'+esc(label)+'</span>').join(' · '):esc(ev);
 return '<span class="'+(detail?'dex-side dex-side-ev':'dex-result-pair')+'" data-dex-result-ev'+(!evImported&&ref?' data-dex-national-training':'')+' title="'+esc((evImported?'PokeMMO import':'National reference')+' · '+ev)+'"><b>EV yield</b><span class="dex-result-value">'+colored+'</span></span>';
}
function resultTraining(x,p,groups,detail=false){
 const places=resultEncounters(x),egg=resultEggOdds(x,groups,places.hasMulti);
 const evolution=resultEvolution(x);
 const single=resultLocation('single',places.single,null,detail,x),multi=resultLocation('multi',places.multi,egg,detail,x);
 return detail?'<span class="dex-detail-training dex-detail-evolution" data-dex-detail-training>'+single+multi+evolution+'</span>':
  '<span class="dex-result-training">'+speciesEvYield(x,p)+single+evolution+multi+'</span>';
}
function shinyTierTag(x,detail=false){
 const tier=typeof V5ShinyTiers==='undefined'?null:V5ShinyTiers.lookup(x.name);
 return '<span class="dex-result-tier" '+(detail?'data-dex-shiny-tier':'data-dex-result-tier')+' title="Shiny Wars 2026 species tier; not encounter odds.">'+(tier?'✦ Shiny Tier '+tier.tier:'Shiny Tier —')+'</span>';
}
function resultPreview(x){
 const p=x.imported,ref=V5DexNationalSummary.get(x.id),meta=window.v5DexTrackerMeta(x.id),art=resultArt(x,88),types=speciesTypeChips(meta.types);
 const {ratio,groups}=meta,{imported,values}=statData(p,ref);
 const ratioValue=(sex,n)=>'<span>'+v5GenderIcon(sex)+n+'%</span>';
 const ratioText=!ratio?'—':ratio.genderless?'Genderless':ratioValue('male',ratio.male)+ratioValue('female',ratio.female);
 const bst=V5DexNationalSummary.baseStatRank(x.id);
 const rankLabel=bst?'National default-form base-stat total rank '+bst.rank+' of '+bst.count+' · '+bst.total+' total · Ties share rank':'';
 const tierTag='<span class="dex-result-badges">'+shinyTierTag(x)+(bst?'<span class="dex-result-bst" data-dex-bst-rank="'+bst.rank+'" title="'+esc(rankLabel)+'" aria-label="'+esc(rankLabel)+'"'+(imported?' data-dex-bst-reference':'')+'>BST #'+bst.rank+(imported?'*':'')+'</span>':'')+'</span>';
 const portrait=art||(typeof V5ArtUI!=='undefined'?V5ArtUI.trackerIcon(x.id,x.name):'');
 return '<span class="dex-result-side"><span class="dex-result-ratios" data-dex-result-ratios title="'+(meta.refGender?'National reference':'PokeMMO import')+'">'+ratioText+'</span>'+
  '<span class="dex-result-art">'+portrait+'</span><span class="dex-result-eggs" data-dex-result-eggs title="'+esc((meta.refGroups?'National reference':'PokeMMO import')+' · Egg groups: '+(groups.join(' / ')||'Unknown'))+'">'+(groups.length?dexEgg()+esc(groups.join(' / ')):'—')+'</span></span>'+
  '<span class="dex-result-info" id="dex-result-info-'+x.id+'"><span class="dex-result-heading"><span><strong>'+esc(x.name)+' · #'+x.id+'</strong><span class="dex-result-types">'+types+'</span><span class="dex-compact-meta">'+compactAbilityButton(x)+tierTag+'</span></span>'+speciesMatchups(meta.types,meta.typing.label,true)+'</span>'+
  '<span class="dex-result-stats" data-dex-result-stats title="'+(imported?'PokeMMO base stats':'National reference base stats')+'">'+dexCompactStats.map((label,i)=>'<span data-dex-result-stat="'+dexBaseStats[i][1]+'"><small>'+label+'</small><b>'+(values?.[i]??'—')+'</b></span>').join('')+'</span>'+
  '</span><span class="dex-result-arrow" aria-hidden="true">›</span>'+resultTraining(x,p,groups)+progressMarkup(x,true);
}
const tierChoices=['0','1','2','3','4','5','6','7','unlisted'];
function matchTypes(x,types){return !types.length||types.every(t=>window.v5DexTrackerMeta(x.id).types.includes(t));}
function searchMatches(I,u,completion){
 const types=[...new Set([u.typeFirst,u.typeSecond].filter(t=>typeChoices.includes(t)))].map(t=>t.toLowerCase());
 const missing=progressFields.find(([k])=>'missing-'+k===u.completion)?.[0];
 return D.search(I,{...u,includePublicEncounters:true}).filter(x=>{
  const completionMatches=missing?!progressMarked(x.id,missing):u.completion==='ot'?progressMarked(x.id,'ot')||D.completionFilter(completion.rows.get(x.id),'ot'):D.completionFilter(completion.rows.get(x.id),u.completion||'all');
  if(!completionMatches||!matchTypes(x,types)||u.eggGroup&&!window.v5DexTrackerMeta(x.id).groups.includes(u.eggGroup))return false;
  const tier=u.tier&&typeof V5ShinyTiers!=='undefined'?V5ShinyTiers.lookup(x.name)?.tier:null;
  return !u.tier||(u.tier==='unlisted'?tier==null:String(tier)===u.tier);
 });
}
function emptySearch(I,u){
 const types=[...new Set([u.typeFirst,u.typeSecond].filter(t=>typeChoices.includes(t)))];
 const exists=types.length&&[...I.values()].some(x=>matchTypes(x,types.map(t=>t.toLowerCase())));
 return '<p role="status">'+esc(types.length===2&&!exists?'No '+types.join(' / ')+' type combination is listed in this Pokédex.':'No Pokémon match these filters.')+'</p>';
}
const searchReferenceOptions=D.createSearchReferenceOptions();
function eggGroupOptions(I){return searchReferenceOptions(I,window.v5DexTrackerMeta).eggGroups;}
let matchRoot=null,matchObserver=null,matchFrame=0;
function scheduleMatchupFit(){
 if(matchFrame)return;
 matchFrame=requestAnimationFrame(()=>{
  matchFrame=0;
  const root=sub==='Find Pokémon'?document.querySelector('[data-dex-live-results]'):null;
  if(root!==matchRoot){
   matchObserver?.disconnect();matchRoot=root;
   if(root&&typeof ResizeObserver==='function'){
    // Only width changes affect wrapping; scaling must not trigger a resize loop.
    let width=root.clientWidth;
    matchObserver=new ResizeObserver(()=>{const next=root.clientWidth;if(root.isConnected&&next!==width){width=next;scheduleMatchupFit()}});
    matchObserver.observe(root);
   }
  }
  if(!root)return;
  const badges=[...root.querySelectorAll('.dex-result-badges')];
  const badgeWidths=badges.map(el=>{
   const stats=el.closest('.dex-result-info').querySelector('[data-dex-result-stats]'),left=stats.firstElementChild.getBoundingClientRect().left;
   const limit=Math.min(el.closest('.dex-compact-meta').getBoundingClientRect().right,stats.children[2].getBoundingClientRect().right);
   return limit-left;
  });
  badges.forEach((el,i)=>el.style.setProperty('--dex-badge-limit',badgeWidths[i]+'px'));
  const overflowing=el=>el.scrollHeight>el.clientHeight||el.scrollWidth>el.clientWidth;
  // Batch writes then reads. Normal-sized text stays normal; only overflowing rows shrink.
  const fit=(start,prop,min,oversize)=>{
   let pending=start;
   for(let step=25;step>=min&&pending.length;step--){
    for(const el of pending)el.style.setProperty(prop,step/25);
    pending=pending.filter(oversize);
   }
  };
  fit([...root.querySelectorAll('.dex-matchups-mini')],'--dex-match-scale',8,overflowing);
  fit(badges,'--dex-badge-scale',21,el=>el.scrollWidth>el.clientWidth);
  // Preserve legible height even on the smallest header. Condense the badge pair
  // together only after font sizing, and never spill into the matchup column.
  const squeeze=badges.map((el,i)=>el.scrollWidth>el.clientWidth?Math.min(1,badgeWidths[i]/(el.scrollWidth+1)):1);
  badges.forEach((el,i)=>el.style.setProperty('--dex-badge-squeeze',squeeze[i]));
  fit([...root.querySelectorAll('.dex-result-location-value')],'--dex-location-scale',18,el=>{
   const place=el.firstElementChild;
   return place.scrollWidth>place.clientWidth||el.scrollWidth>el.clientWidth;
  });
  root.dataset.dexMatchReady='true';
 });
}
function resultList(I,u,completion){
 scheduleMatchupFit();
 const page=V5Catalog.page(searchMatches(I,u,completion),u.page,30);
 const rows=page.rows.map(y=>'<div class="dex-result-card dex-result-rich" data-starter-select="'+y.id+'"><button type="button" data-starter-card-open="'+y.id+'" aria-haspopup="dialog" aria-label="View '+esc(y.name)+' details" aria-describedby="dex-result-info-'+y.id+'"></button>'+resultPreview(y)+'</div>').join('');
 return '<p class="dex-result-count" role="status">'+page.total+' '+(page.total===1?'result':'results')+(page.pages>1?' · page '+(page.index+1)+' / '+page.pages:'')+'</p>'+
 (rows.includes('data-dex-national-training')?'<small data-dex-training-source>Some EV yields and evolutions use National reference data (not verified PokeMMO data).</small>':'')+(rows.includes('data-dex-bst-reference')?'<small data-dex-bst-source>* BST rank uses National stats, not imported stats.</small>':'')+(rows||emptySearch(I,u))+
 '<details data-dex-search-sources><summary>Sources</summary><p>National reference: '+L(V5DexNationalSummary.source,'PokéAPI')+' · default-form stats, EV yields, types, and Gen I–V relationships; not verified PokeMMO values. BST rank compares the six-stat total of all 649 national default forms (ties share rank). Artwork © The Pokémon Company · PokéAPI.</p></details>'+
 (page.pages>1?'<div class="flex"><button type="button" data-starter-page="'+(page.index-1)+'" '+(!page.index?'disabled':'')+'>Previous</button><button type="button" data-starter-page="'+(page.index+1)+'" '+(page.index+1>=page.pages?'disabled':'')+'>Next</button></div>':'');
}
function popupMarkup(x,row){return '<dialog id="starter-dex-popup" data-species="'+x.id+'" aria-label="'+esc(x.name)+' details"><div class="dex-popup-bar"><button type="button" data-dex-popup-close autofocus aria-label="Close Pokémon details">Close ×</button></div><div id="starter-dex-detail">'+detail(x,row)+'</div><footer class="dex-progress-footer"><div><strong>Character progress</strong><span title="A check is recorded; a dash is not recorded. Owned uses the last snapshot, not live data.">Local to this character</span></div>'+progressMarkup(x)+'</footer></dialog>';}
const filterDefaults={typeFirst:'',typeSecond:'',tier:'',eggGroup:'',generation:'all',region:'',method:'',evidence:'all',completion:'all'};
const activeFilters=u=>Object.entries(filterDefaults).filter(([key,def])=>String(u[key]??def).trim()!==def).length;
function comparisonPanel(){
 const input=(slot,label)=>'<label class="vfield"><span>'+label+'</span><input type="text" data-dex-compare-input="'+slot+'" placeholder="Name or #"></label>';
 return '<details data-dex-comparison><summary>Compare Pokémon</summary><div class="dex-compare-pickers">'+input('left','First Pokémon')+input('right','Second Pokémon')+
  '</div><div class="dex-compare-actions"><button type="button" data-dex-compare-action="swap">Swap</button><button type="button" data-dex-compare-action="clear">Reset</button></div><div data-dex-comparison-output><p>Choose two Pokémon to compare base stats and type matchups.</p></div></details>';
}
function compareSpeciesName(input,I){
 const text=input?.trim()||'';
 if(!text)return null;
 const number=text.match(/^#?(\d{1,3})$/);
 if(number)return I.get(Number(number[1]))??null;
 const matches=[...I.values()].filter(x=>D.norm(x.name)===D.norm(text));
 return matches.length===1?matches[0]:null;
}
const comparisonRenderKeys=new WeakMap();
function refreshComparison(panel){
 const input=slot=>panel.querySelector('[data-dex-compare-input="'+slot+'"]'),I=index(),left=input('left').value,right=input('right').value;
 const key=JSON.stringify([left,right]);if(comparisonRenderKeys.get(panel)===key)return;comparisonRenderKeys.set(panel,key);
 const x=compareSpeciesName(left,I),y=compareSpeciesName(right,I);
 const output=panel.querySelector('[data-dex-comparison-output]');
 if(!x||!y||x.id===y.id){
  output.innerHTML='<p role="status">'+(x&&y?'Choose two different Pokémon.':input('left').value&&input('right').value?'Finish both names or pick from the suggestions.':'Choose two Pokémon to compare base stats and type matchups.')+'</p>';return;
 }
 const raw=[x,y].map(z=>statData(z.imported,V5DexNationalSummary.get(z.id)));
 const typing=[x,y].map(z=>v5DexTrackerMeta(z.id).typing);
 const compareRows=dexBaseStats.map(([label,key],i)=>[label,key,raw[0].values?.[i],raw[1].values?.[i]]);
 compareRows.push(['Total','',raw[0].total,raw[1].total]);
 const sameSource=raw[0].imported===raw[1].imported;
 const better=(n,other)=>sameSource&&Number.isFinite(n)&&Number.isFinite(other)&&n>other?' data-dex-compare-higher aria-label="'+n+', higher"':'';
 const header=(z,i)=>'<th scope="col"><button type="button" class="dex-compare-species" aria-label="'+esc(z.name)+'" data-starter-card-open="'+z.id+'">'+resultArt(z)+'<span>'+esc(z.name)+'</span></button><span class="dex-result-types">'+speciesTypeChips(typing[i].types)+'</span><small>'+ (raw[i].imported?'PokeMMO import':'National stats')+'</small></th>';
 const table='<table class="dex-compare-table" aria-label="Base stat comparison"><thead><tr><th scope="col">Base stat</th>'+header(x,0)+header(y,1)+'</tr></thead><tbody>'+
 compareRows.map(([label,k,a,b])=>'<tr'+(k?' data-dex-stat="'+k+'"':'')+'><th scope="row">'+label+'</th><td'+better(a,b)+'>'+esc(a??'—')+'</td><td'+better(b,a)+'>'+esc(b??'—')+'</td></tr>').join('')+'</tbody></table>';
 const defenses=typing.map(t=>{try{return new Map(V5DexDetail.defense(t.types.map(x=>x.toUpperCase())).flatMap(g=>g.types.map(x=>[x,g.mult])))}catch{return new Map()}});
 const ratios=V5DexDetail.types.filter(t=>defenses.some(m=>m.has(t)&&m.get(t)!==1)).map(t=>'<tr><th scope="row">'+speciesTypeChips([t])+'</th>'+defenses.map(m=>'<td>'+esc(m.has(t)?m.get(t)+'×':'—')+'</td>').join('')+'</tr>').join('');
 output.innerHTML=(sameSource?'':'<p data-dex-compare-source-note>Different stat sources; higher-value highlights are disabled.</p>')+table+'<details class="dex-compare-defense"><summary>Defensive type matchups</summary>'+
  (ratios?'<table class="dex-compare-table" aria-label="Defensive type matchup comparison"><thead><tr><th scope="col">Incoming type</th><th scope="col">'+esc(x.name)+'</th><th scope="col">'+esc(y.name)+'</th></tr></thead><tbody>'+ratios+'</tbody></table>':'<p>No matchup data to compare.</p>')+
  '<small>Type chart only; abilities and battle conditions can change damage.</small></details>';
}
document.addEventListener('input',e=>{const panel=e.target.closest('[data-dex-comparison]');if(panel&&!e.isComposing&&e.target.matches('[data-dex-compare-input]'))refreshComparison(panel)});
document.addEventListener('change',e=>{const panel=e.target.closest('[data-dex-comparison]');if(panel&&e.target.matches('[data-dex-compare-input]'))refreshComparison(panel)});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-dex-compare-action]'),p=b?.closest('[data-dex-comparison]');if(!p)return;
 const [a,c]=p.querySelectorAll('[data-dex-compare-input]');
 if(b.dataset.dexCompareAction==='swap')[a.value,c.value]=[c.value,a.value];
 else{a.value='';c.value='';a.focus();}
 refreshComparison(p);
});
let filterView=null;
function panel(){const u=prefs(),I=index(),c=searchReferenceOptions(I,window.v5DexTrackerMeta).coverage,completion=completionIndex(I),
 x=openSpecies?.owner===state.current?I.get(openSpecies.id):null,count=activeFilters(u),view=filterView?.owner===state.current?filterView:null;
 const typeOpts=[['','Any type'],...typeChoices];
 const mainFields=select('typeFirst','Type 1',typeOpts,u.typeFirst||'')+select('typeSecond','Type 2',typeOpts,u.typeSecond||'')+
  select('tier','Shiny tier',[['','Any tier'],...tierChoices.map(t=>[t,t==='unlisted'?'Tier not listed':'Tier '+t])],u.tier||'')+
  select('eggGroup','Egg group',[['','Any egg group'],...eggGroupOptions(I)],u.eggGroup||'')+
  select('region','Encounter region',[['','Any region'],...regions],u.region)+select('generation','Generation',[['all','All generations'],...[1,2,3,4,5].map(n=>[String(n),'Gen '+n])],u.generation);
 const otherFields=field('method','Encounter method',u.method)+select('evidence','Local data',[['all','All species'],['imported','Imported detail'],['local','Local location evidence'],['unresolved','No local locations']],u.evidence)+
  select('completion','Completion / acquisition',[['all','All species'],['pending','Tracked but OT not marked (exclude explicitly unobtainable)'],['ot','OT marked'],['identity','Tracker identity unresolved'],['alternatives','Multiple acquisition methods'],['no-evidence','No local acquisition evidence'],['not-marked','Not marked obtainable'],...progressFields.map(([k,label])=>['missing-'+k,'Not marked: '+label])],u.completion||'all');
 const search=card('Find Pokémon','<form data-starter-dex="1" class="dex-inline-search"><div class="dex-search-entry"><input type="search" name="query" aria-label="Pokémon name or National number" value="'+esc(u.query)+'" placeholder="Name or number" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search"></div>'+
  '<details class="dex-search-filters" '+(view?.open?'open':'')+'><summary aria-label="'+(count?'Filters, '+count+' active':'Filters')+'">Filters<span data-dex-filter-count '+(count?'':'hidden')+'>'+count+'</span></summary>'+
  '<div class="dex-filter-panel"><div class="dex-filter-grid">'+mainFields+'</div><details class="dex-extra-filters" '+(view?.advanced?'open':'')+'><summary>More filters</summary><div class="dex-filter-grid">'+otherFields+'</div></details>'+
  '<small data-dex-encounter-filter-source>Encounter filters include listed public references unless Local location evidence is selected.</small><div class="dex-filter-actions"><button type="button" data-dex-filter-clear '+(count?'':'disabled')+'>Clear filters</button><button type="button" class="primary" data-dex-filter-done>Done</button></div></div></details></form>'+comparisonPanel());
 const results=card('Search results','<div data-dex-live-results>'+resultList(I,u,completion)+'</div>');
 const popup=x?popupMarkup(x,completion.rows.get(x.id)):'';
 return search+results+popup+'<details class="card dex-reference-overview"><summary>Pokédex coverage, completion & regional itinerary</summary>'+card('Reference coverage','<p>'+c.national+' national names · '+c.imported+' imported detail records · '+c.namedEncounters+' species with local location evidence · '+c.withoutLocalLocations+' missing local location evidence.</p><small>Not all national species are obtainable in PokeMMO. Encounter filters include bundled public references when imported locations are unavailable. Public references may be incomplete or dated; they do not count as local location evidence.</small>') +card('Pokédex completion overview','<p>'+completion.counts.ot+' OT marked · '+completion.counts.seen+' seen only · '+completion.counts.unmarked+' unmarked · '+completion.counts.unresolved+' identity unresolved.</p><p>'+completion.counts.withEvidence+' species with listed acquisition evidence · '+completion.counts.alternatives+' with multiple method categories · '+completion.counts.noEvidence+' with no local acquisition evidence.</p><small>These acquisition totals use resolved import identities. The checkmarks on each card use this character’s base-species progress. National totals are not a count of obtainable species.</small>') +regionalItineraryPanel(I,completion)+'</details>';
}
function updateSearch(form){
 const f=formData(form),u=prefs(),I=index(),next={query:f.query,generation:f.generation,region:f.region,method:f.method,evidence:f.evidence,completion:f.completion||'all',typeFirst:typeChoices.includes(f.typeFirst)?f.typeFirst:'',typeSecond:typeChoices.includes(f.typeSecond)?f.typeSecond:'',tier:tierChoices.includes(f.tier)?f.tier:'',eggGroup:eggGroupOptions(I).includes(f.eggGroup)?f.eggGroup:''};
 if(Object.entries(next).every(([k,v])=>v===(u[k]??(k==='completion'?'all':''))))return;
 Object.assign(u,next,{page:0});
 const n=activeFilters(u),badge=form.querySelector('[data-dex-filter-count]');
 badge.hidden=!n;badge.textContent=String(n);badge.parentElement.setAttribute('aria-label',n?'Filters, '+n+' active':'Filters');
 form.querySelector('[data-dex-filter-clear]').disabled=!n;refreshResults();
}
function refreshResults(){
 const results=document.querySelector('[data-dex-live-results]');if(!results)return;
 const I=index();delete results.dataset.dexMatchReady;results.innerHTML=resultList(I,prefs(),completionIndex(I));
}
document.addEventListener('toggle',e=>{
 const x=e.target;if(!x.isConnected||!x.matches?.('.dex-search-filters,.dex-extra-filters')||sub!=='Find Pokémon')return;
 if(filterView?.owner!==state.current)filterView={owner:state.current};
 filterView[x.classList.contains('dex-search-filters')?'open':'advanced']=x.open;
},true);
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-dex-filter-clear],[data-dex-filter-done]');if(!button||!button.form?.matches('[data-starter-dex]'))return;
 const form=button.form,details=button.closest('.dex-search-filters');
 if(button.hasAttribute('data-dex-filter-done')){details.open=false;details.querySelector(':scope > summary')?.focus({preventScroll:true});return}
 for(const [k,value] of Object.entries(filterDefaults))form.elements.namedItem(k).value=value;
 updateSearch(form);save();details.querySelector(':scope > summary')?.focus({preventScroll:true});
});
document.addEventListener('input',e=>{
 const form=e.target.form;if(!form?.matches('[data-starter-dex]')||e.isComposing||e.target.tagName==='SELECT')return;
 updateSearch(form);
});
document.addEventListener('compositionend',e=>{if(e.target.form?.matches('[data-starter-dex]'))updateSearch(e.target.form)});
document.addEventListener('change',e=>{if(e.target.form?.matches('[data-starter-dex]')){updateSearch(e.target.form);save()}});
document.addEventListener('submit',e=>{if(e.target.matches('[data-starter-dex]')){e.preventDefault();updateSearch(e.target);save()}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-starter-card-open],[data-dex-result-evolution-target],[data-starter-page],[data-starter-full],[data-starter-breed]');if(!b)return;const u=prefs();if(b.dataset.starterBreed!==undefined){const x=index().get(Number(b.dataset.starterBreed)),g=V5BreedingAbilityReference.goal(x?.imported,b.dataset.breedAbility);if(!g)return;V().drafts.breed={...(V().drafts.breed||{}),species:x.name,ability:g.name};V().drafts.starterAbilityGoalV5={species:x.name,ability:g.name,kind:g.kind};save();go('Workshop','Breeding');return}if(b.dataset.starterFull!==undefined){const id=Number(b.dataset.starterFull);if(![...index().values()].some(x=>x.imported?.id===id))return;Object.assign(V().ui.referenceV5??={}, {kind:'species',q:'',page:0,filter:'all',selected:id,spFilter:'all',spQuery:''});save();go('Adventure','Linked reference');return}if(b.dataset.starterCardOpen!==undefined||b.dataset.dexResultEvolutionTarget!==undefined){revealSpecies(Number(b.dataset.starterCardOpen??b.dataset.dexResultEvolutionTarget),b)}else{u.page=Math.max(0,Number(b.dataset.starterPage)||0);save();refreshResults();document.querySelector('[data-dex-live-results] [data-starter-card-open]')?.focus({preventScroll:true})}});
moduleTabs.Adventure.push('Find Pokémon');renderers['Find Pokémon']=panel;
const original=renderers['Official Dex'];renderers['Official Dex']=()=>card('New trainer?','<p>Search every national Pokémon without importing data or seeing it in game.</p>'+btn('go','Find Pokémon and locations','Adventure|Find Pokémon','primary'))+original();
const breedingOriginal=renderers.Breeding;renderers.Breeding=()=>{const g=V().drafts.starterAbilityGoalV5,f=V().drafts.breed;if(!g||g.species!==f?.species||g.ability!==f?.ability)return breedingOriginal();return card('Selected Pokédex ability goal','<p>'+esc(g.species+' · '+g.ability)+'</p><p>'+esc(g.kind==='ordinary'?'Review active ability in daycare and ability-switch options.':'Hidden or unresolved ability slot: check unlock and inheritance separately. The advanced optimizer supports non-Alpha HA access with individually approved parents. Review the target and daycare preview; do not select Alpha just for HA.')+'</p><p>This is a reference goal, not a guaranteed breeding result.</p>')+breedingOriginal()};
// The app rebuilds content during navigation, data imports, and detail changes.
function syncPopup(){
 if(sub!=='Find Pokémon'){filterView=null;openSpecies=null;matchObserver?.disconnect();matchRoot=null;return;}
 if(openSpecies?.owner!==state.current){openSpecies=null;return;}
 const popup=document.getElementById('starter-dex-popup');
 if(!popup||popup.open)return;
 popup.addEventListener('cancel',e=>{e.preventDefault();dismissSpecies()});
 popup.showModal();
 if(openSpecies.scroll)popup.scrollTop=openSpecies.scroll;
}
document.addEventListener('scroll',e=>{
 if(e.target.id==='starter-dex-popup'&&openSpecies)openSpecies.scroll=e.target.scrollTop;
},true);
new MutationObserver(syncPopup).observe(document.getElementById('content'),{childList:true});
v5ReadPanels.add('Find Pokémon');rerender();
})();
