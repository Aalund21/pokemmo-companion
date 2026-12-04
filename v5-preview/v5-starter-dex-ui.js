(function(){
'use strict';
const D=V5StarterDex,empty=Object.freeze([]),prefs=()=>V().ui.starterDexV5??={query:'',generation:'all',region:'',method:'',evidence:'all',page:0,selected:null};
let cache=null,acquisitionCache=null;
function index(){const species=v5Data('species')||empty,rs=typeof V5Routes==='undefined'?empty:V5Routes;if(!cache||cache.species!==species||cache.rs!==rs)cache={species,rs,I:D.build(names,species,rs)};return cache.I}
function completionIndex(I){
 const rs=typeof V5Routes==='undefined'?empty:V5Routes,F=typeof V5Fossils==='undefined'?null:V5Fossils,E=typeof V5FossilRevivalEvidence==='undefined'?null:V5FossilRevivalEvidence;
 if(!acquisitionCache||acquisitionCache.rs!==rs||acquisitionCache.F!==F||acquisitionCache.E!==E)acquisitionCache={rs,F,E,data:typeof V5RouteTools==='undefined'?new Map():V5RouteTools.npcAcquisitionDirectory(rs,F,E)};
 return D.completionDirectory(I,acquisitionCache.data,p().dex||{});
}
const completionLabels={ot:'OT marked',seen:'Seen; OT not marked',unmarked:'Not marked seen or OT',unresolved:'Tracker identity unresolved'};
function evolutionContext(x){
 const projects=V().drafts.savedBreedingPlansV5||[],optimizer=typeof V5Optimizer==='undefined'?null:V5Optimizer;
 return D.evolutionAcquisition(x.imported,v5Data('species'),v5Data('owned')?.records,p().dex||{},{consumedIds:[...(optimizer?.consumedParents(projects).owned||[])],reservedIds:[...(optimizer?.reservationIndex(projects).owned||[])]},typeof V5EvolutionGuard==='undefined'?null:V5EvolutionGuard);
}
function acquisitionOverview(x,row,ev){
 const methods=D.acquisitionComparison(row,ev);
 return card('Acquisition comparison · '+esc(x.name),'<p><b>'+esc(completionLabels[row.status])+'</b> · '+esc(row.obtainable===false?'Not marked obtainable in export':row.obtainable===true?'Marked obtainable in export':'Availability unknown')+'</p>'+(methods.length?methods.map(m=>'<div class="vrow"><div><b>'+esc(m.label)+'</b><small>'+esc(m.detail)+'</small></div><small>Review</small></div>').join(''):'<p>No named acquisition evidence in the current local references. Not proof of unavailability.</p>')+'<small>Compare detailed references below. No method is ranked as fastest or cheapest without verified access, costs and conditions. No acquisition method grants OT or challenge credit automatically.</small>');
}
function dexTravelTargets(x,row,ev){
 if(typeof V5FlyTargets==='undefined'||typeof V5PathGraph==='undefined'||typeof V5Routes==='undefined')return [];
 return D.acquisitionTravelTargets(x,row,ev,index(),V5FlyTargets.makeTargetIndex(V5Routes,V5PathGraph.key));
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
 return details('Acquisition travel and revisit planning ('+rows.length+')','<p>Saved starting area is a manual reference, not live position. Travel access never confirms encounter timing, NPC availability or exact tiles.</p>'+btn('go','Set starting area and Fly access','Adventure|Walking & Fly')+(context?.from?'<p>Saved origin: '+esc(context.region+' · '+(V5FlyTargets.makeTargetIndex(V5Routes,V5PathGraph.key).nodes.find(n=>n.id===context.from)?.area||'Unresolved'))+'</p>':'<p>No starting area saved.</p>')+(list||'<p>No exact acquisition areas in local references.</p>')+'<p>Page '+(page.index+1)+' / '+page.pages+'</p><button type="button" data-dex-travel-page="'+(page.index-1)+'" '+(!page.index?'disabled':'')+'>Previous</button> <button type="button" data-dex-travel-page="'+(page.index+1)+'" '+(page.index+1>=page.pages?'disabled':'')+'>Next</button>'+(selected?'<h3>'+esc(selected.region+' · '+selected.area)+'</h3>'+review+'<form data-dex-revisit="1">'+field('reason','Return condition or reason','','text','required maxlength="240"')+'<button type="submit">Save return-later reminder</button></form>':'')+'<h3>Saved return-later reminders</h3>'+saved.map(q=>{const t=rows.find(t=>t.key===q.target&&t.target);return '<div class="vrow"><div><b>'+esc(t?t.region+' · '+t.area:'Reference no longer resolved')+'</b><small>'+esc(q.reason)+'</small></div><button type="button" data-dex-revisit-remove="'+esc(JSON.stringify([x.id,q.target]))+'">Remove</button></div>';}).join('')+'<small>Advisory reminders only; do not change story gates, OT or challenge obligations.</small>','dex-travel-'+x.id);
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
window.v5OpenRequestedSpecies=function(name){
 if(typeof name!=='string'||!name.trim())return false;
 const matches=[...index().values()].filter(x=>D.norm(x.name)===D.norm(name));
 if(matches.length!==1)return false;
 const x=matches[0],u=prefs();Object.assign(u,{query:x.name,generation:'all',region:'',method:'',evidence:'all',completion:'all',page:0,selected:x.id});
 save();go('Adventure','Find Pokémon');return true;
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
let navigationTargets=null;
function encounterNav(l){
 if(!globalThis.V5FlyNavigation||typeof V5FlyTargets==='undefined'||typeof V5PathGraph==='undefined')return '';
 navigationTargets??=V5FlyTargets.makeTargetIndex(V5Routes,V5PathGraph.key);
 const n=navigationTargets.resolve(l.region_name,l.location_name_full||l.location_name);
 return n?'<button type="button" data-fly-route-target="'+esc(n.id)+'">Plan walking &amp; Fly (area only)</button>':'<small>Exact regional area/floor not linked; no navigation guessed.</small>';
}
function tradeAcquisitionPanel(x){
 if(typeof V5RouteTools==='undefined'||typeof V5Routes==='undefined')return '';
 const rows=V5RouteTools.npcTradeAcquisition(V5Routes,x.name);if(!rows.length)return '';
 const state=V5RouteTools.npcTradeDexStatus(x.imported,p().dex||{});
 const labels={'ot-recorded':'OT marked in your tracker','seen-recorded':'Seen marked; OT not marked','not-marked':'Neither seen nor OT marked','unresolved':'Tracker identity unresolved; import unique species details'};
 const targets=typeof V5FlyTargets!=='undefined'&&typeof V5PathGraph!=='undefined'?V5FlyTargets.makeTargetIndex(V5Routes,V5PathGraph.key):null;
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
 const targets=typeof V5FlyTargets!=='undefined'&&typeof V5PathGraph!=='undefined'?V5FlyTargets.makeTargetIndex(V5Routes,V5PathGraph.key):null;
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
 const I=V5Reference.index([],v5Data('items')||[],v5Data('moves')||[]);for(const y of v5Data('species')||[])if(Number.isInteger(y?.id)&&!I.sp.has(y.id))I.sp.set(y.id,y);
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
function detail(x,completionRow){const p=x.imported,loc=x.locations,ev=evolutionContext(x);
 return card(esc(x.name)+' · #'+x.id,'<p>Generation '+x.generation+' · '+(p?'Imported species details available':'National identity; detailed local record not imported')+'</p><p>'+L(x.sourceURL,'Find this Pokémon in the PokeMMO Wiki')+' · '+L(D.wiki,'National reference source')+'</p>'+
 (p?'<p>'+esc((p.types||[]).join(' / ')||'Types unknown')+' · '+esc(x.obtainable===true?'Marked obtainable in export':x.obtainable===false?'Not marked obtainable in export':'Availability unknown')+'</p><p>Abilities: '+esc((p.abilities||[]).map(a=>a.name).join(', ')||'Unknown')+'</p><button type="button" data-starter-full="'+esc(p.id)+'">Open full imported details</button>':'<p>Stats, abilities, moves, evolution and availability require a sourced reference; absence of local data is not proof of unavailability.</p>')+
 acquisitionOverview(x,completionRow,ev)+dexTravelPanel(x,completionRow,ev)+tradeAcquisitionPanel(x)+otherAcquisitionPanel(x)+evolutionPlanningPanel(x,ev)+breedingPanel(x)+abilityItemsPanel(x)+'<h3>Encounter locations</h3>'+(loc.length?loc.map(l=>'<div class="vrow"><div><b>'+esc((l.region_name||'Unknown region')+' · '+(l.location_name_full||l.location_name||'Unknown location'))+'</b><small>'+esc([l.type,l.season,l.min_level!=null?'Lv '+l.min_level+'–'+(l.max_level??'?'):'',l.is_horde_5x?'5× horde':l.is_horde_3x?'3× horde':'',...['morning','day','night'].map(k=>l['rarity_'+k]!=null?k+': '+l['rarity_'+k]:'')].filter(Boolean).join(' · '))+'</small></div>'+encounterNav(l)+'</div>').join(''):'<p>No imported encounter entries for this species.</p>')+
 (x.hints.length?'<h3>Additional sourced lure references</h3>'+x.hints.map(l=>'<p>'+esc([l.region,l.area,l.sector,l.method,l.level!=null?'Lv '+l.level:'',l.condition].filter(Boolean).join(' · '))+' '+(l.source?L(l.source,'Area source'):'')+'</p>').join(''):'')+
 (!loc.length&&!x.hints.length?'<p>Local location coverage incomplete. Use the PokeMMO-specific source above rather than original cartridge encounter tables.</p>':'<p>Listed encounters do not establish current availability, access, weather or story eligibility.</p>'));
}
function regionalItineraryData(I,completion,region){
 if(typeof V5FlyTargets==='undefined'||typeof V5PathGraph==='undefined'||typeof V5Routes==='undefined')return null;
 const u=prefs(),origin=globalThis.V5FlyNavigation?.reviewContext?.(),targets=V5FlyTargets.makeTargetIndex(V5Routes,V5PathGraph.key);
 return D.regionalCompletionItinerary(I,completion,targets,{region,origin:origin?.region===region?origin.from:'',revisits:u.acquisitionRevisit||[]});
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
function regionalItineraryPanel(I,completion){
 const u=prefs(),f=u.itinerary||{},region=regions.includes(f.region)?f.region:'',form='<form data-dex-itinerary="1">'+select('region','Region',[['','Choose region'],...regions],region)+'<button type="submit">Build area groups</button></form>';
 if(!region)return details('Regional Pokédex completion itinerary','<p>Group missing tracked species by listed encounter area and review acquisition alternatives.</p>'+form,'dex-regional-itinerary');
 const q=regionalItineraryData(I,completion,region);if(!q)return details('Regional Pokédex completion itinerary',form+'<p>Navigation references are not ready.</p>','dex-regional-itinerary');
 const page=V5Catalog.page(q.stops,f.page||0,10),selected=q.stops.find(t=>t.key===f.compare),context=globalThis.V5FlyNavigation?.reviewContext?.();
 const speciesButton=(s)=>'<button type="button" data-dex-itinerary-species="'+esc(JSON.stringify([region,s.id]))+'">'+esc(s.name)+'</button>';
 const rows=page.rows.map(t=>'<details><summary>'+esc(t.area+' · '+t.assigned.length+' assigned species')+'</summary><p>'+t.listed+' pending species listed at this area; already assigned species are not counted again.</p>'+t.assigned.map(s=>'<div class="vrow"><div>'+speciesButton(s)+(s.otherAreas?'<small>'+s.otherAreas+' other listed area(s) in this plan</small>':'')+s.notes.map(n=>'<small>'+esc(n.detail)+'</small>').join('')+'</div></div>').join('')+'<button type="button" data-dex-itinerary-compare="'+esc(t.key)+'">Compare access from saved origin</button> <button type="button" data-fly-route-target="'+esc(t.target.id)+'">Plan walking &amp; Fly</button></details>').join('');
 let travel='';if(selected){try{const v=D.acquisitionTravelReview(q.stops,selected.key,context,id=>globalThis.V5FlyNavigation?.reviewTarget?.(id));travel='<h3>Travel review: '+esc(selected.area)+'</h3><p>'+esc({available:'A route meets recorded access',conditional:'Additional access required',unknown:'No reviewed route confirmed','choose-start':'Choose and save a starting area in Walking & Fly',interregional:'Regional travel required',unresolved:'Travel unresolved'}[v.status]||v.status)+'</p>'+v.options.map(o=>'<p>'+esc(o.method+' · '+(o.start||'Unknown')+' · '+o.status+(o.walkingTransitions==null?'':' · '+o.walkingTransitions+' area transitions'))+'</p>'+o.reasons.map(r=>'<small>'+esc(r)+'</small>').join('')).join('');}catch(err){travel='<p>'+esc(err.message)+'</p>';}}
 const reviewList=(title,items)=>details(title+' ('+items.length+')',items.slice(0,30).map(s=>'<div class="vrow"><div>'+speciesButton(s)+s.areas.slice(0,5).map(t=>'<small>'+esc(t.area+' · '+t.notes.map(n=>n.method+' '+n.detail).join(' / '))+'</small>').join('')+(s.areas.length>5?'<small>Additional areas in species details</small>':'')+'</div></div>').join('')+(items.length>30?'<p>First 30 species shown; individual Pokédex pages retain all references.</p>':'' )||'<p>None listed.</p>','dex-itinerary-'+region+'-'+title);
 return details('Regional Pokédex completion itinerary',form+'<p>'+q.counts.assigned+' of '+q.counts.pending+' tracked, marked-obtainable species with exact local encounter references assigned to '+q.counts.stops+' suggested area groups.</p><p>Greedy grouping prioritizes the largest number of unassigned species, using the saved origin only to break ties. This is not a travel order, shortest route, regional Pokédex denominator or confirmation of current availability. Check conditions and access at each stop.</p>' +orderedItineraryPanel(q,f)+rows+'<p>Page '+(page.index+1)+' / '+page.pages+'</p><button type="button" data-dex-itinerary-page="'+(page.index-1)+'" '+(!page.index?'disabled':'')+'>Previous</button> <button type="button" data-dex-itinerary-page="'+(page.index+1)+'" '+(page.index+1>=page.pages?'disabled':'')+'>Next</button>'+travel+reviewList('Conditional gift, trade and fossil references',q.alternatives)+reviewList('Saved return-later locations',q.deferred)+reviewList('Identity or availability review',q.review)+reviewList('Unresolved exact areas or floors',q.unmatched)+'<small>Evolution and breeding paths remain in individual Pokémon details. Nonwild references and reminders never change completion or challenge credit. Review lists may overlap.</small>','dex-regional-itinerary');
}
document.addEventListener('submit',e=>{
 if(!e.target.dataset.dexItinerary||sub!=='Find Pokémon')return;e.preventDefault();const region=formData(e.target).region;if(region&&!regions.includes(region))return;prefs().itinerary={region,page:0};save();rerender();
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-dex-itinerary-page],[data-dex-itinerary-compare],[data-dex-itinerary-species],[data-dex-itinerary-order]');if(!b||sub!=='Find Pokémon')return;
 const u=prefs(),f=u.itinerary;if(!regions.includes(f?.region))return;
 const I=index(),q=regionalItineraryData(I,completionIndex(I),f.region);if(!q)return;
 if(b.dataset.dexItineraryOrder!==undefined){f.order=true;}
 else if(b.dataset.dexItineraryPage!==undefined){f.page=V5Catalog.page(q.stops,Number(b.dataset.dexItineraryPage)||0,10).index;}
 else if(b.dataset.dexItineraryCompare!==undefined){if(!q.stops.some(t=>t.key===b.dataset.dexItineraryCompare))return;f.compare=b.dataset.dexItineraryCompare;}
 else{let v;try{v=JSON.parse(b.dataset.dexItinerarySpecies)}catch{return}if(!Array.isArray(v)||v.length!==2||v[0]!==f.region||!Number.isInteger(v[1]))return;const x=I.get(v[1]);if(!x||![...q.stops.flatMap(t=>t.assigned),...q.review,...q.deferred,...q.unmatched,...q.alternatives].some(s=>s.id===x.id))return;window.v5OpenRequestedSpecies?.(x.name);return;}
 save();rerender();
});
function panel(){const u=prefs(),I=index(),c=D.coverage(I),completion=completionIndex(I),q=D.search(I,u).filter(x=>D.completionFilter(completion.rows.get(x.id),u.completion||'all')),page=V5Catalog.page(q,u.page,30),x=I.get(u.selected);
 return section('Pokédex & where to catch','Search every Generation I–V national species from your first visit; no seen or caught requirement.')+card('Reference coverage','<p>'+c.national+' national names · '+c.imported+' imported detail records · '+c.namedEncounters+' species with local location evidence · '+c.withoutLocalLocations+' missing local location evidence.</p><small>Not all national species are obtainable in PokeMMO. Public sources are links, not an offline complete data snapshot.</small>') +card('Pokédex completion overview','<p>'+completion.counts.ot+' OT marked · '+completion.counts.seen+' seen only · '+completion.counts.unmarked+' unmarked · '+completion.counts.unresolved+' identity unresolved.</p><p>'+completion.counts.withEvidence+' species with listed acquisition evidence · '+completion.counts.alternatives+' with multiple method categories · '+completion.counts.noEvidence+' with no local acquisition evidence.</p><small>National reference totals are not an obtainable-species completion denominator. Filter the list below; all counts refer to the current character and references.</small>') +regionalItineraryPanel(I,completion)+card('Find Pokémon','<form data-starter-dex="1">'+grid(field('query','Pokémon name or National number',u.query)+select('generation','Generation',[['all','All generations'],...[1,2,3,4,5].map(n=>[String(n),'Gen '+n])],u.generation)+select('region','Region with listed encounter',[['','Any region'],...regions],u.region)+field('method','Encounter method',u.method)+select('evidence','Local data',[['all','All species'],['imported','Imported detail'],['local','Local location evidence'],['unresolved','No local locations']],u.evidence)+select('completion','Completion / acquisition',[['all','All species'],['pending','Tracked but OT not marked (exclude explicitly unobtainable)'],['ot','OT marked'],['identity','Tracker identity unresolved'],['alternatives','Multiple acquisition methods'],['no-evidence','No local acquisition evidence'],['not-marked','Not marked obtainable']],u.completion||'all'))+'<button class="primary" type="submit">Search Pokémon</button></form><p>'+page.total+' results · page '+(page.index+1)+' / '+page.pages+'</p><button type="button" data-starter-page="'+(page.index-1)+'" '+(!page.index?'disabled':'')+'>Previous</button> <button type="button" data-starter-page="'+(page.index+1)+'" '+(page.index+1>=page.pages?'disabled':'')+'>Next</button>'+page.rows.map(y=>'<div class="vrow"><div><b>'+esc(y.name)+' · #'+y.id+'</b><small>'+esc(completionLabels[completion.rows.get(y.id).status]+' · '+(completion.rows.get(y.id).methods.join(' / ')||'Acquisition evidence unresolved'))+'</small></div><button type="button" data-starter-select="'+y.id+'">Details</button></div>').join(''))+(x?'<div id="starter-dex-detail">'+detail(x,completion.rows.get(x.id))+'</div>':'');
}
document.addEventListener('submit',e=>{if(!e.target.dataset.starterDex)return;e.preventDefault();const f=formData(e.target),u=prefs();Object.assign(u,{query:f.query,generation:f.generation,region:f.region,method:f.method,evidence:f.evidence,completion:f.completion||'all',page:0,selected:null});save();rerender()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-starter-select],[data-starter-page],[data-starter-full],[data-starter-breed]');if(!b)return;const u=prefs();if(b.dataset.starterBreed!==undefined){const x=index().get(Number(b.dataset.starterBreed)),g=V5BreedingAbilityReference.goal(x?.imported,b.dataset.breedAbility);if(!g)return;V().drafts.breed={...(V().drafts.breed||{}),species:x.name,ability:g.name};V().drafts.starterAbilityGoalV5={species:x.name,ability:g.name,kind:g.kind};save();go('Workshop','Breeding');return}if(b.dataset.starterFull!==undefined){const id=Number(b.dataset.starterFull);if(![...index().values()].some(x=>x.imported?.id===id))return;Object.assign(V().ui.referenceV5??={}, {kind:'species',q:'',page:0,filter:'all',selected:id,spFilter:'all',spQuery:''});save();go('Adventure','Linked reference');return}if(b.dataset.starterSelect!==undefined){const id=Number(b.dataset.starterSelect);if(!index().has(id))return;u.selected=id;save();rerender();document.querySelector('#starter-dex-detail')?.scrollIntoView({block:'start'})}else{u.page=Math.max(0,Number(b.dataset.starterPage)||0);save();rerender()}});
moduleTabs.Adventure.push('Find Pokémon');renderers['Find Pokémon']=panel;
const original=renderers['Official Dex'];renderers['Official Dex']=()=>card('New trainer?','<p>Search every national Pokémon without importing data or seeing it in game.</p>'+btn('go','Find Pokémon and locations','Adventure|Find Pokémon','primary'))+original();
const breedingOriginal=renderers.Breeding;renderers.Breeding=()=>{const g=V().drafts.starterAbilityGoalV5,f=V().drafts.breed;if(!g||g.species!==f?.species||g.ability!==f?.ability)return breedingOriginal();return card('Selected Pokédex ability goal','<p>'+esc(g.species+' · '+g.ability)+'</p><p>'+esc(g.kind==='ordinary'?'Review active ability in daycare and ability-switch options.':'Hidden or unresolved ability slot: check unlock and inheritance separately. The advanced optimizer supports non-Alpha HA access with individually approved parents. Review the target and daycare preview; do not select Alpha just for HA.')+'</p><p>This is a reference goal, not a guaranteed breeding result.</p>')+breedingOriginal()};
v5ReadPanels.add('Find Pokémon');rerender();
})();