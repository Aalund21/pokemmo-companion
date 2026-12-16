/* Compact, source-only Routes & areas. Existing detailed tools keep their original routes. */
(()=>{
'use strict';
const clean=v=>String(v??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const natural=new Intl.Collator('en',{numeric:true,sensitivity:'base'});
const routeName=q=>q.replace(/^r(?:oute)?\s*(\d+)$/,'route $1').replace(/^(\d+)$/,'route $1');
function areaSearch(index,raw='',region=''){
 const words=clean(raw).split(' ').filter(Boolean),regions=['kanto','johto','hoenn','sinnoh','unova'];
 const first=regions.includes(words[0])?words.shift():null,last=regions.includes(words.at(-1))?words.pop():null;
 if(first&&last&&first!==last)return [];
 const namedRegion=first||last;
 if(namedRegion&&region&&clean(region)!==namedRegion)return [];
 const term=routeName(words.join(' '));
 return index.flatMap(x=>{
  if(region&&x.area.region!==region||namedRegion&&clean(x.area.region)!==namedRegion)return [];
  const rank=!term?1:x.name===term?0:x.name.startsWith(term)?1:x.name.includes(term)?2:-1;
  return rank<0?[]:[{area:x.area,rank}];
 }).sort((a,b)=>a.rank-b.rank||natural.compare(a.area.name,b.area.name)||natural.compare(a.area.region,b.area.region)||natural.compare(a.area.id,b.area.id));
}
const makeIndex=areas=>areas.map(area=>({area,name:clean(area.name)}));
function trainerSearch(trainers,raw='',floor='',status='all',classification='all'){
 const words=clean(raw).split(' ').filter(Boolean);
 return trainers.filter(t=>(!floor||t.floor===floor)&&words.every(w=>clean(t.name).includes(w))&&
 (status==='all'||status==='remaining'&&t.done!==true||status==='done'&&t.done===true)&&(classification==='all'||t.classification===classification));
}
function itemSearch(rows,raw='',status='all',classification='all',floor=''){
 const words=clean(raw).split(' ').filter(Boolean);
 return rows.filter(({item,done,excluded,conflict,classification:kind})=>(!floor||item.floor===floor)&&words.every(w=>clean([item.name,item.location,item.floor,item.kind].filter(Boolean).join(' ')).includes(w))&&
 (status==='all'||status==='remaining'&&!done&&!excluded&&!conflict||status==='done'&&done&&!conflict||status==='review'&&(conflict||excluded))&&(classification==='all'||kind===classification));
}
function encounterSummary(e,tags=[]){
 const min=Number.isInteger(e.levelMin)?e.levelMin:null,max=Number.isInteger(e.levelMax)?e.levelMax:null;
 const level=min!==null&&max!==null?'Lv '+min+(min===max?'':'–'+max):min!==null?'Min Lv '+min:max!==null?'Max Lv '+max:'Level unknown';
 const rates=(e.rarity||[]).flatMap((v,i)=>typeof v==='string'&&/^\s*\d+(?:\.\d+)?%\s*$/.test(v)&&parseFloat(v)<=100?[['Morning','Day','Night'][i]+' '+v]:[]);
 const conditions=(e.conditions||[]).filter(c=>['string','number','boolean'].includes(typeof c.value)&&c.value!==false&&c.value!==0&&String(c.value).trim()).map(c=>String(c.key).replace(/_/g,' ')+': '+c.value);
 return [e.method||'Method unknown',level,e.location,e.hordes?.length?'Hordes ×'+e.hordes.join(' / ×'):'',tags.includes('season')?e.season:'',...rates,...conditions,e.source].filter(Boolean).join(' · ');
}
function areaConnections(graph,id){
 return {out:graph.edges.filter(e=>e.from===id),incoming:graph.edges.filter(e=>e.to===id&&e.from!==id)};
}
function accessLabel(e){
 return e.requires===null?'Field requirements unknown':e.requires.length?'Listed: '+e.requires.join(' + '):'No field move listed';
}
function npcSearch(rows,raw=''){
 const words=clean(raw).split(' ').filter(Boolean);
 return rows.filter(n=>words.every(w=>clean([n.name,n.kind,n.location,n.role,...(n.linked||[]).map(i=>i.name)].filter(Boolean).join(' ')).includes(w)));
}
function progressRows(t){
 return [{kind:'trainers',label:'Trainers',done:t.trainersDone,total:t.trainers},{kind:'items',label:'One-time item objectives',done:t.itemObjectivesDone,total:t.itemObjectives},{kind:'repeatable',label:'Repeatable items marked at least once',done:t.repeatableCollected,total:t.repeatable}];
}
function pendingRunRows(rows){
 const skip=new Set(['done','alternative-excluded','skipped-optional','repeatable','deferred','choice-pending']);
 const priority=x=>x.required?0:x.state==='classification-review'||x.state==='identity-review'?1:2;
 return rows.filter(x=>!skip.has(x.state)).sort((a,b)=>priority(a)-priority(b));
}
function blockedNotes(rows,key,nameFor){
 return [...new Set(rows.filter(x=>x.key===key).map(x=>[x.reason,...(x.requires||[]).map(nameFor)].filter(Boolean).join(' · ')))];
}
// Advisory summary of the existing run gates; never marks an objective or authorizes travel.
function exitRunSummary(review,exitBlock=''){
 const pending=review.pending,required=review.required.length+review.review.filter(x=>x.required).length;
 const groups=[['Required outstanding',required],['Other selected',review.selected.length],['Needs review',review.review.length],['Encounter requirements',review.encounters.length],['Return later',review.deferred.length],['Explicit exceptions',review.exceptions.length],['Future visits',review.future.length]];
 return {groups:groups.filter(([,n])=>n>0),notice:exitBlock|| (review.coverageUnknown?'Encounter coverage or gate needs review.':pending?'Listed objectives remain unresolved.':'No current listed blockers in this review.'),pending,coverageUnknown:review.coverageUnknown};
}
function exitRunReviewMarkup(review,exitBlock,escape){
 const q=exitRunSummary(review,exitBlock);
 return '<div class="ab-list" data-ab-exit-run-review><b>Before leaving · active playthrough</b><p>'+escape(q.notice)+'</p>'+
 q.groups.map(([label,n])=>'<small>'+escape(label)+': '+n+'</small>').join('')+
 '<small>Advisory only. Future visits, return-later stops and exceptions are not completed objectives. This is not proof of passage or permission to leave.</small></div>';
}
function exitReviewLabel(rows){
 const missing=rows.filter(x=>!x.available);
 if(!rows.length)return 'No additional requirement listed; passage unverified';
 if(missing.length)return missing.map(x=>x.requirement+': '+x.reason).join(' · ');
 return 'Listed access requirements met; passage unverified';
}
// These classifications reflect existing reviewed route notes, not fresh game observations.
const noWildAreaIds=new Set(['sinnoh:snowpoint-city','kanto:underground-route-5-6','kanto:underground-route-7-8','sinnoh:amity-square','johto:frontier-access','johto:bellchime-trail','sinnoh:verity-lakefront','johto:moomoo-farm','johto:battle-frontier','sinnoh:pokemon-mansion','kanto:six-island','kanto:seven-island','johto:embedded-tower','johto:goldenrod-city','sinnoh:sandgem-town']);
// Explicit no-encounter entries in the PokeMMO forum guide (last edited May 2025).
const forumNoWildIds=new Set(['kanto:rocket-game-corner','kanto:saffron-city','kanto:rocket-warehouse','hoenn:fallarbor-town','hoenn:mt-chimney','hoenn:lavaridge-town','sinnoh:hearthome-city','sinnoh:solaceon-town','sinnoh:veilstone-city','sinnoh:fight-area','sinnoh:survival-area','unova:shopping-mall-nine','unova:opelucid-city','kanto:pewter-city','sinnoh:jubilife-city','unova:accumula-town','unova:nacrene-city','unova:nimbasa-city','unova:mistralton-city','unova:lacunosa-town','kanto:lavender-town','sinnoh:oreburgh-city','unova:nuvema-town','unova:castelia-city','hoenn:oldale-town','johto:glitter-lighthouse']);
const forumEncounterSource='https://forums.pokemmo.com/index.php?/topic/145374-pokemon-encounter-index-for-pokemmo/';
const specialAreaIds=new Set(['unova:n-s-castle','sinnoh:hallowed-tower','sinnoh:distortion-world','sinnoh:spear-pillar']);
const scopedSpecialAreas=new Map([
 ["unova:n-s-castle","Official support identifies Zekrom as a required storyline catch after the Unova Elite Four. Historical guide describes temporary use for N and Ghetsis, not permanent ownership."],
 ["sinnoh:hallowed-tower","Historical PokeMMO encounter guide describes a Spiritomb gift using an Odd Keystone. Current gift limits and requirements need verification; do not treat this as a repeatable wild pool."],
 ["sinnoh:distortion-world","PokeMMO guides describe a Giratina storyline boss battle, not a catchable Giratina encounter. This does not establish availability of Giratina through other systems."],
 ["sinnoh:spear-pillar","A 2026 Halloween guide reports a seasonal wisp here. This is event-specific evidence, not an active sighting or permanent wild pool."],
 ['hoenn:fortree-city','Historical guide reports one Kecleon interaction requiring the Devon Scope. Current battle and capture availability are unverified.'],
 ['sinnoh:floaroma-meadow','Historical guide reports Honey Tree encounters only; individual tree rates and current ordinary wild encounters remain unverified. See the regional Honey Tree encounter reference.'],
 ['kanto:silph-co','Historical guide reports a one-time Lapras gift after the rival battle, not a normal wild encounter. Current gift availability remains unverified.'],
 ['hoenn:littleroot-town','Area reference reports a starter Pokémon gift from Professor Birch. This is not a wild encounter pool; current gift details are unverified.'],
 ['hoenn:weather-institute','A historical PokeMMO player report describes a Castform gift at the institute. Current gift and ordinary wild encounter availability are unverified.']
]);
const unavailableAreaIds=new Set(['sinnoh:pal-park','hoenn:trainer-hill','sinnoh:battle-frontier','unova:poke-transfer-lab']);
const gapUnavailableNotes=new Map([
 ['hoenn:trainer-hill','A 2026 community report describes Trainer Hill as blocked and unplayable. Current facility access and wild encounters remain unverified.'],
 ['sinnoh:battle-frontier','Community reports describe the Sinnoh Battle Frontier facilities as unimplemented; an introductory battle outside is reported separately. Current access and wild encounters remain unverified.'],
 ['unova:poke-transfer-lab','A historical PokeMMO guide reports the transfer feature as unimplemented. Current building access and wild encounters remain unverified.']
]);
function encounterGapStatus(r,q){
 if(q.pokemon.some(p=>p.rows?.length))return 'listed';
 if(noWildAreaIds.has(r.id)||forumNoWildIds.has(r.id))return 'source-no-wild';
 if(specialAreaIds.has(r.id)||scopedSpecialAreas.has(r.id))return 'story-or-special-review';
 if(unavailableAreaIds.has(r.id))return 'source-unavailable';
 return 'unverified';
}
const encounterGapText={
 'source-no-wild':'Reviewed area source lists no wild encounters. Current game availability is not independently verified.',
 'story-or-special-review':'Story or special encounter availability needs separate review; no ordinary wild pool established here.',
 'source-unavailable':'Reviewed area source describes the feature as unavailable; current implementation needs verification.',
 unverified:'No encounter references loaded for this area. Missing references do not establish that no Pokémon appear here.'
};
const gapSourceOverrides=new Map([
 ["unova:n-s-castle","https://support.pokemmo.com/knowledgebase/article/catching-zekrom"],
 ["sinnoh:hallowed-tower","https://forums.pokemmo.com/index.php?/topic/145374-pokemon-encounter-index-for-pokemmo/"],
 ["sinnoh:distortion-world","https://forums.pokemmo.com/index.php?%2Ftopic%2F81062-legendary-pokemon-guide%2F=&comment=1607268&do=findComment"],
 ["sinnoh:spear-pillar","https://forums.pokemmo.com/index.php?%2Ftopic%2F201256-halloween-2026-the-ultimate-halloween-event-guide%2F=&comment=2249711&do=findComment"],
 ['sinnoh:sandgem-town','https://pokemmo.shoutwiki.com/wiki/Sandgem_Town'],
 ['hoenn:littleroot-town','https://pokemmo.shoutwiki.com/wiki/Littleroot_Town'],
 ['hoenn:weather-institute','https://www.reddit.com/r/pokemmo/comments/1h69to6/'],
 ['sinnoh:spring-path','https://mmobreeder.com/locations/sinnoh-sendoff-spring'],
 ['unova:anville-town','https://www.pikammo.fr/Pokemmo/en/locations/anville-town'],
 ['hoenn:trainer-hill','https://www.reddit.com/r/pokemmo/comments/1tyfpjc/future_plans_for_pokemmo/'],
 ['sinnoh:battle-frontier','https://forums.pokemmo.com/index.php?/topic/200845-lets-upgrade-the-battle-frontier/'],
 ['unova:poke-transfer-lab','https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&comment=1631132&do=findComment'],
 ['unova:black-city','https://forums.pokemmo.com/index.php?/topic/200650-bw-and-b2w2-accurate-layout/&comment=2244377&do=findComment']
]);
const gapUnverifiedNotes=new Map([
 ["hoenn:mauville-city","Reviewed city records describe the gym and item interactions, not a wild pool. New Mauville is a separate location approached via Route 110 water."],
 ["hoenn:verdanturf-town","The reviewed source is a TM Charm acquisition reference, not an encounter table. The town reference was inaccessible; encounter coverage remains unknown."],
 ["johto:global-terminal","The area source describes three floors only. Current functionality, access and encounters are unverified."],
 ["johto:goldenrod-radio-tower","The reviewed source describes floor layouts and storyline trainer battles, not an ordinary wild encounter table. Do not count trainer teams as wild Pokémon."],
 ["johto:goldenrod-tunnel","The reviewed area records describe trainer battles, item pickups and NPC services. None establishes a wild encounter pool or its absence."],
 ["johto:indigo-plateau","The area records describe Johto Elite Four and Champion battles; their teams are not wild encounters. Keep this separate from the Kanto location."],
 ["kanto:indigo-plateau","The area records describe Kanto Elite Four and rival battles; their teams are not wild encounters. Keep this separate from the Johto location."],
 ["sinnoh:floaroma-town","The town source was only partially accessible. Floaroma Meadow and its Honey Tree references are separate; do not assign those encounters to the town."],
 ["unova:pokemon-league","The reviewed area records describe Elite Four and Champion battles. N's Castle is a separate storyline location; no ordinary wild pool is established here."],
 ["unova:skyarrow-bridge","The reviewed area records describe a story access gate and an item interaction, not wild encounters. Current encounter availability is unverified."],
 ["unova:tubeline-bridge","The reviewed area records describe trainer battles and a possible scheduled biker event, not a wild pool. Current event and encounter availability are unverified."],
 ['sinnoh:spring-path','Sendoff Spring is a separately named encounter location reached via Spring Path. The path itself has no confirmed encounter table; do not transfer the spring’s rates here.'],
 ['unova:anville-town','The area reference lists items but no encounter table. This is not proof of absence.'],
 ['unova:black-city','Older reports describe the area as inaccessible; a newer player discussion describes Black City as part of the current layout. Neither establishes current access or an ordinary encounter pool.']
]);
function encounterGapSource(r){return gapSourceOverrides.get(r.id)??(forumNoWildIds.has(r.id)||scopedSpecialAreas.has(r.id)?forumEncounterSource:r.source?.url);}
function encounterGapMessage(r,q){const status=encounterGapStatus(r,q);return status==='story-or-special-review'&&scopedSpecialAreas.has(r.id)?scopedSpecialAreas.get(r.id):status==='unverified'&&gapUnverifiedNotes.has(r.id)?gapUnverifiedNotes.get(r.id):status==='source-unavailable'&&gapUnavailableNotes.has(r.id)?gapUnavailableNotes.get(r.id):encounterGapText[status]||encounterGapText.unverified;}
function encounterGapNotice(r,q,escapeHtml,link){
 if(encounterGapStatus(r,q)==='listed')return '';
 const source=encounterGapSource(r);
 return '<p>'+escapeHtml(encounterGapMessage(r,q))+'</p>'+(source?'<p>'+link(source,'Encounter review source')+'</p>':'');
}
function encounterCoverage(q){
 const rows=q.pokemon.flatMap(x=>x.rows||[]);
 return {species:q.pokemon.length,records:rows.length,imported:q.imported===true,referenceSpecies:q.pokemon.filter(x=>x.referenceOnly===true).length,unknownIdentity:q.pokemon.filter(x=>x.id===null&&!x.referenceOnly).length,unknownMethod:rows.filter(x=>!x.method).length,unknownLevel:rows.filter(x=>!Number.isInteger(x.levelMin)||!Number.isInteger(x.levelMax)).length};
}
function areaBrowseRoutes(routes,L,kantoSnapshot){return [...routes,
 ...L.publicReferenceAreas(routes,'Kanto',kantoSnapshot),
 ...L.publicReferenceAreas(routes,'Unova',{areas:['Guidance Chamber'],source:'https://www.pikammo.fr/Pokemmo/en/locations/guidance-chamber'}),
 ...L.publicReferenceAreas(routes,'Unova',{areas:['Trial Chamber'],source:'https://www.pikammo.fr/Pokemmo/en/locations/trial-chamber'}),
 ...L.publicReferenceAreas(routes,'Sinnoh',{areas:['Honey Tree'],source:'https://pikammo.fr/Pokemmo/en/locations/arbre-a-miel'})
 ];}
// Read-only puzzle guidance stays in the selected area. Historical sources never unlock game access.
function areaPuzzleGuideMarkup(r,checks,regions,R,E){
 if(!r||r.referenceOnly||!R||!E||!R.reference(r.id))return '';
 const progress=R.profileProgress(r.id,checks,regions);
 const reference=R.render(r.id,progress),evidence=E.renderGuide(r);
 return '<details data-ab-puzzle-guide><summary>Gym &amp; dungeon puzzle guide</summary><p>Source-listed guidance and reviewed observations only. Current-patch layout and exact paths may need verification. Reading marks do not record game progress.</p>'+reference+evidence+'</details>';
}
// Use only currently selected run objectives with explicit puzzle bindings, never infer ordering.
function runPuzzleTarget(r,row,blocked,P){
 if(!r||r.referenceOnly||!row||row.wanted!==true||!['selected','access-review'].includes(row.state)||blocked?.has(row.key)||!P)return null;
 let k;try{k=JSON.parse(row.key)}catch{return null}
 if(!Array.isArray(k)||k.length!==3||k[0]!==r.id||typeof k[2]!=='string'||!['items','trainers'].includes(k[1])||row.kind!==k[1])return null;
 const id=(k[1]==='items'?'item:':'trainer:')+k[2];
 return P.hasSourceBinding(r,id)?id:null;
}
function runPuzzleMarkup(r,row,c,P,context){
 const id=runPuzzleTarget(r,row,c.blocked,P);
 if(!id)return '';
 const q=P.plan(r,id,c.ctx.checks,context);
 if(!q||q.status!=='source-checkpoints'||['recorded-complete','alternative-recorded','conflicting-choice','previously-collected-repeatable'].includes(q.targetStatus))return '';
 return '<section data-ab-run-puzzle-result aria-label="Puzzle objective guidance"><p><b>Selected playthrough objective — reference only</b></p><p>Not a verified walking route or a recommendation to do this objective before other required steps.</p>'+P.renderPlan(q,false)+'</section>';
}
function areaOrientationMarkup(view){
 const text=view==='search'?'Choose a region and area to open its map, trainers, Pokémon, items and exits.':view==='area'?'Map Overview opens the map for this area. Return to area reference keeps your selected section and filters.':'';
 return text?'<p class="ab-sub" data-ab-orientation="'+view+'">'+text+'</p>':'';
}
if(typeof module==='object'&&module.exports){module.exports={areaOrientationMarkup,runPuzzleTarget,runPuzzleMarkup,areaPuzzleGuideMarkup,encounterGapStatus,encounterGapSource,encounterGapMessage,encounterGapNotice,areaBrowseRoutes,areaSearch,makeIndex,trainerSearch,itemSearch,encounterSummary,areaConnections,accessLabel,npcSearch,progressRows,pendingRunRows,blockedNotes,exitReviewLabel,encounterCoverage,exitRunSummary,exitRunReviewMarkup};return;}
const A=V5RouteTools, route='Area browser', rs=V5Routes, browseRoutes=areaBrowseRoutes(rs,V5Locations,typeof V5KantoEncounterSnapshot==='undefined'?null:V5KantoEncounterSnapshot), byId=new Map(browseRoutes.map(r=>[r.id,r])), index=makeIndex(browseRoutes);
const allRegions=[...new Set(rs.map(r=>r.region))], pageSize=20,mapPageSize=6;
const searchLimit=(u,embedded)=>embedded?(Number.isSafeInteger(u.mapLimit)&&u.mapLimit>=mapPageSize?u.mapLimit:mapPageSize):(u.limit||pageSize);
const pstate=()=>V().ui.compactAreasV5??={view:'search',id:'',term:'',region:'',limit:pageSize};
const title=t=>'<h2 tabindex="-1" data-ab-title>'+esc(t)+'</h2>';
const cmd=(action,label,val='',klass='')=>'<button type="button" class="'+esc(klass)+'" data-ab-action="'+esc(action)+'" data-ab-value="'+esc(val)+'">'+label+'</button>';
const back=(to,label)=>cmd(to,'<span aria-hidden="true">‹</span> '+esc(label),'','ab-back');
const row=(label,note,action,val,extra='')=>'<button type="button" class="ab-row '+extra+'" data-ab-action="'+esc(action)+'" data-ab-value="'+esc(val)+'"><span><b>'+esc(label)+'</b><small>'+esc(note)+'</small></span><span aria-hidden="true">›</span></button>';
const opt=(v,name,current)=>'<option value="'+esc(v)+'"'+(v===current?' selected':'')+'>'+esc(name)+'</option>';
const levels=s=>Number.isInteger(s.level)?'Lv '+s.level:s.levelRange?'Lv '+s.levelRange.min+'–'+s.levelRange.max:'Lv unknown';
const gym=t=>/^gym leader\b/i.test(t.name)||!!t.gymActivityId;
const shortName=t=>t.name.replace(/^Gym Leader\s+/i,'');
const sectionNote=t=>[t.location,t.rematchListed?'Rematches listed':''].filter(Boolean).join(' · ')||'Trainer reference';
let builtInIds,builtInKinds;
function builtInAreas(){
 if(!builtInIds){
  builtInKinds=new Map();
  if(typeof V5BuiltInAreaMaps!=='undefined')for(const r of browseRoutes){if(r.referenceOnly)continue;const kind=V5BuiltInAreaMaps.referenceKind(r.id,V5Atlas,r);if(kind)builtInKinds.set(r.id,kind);}
  builtInIds=new Set([...builtInKinds].filter(([,kind])=>kind==='diagram').map(([id])=>id));
 }
 return builtInIds;
}
function builtInKind(id){builtInAreas();return builtInKinds.get(id);}
function mapCoverageText(routes,built,region=''){
 const rows=routes.filter(r=>!r.referenceOnly&&(!region||r.region===region));
 const diagrams=rows.filter(r=>built.has(r.id)).length,sections=rows.filter(r=>builtInKind(r.id)==='section').length,refs=rows.filter(r=>r.map?.status==='external-reference-only'&&typeof r.map.url==='string'&&r.map.url.trim()).length;
 return (region||'All regions')+' catalog: '+diagrams+' of '+rows.length+' areas have built-in diagrams · '+sections+' section-only references · '+refs+' external source references.';
}
function areaSearchRow(r,extra='',diagramOnly=false,embedded=false){
 const built=builtInAreas().has(r.id),direct=built&&diagramOnly,section=embedded&&builtInKind(r.id)==='section';
 const main=row(r.name,r.region+(r.referenceOnly?' · Encounter reference':built?' · Built-in diagram':builtInKind(r.id)==='section'?' · Section reference (no diagram)':''),'open',r.id,extra);
 if(r.referenceOnly)return main;
 return '<div class="ab-search-entry">'+main+'<button type="button" class="ab-search-map" data-ab-action="search-map" data-ab-value="'+esc(r.id)+'" aria-label="'+esc((section?'Open sections: ':direct?'Open diagram: ':'Open map: ')+r.name+', '+r.region)+'">'+(section?'Sections':direct?'Diagram':'Map')+'</button></div>';
}
function searchResults(u,embedded=false){
 const out=[],onlyBuilt=embedded&&u.mapBuiltOnly===true,eligible=r=>!onlyBuilt||builtInAreas().has(r.id);
 const coverage=embedded?'<p class="ab-sub" data-map-catalog-coverage>'+esc(mapCoverageText(rs,builtInAreas(),u.region))+'</p>':'';
 let recent=[];
 if(!u.term&&Array.isArray(u.recent)&&u.recent.length){
  recent=u.recent.map(id=>byId.get(id)).filter(r=>r&&(!u.region||r.region===u.region)&&eligible(r));
  if(recent.length)out.push('<h3>Recent areas</h3>'+recent.map(r=>areaSearchRow(r,'',onlyBuilt,embedded)).join(''));
 }
 if(embedded&&!u.term&&!u.region&&!onlyBuilt)return coverage+(out.join('')||'')+'<p>Type an area name or choose a region to see matching maps.</p>';
 const rows=areaSearch(index,u.term,u.region).filter(x=>eligible(x.area)),remaining=rows.filter(x=>!recent.includes(x.area)),show=remaining.slice(0,embedded?Math.max(0,searchLimit(u,true)-recent.length):searchLimit(u,false));
 for(const [rank,label] of [[0,'Exact matches'],[1,'Matches'],[2,'Also matches']]){
  const list=show.filter(x=>x.rank===rank);
  if(list.length)out.push('<h3>'+(!u.term?'Areas':label)+'</h3>'+list.map(x=>areaSearchRow(x.area,rank===0?'ab-exact':'',onlyBuilt,embedded)).join(''));
 }
 return coverage+'<small role="status">'+(embedded&&show.length<remaining.length?'Showing '+(show.length+recent.length)+' of ':'')+rows.length+' area'+(rows.length===1?'':'s')+'</small>'+
  (out.join('')||(onlyBuilt?'<p>No built-in diagrams match. Clear the diagram filter to see other area references.</p>':'<p>No areas match. Try a shorter name or another region.</p>'))+
  (show.length<remaining.length?cmd('more','Show more areas'):'');
}
function searchScreen(u){
 const r=byId.get(u.id);
 return (r?back('area',r.name):'')+title('Find an area')+areaOrientationMarkup('search')+searchControls(u);
}
function searchControls(u,embedded=false){
 return '<div class="ab-query"><label for="ab-search">Name or route number</label><input id="ab-search" type="search" autocomplete="off" maxlength="100" placeholder="e.g. Johto Route 30 or Pewter" value="'+esc(u.term)+'"><label for="ab-region">Region</label><select id="ab-region">'+opt('','All regions',u.region)+allRegions.map(r=>opt(r,r,u.region)).join('')+'</select>'+(embedded?'<label class="ab-diagram-filter"><input type="checkbox" id="ab-built-only" '+(u.mapBuiltOnly===true?'checked':'')+'>Built-in diagrams only ('+builtInAreas().size+')</label><small>Partial evidence diagrams, not complete walkable maps.</small><button type="button" data-ab-action="clear-search"'+(!u.term&&!u.region&&u.mapBuiltOnly!==true?' disabled':'')+'>Clear filters</button>':'')+'</div><div data-ab-results>'+searchResults(u,embedded)+'</div>';
}
const tabs=[['trainers','Trainers'],['pokemon','Pokémon'],['items','Items & gifts'],['npcs','NPCs'],['exits','Exits & access'],['coverage','Reference review']];
let graph, assignCache, publicAreaCache, storyGateIndex, evidenceRows;
const objectiveOptions=[['all','All classifications'],['required','Story required'],['optional','Optional'],['unknown','Needs review']];
const objectiveRecords=()=>V().drafts.challengeV5?.run?.classifications||[];
function objectiveTag(r,kind,x,records){return V5Challenge.objectiveClass(r,kind,x,records)}
const classLabel=c=>({required:'Story required',optional:'Optional',unknown:'Requirement unknown'})[c]||'Requirement unknown';
const objectiveFilter=(kind,value)=>'<label for="ab-'+kind+'-classification">Story requirement</label><select id="ab-'+kind+'-classification">'+objectiveOptions.map(([v,l])=>opt(v,l,value||'all')).join('')+'</select>';
const trainerStatusOptions=[['all','All trainers'],['remaining','Not completed'],['done','Completed']];
function trainerResults(r,u){
 const checks=V().routeChecksV5||{},records=objectiveRecords(),all=(r.trainers||[]).map(t=>({...t,done:A.completion(r,'trainers',t,checks).done,classification:objectiveTag(r,'trainers',t,records)})),
  trainers=trainerSearch(all,u.trainerQuery,u.trainerFloor,u.trainerStatus||'all',u.trainerClass||'all'),g=trainers.filter(gym),others=trainers.filter(t=>!gym(t)),done=all.filter(t=>t.done).length;
 const entry=t=>'<div class="ab-trainer-entry">'+row(gym(t)?shortName(t):t.name,sectionNote(t)+' · '+classLabel(t.classification),'trainer',t.id,(gym(t)?'ab-exact ':'')+'ab-class-'+t.classification)+
  '<button type="button" class="ab-trainer-progress '+(t.done?'ab-collected':'')+'" data-ab-trainer-progress="'+esc(t.id)+'" aria-label="'+esc((t.done?'Undo completion: ':'Mark completed: ')+t.name)+'">'+(t.done?'✓ Done · Undo':'Mark done')+'</button></div>';
 return '<small role="status" data-ab-trainer-count>'+trainers.length+' of '+all.length+' listed trainers · '+done+' completed · '+(all.length-done)+' remaining</small>'+
  (g.length?'<h3>Gym leaders</h3>'+g.map(entry).join(''):'')+
  (others.length?'<h3>Trainers</h3>'+others.map(entry).join(''):!g.length?'<p>No trainers match.</p>':'')+
  '<small>Manual area checklist; completion does not start rematch timers or identify the current battle rotation.</small>';
}
function rewardPrerequisites(r,i,checks){
 const rows=A.npcRewardPrerequisites(rs,r.id,i.id,checks);
 if(!rows.length)return '';
 return '<details data-ab-reward-prereqs><summary>Gift prerequisites ('+rows.length+')</summary>'+
 rows.map(x=>'<div class="ab-reward-link"><b>'+esc(x.name)+'</b><small>'+esc([x.region,x.area,x.reason,x.status].filter(Boolean).join(' · '))+'</small>'+cmd('prerequisite','Open prerequisite',JSON.stringify([i.id,x.key]))+'</div>').join('')+
 '<small>Checklist status does not establish possession, story eligibility or redemption.</small></details>';
}
function npcResults(r,u){
 const all=A.npcInteractionCards(r,V().routeChecksV5||{}),rows=npcSearch(all,u.npcQuery);
 return '<small role="status">'+rows.length+' of '+all.length+' listed interactions</small>'+
 (rows.map(n=>'<details class="ab-list" data-ab-npc><summary><b>'+esc(n.name)+'</b><small>'+esc([n.kind,n.location].filter(Boolean).join(' · '))+'</small></summary>'+
 '<p>'+esc(n.role||'No interaction detail recorded')+'</p><small>'+esc(n.verification)+'</small>'+
 (n.derived?'<small>Item-derived lead; individual NPC identity not verified.</small>':'')+
 (n.source?L(n.source,'Source'):'')+
 n.linked.map(i=>'<div class="ab-reward-link"><b>'+esc(i.name)+'</b><small>'+esc([i.location,i.status,'Field access: '+i.fieldRequirements].filter(Boolean).join(' · '))+'</small>'+cmd('npc-item','Open collectible',JSON.stringify([n.id,i.id]))+'</div>').join('')+
 (n.unresolved.length?'<small>Unresolved item references: '+esc(n.unresolved.join(', '))+'</small>':'')+'</details>').join('')||'<p>No NPC interactions match.</p>')+
 '<small>Listed interactions are references, not automatic story unlocks or confirmed map positions.</small>';
}
function itemResults(r,u){
 const checks=V().routeChecksV5||{},records=objectiveRecords(),all=(r.items||[]).map(item=>({item,...A.completion(r,'items',item,checks),classification:objectiveTag(r,'items',item,records)})),rows=itemSearch(all,u.itemQuery,u.itemStatus||'all',u.itemClass||'all',u.itemFloor||'');
 return '<small role="status">'+rows.length+' of '+all.length+' listed items & gifts</small>'+
 (rows.map(({item:i,done,excluded,conflict,repeatable,classification})=>{
  const status=conflict?'Review conflicting choices':excluded?'Other choice selected':done?(repeatable?'Collected at least once':'Collected'):'Not marked collected';
  return '<div class="ab-list ab-class-'+classification+'" data-ab-item-row><b>'+esc(i.name)+'</b><small>'+esc([i.location,i.floor,i.kind,classLabel(classification)].filter(Boolean).join(' · '))+'</small>'+
  '<div class="ab-item-progress"><small class="'+(done&&!conflict?'ab-collected':'')+'">'+esc(status)+'</small><button type="button" data-ab-item="'+esc(i.id)+'" aria-label="'+esc((done?'Undo collection: ':'Mark collected: ')+i.name)+'" '+(!done&&(excluded||conflict)?'disabled':'')+'>'+ (done?'Undo':'Mark collected')+'</button></div>'+rewardPrerequisites(r,i,checks)+'</div>';
 }).join('')||'<p>No items match.</p>')+'<small>These are your checklist flags, not automatic pickup detection or repeatable-item cooldowns.</small>';
}
const dexOptions=[['all','All Pokémon'],['missing','Missing OT'],['unseen','Unseen'],['ot','OT caught'],['unknown','Identity unresolved'],['reference','Public reference · OT not assessed']];
const conditionOptions=[['all','Any condition'],['horde','Hordes'],['lure','Lure'],['season','Seasonal'],['weather','Weather'],['time','Time'],['special','Special event']];
const hordeOptions=[['all','All encounters'],['any','Hordes only'],['3','3× hordes'],['5','5× hordes']];
function encounterData(r){
 const species=v5Data('species'),links=V().drafts.areaEncounterLinksV5||[],signature=JSON.stringify([state.current,links]);
 if(!assignCache||assignCache.species!==species||assignCache.signature!==signature)assignCache={species,signature,assigned:V5Locations.encounterAssignments(rs,species,links)};
 return V5Locations.areaCollection(r,species,p().dex||{},V().routeChecksV5||{},A,assignCache.assigned);
}
// Keep the public display index separate from challenge/route completion evidence.
function displayEncounterData(r){
 const species=v5Data('species');
 if(!publicAreaCache||publicAreaCache.species!==species){
  const dexIndex=V5StarterDex.build(names,species||[],rs);
  publicAreaCache={species,reference:V5Locations.publicAreaEncounterIndex(browseRoutes,dexIndex,V5StarterDex),displayAssignments:V5Locations.encounterAssignments(browseRoutes,species)};
 }
 const q=r.referenceOnly?V5Locations.areaCollection(r,species,p().dex||{},V().routeChecksV5||{},A,publicAreaCache.displayAssignments):encounterData(r);
 return V5Locations.mergePublicAreaReferences(q,r,publicAreaCache.reference);
}
function encounterMethods(q){return [...new Set(q.pokemon.flatMap(x=>x.rows.map(e=>e.method).filter(Boolean)))].sort(natural.compare)}
function encounterResults(r,u,q=displayEncounterData(r)){
 const rows=V5Locations.filterAreaCollection(q,{query:u.encounterQuery||'',method:u.encounterMethod||'',dex:u.encounterDex||'all',condition:u.encounterCondition||'all',horde:u.encounterHorde||'all'}).pokemon;
 const status=x=>x.referenceOnly?'Public reference · OT not assessed':x.id===null?'Identity unresolved':x.ot?'OT caught':x.seen?'Seen · OT missing':'Not marked seen';
 return '<small role="status">'+rows.length+' of '+q.pokemon.length+' listed Pokémon · '+q.ot+' marked OT'+(q.referenceSpecies?' · '+q.referenceSpecies+' public reference species':'')+'</small>'+
 (rows.map(x=>'<div class="ab-list" data-ab-encounter-row>'+row(x.name,status(x),'dex',x.name)+
 '<details class="ab-encounter-details"><summary>Encounter details ('+x.rows.length+')</summary>'+x.rows.map(e=>'<small>'+esc(encounterSummary(e,V5Locations.encounterTags(e)))+(e.sources?.length?' · '+e.sources.map((url,i)=>L(url,'Source '+(i+1))).join(' · '):'')+'</small>').join('')+'</details></div>').join('')||'<p>No Pokémon match.</p>')+
 '<small>OT status is your existing Pokédex flag, not proof of catching in this area. Conditions are source-listed, not live encounter predictions.</small>';
}
function exitContext(){
 const rules=V().drafts.atlasRegionalAccessV5||{},checks=p().checks||{},snap=rules.enabled?V5TilePath.regionalAccess(rules.records||[],checks,rules.flyMaps||[]):{status:[]};
 return {strict:true,checks,character:state.current,storyReview:V().drafts.storyGateReviewV5,status:snap.status,unlocked:[],zones:V().drafts.pathGraphV5?.zones||[],references:V5HMReference.entries,fieldAbilities:V5TilePath.fieldAbilities};
}
function exitRequirements(e,ctx){
 const source=byId.get(e.from),target=byId.get(e.to);
 if(!source)return [];
 const from=V5PathGraph.key(source.region,source.name),to=V5PathGraph.key(target?.region||e.region,target?.name||e.name);
 const gates=storyGateIndex??=V5ProgressionGates.index(rs,[V5UnovaStoryGates,V5SinnohStoryGates,V5WesternStoryGates],V5PathGraph.key);
 const storyGate=gates.get(JSON.stringify([from,to,e.direction]));
 const records=(source.connections||[]).filter(c=>V5PathGraph.key(c.region||source.region,c.name)===to&&(c.direction||'Unknown')===e.direction);
 return V5RouteAlternatives.edgeRequirements({...e,requires:e.requires||[],requirementsUnknown:e.requires===null||!records.length||records.some(c=>c.requirementsUnknown===true)||!!storyGate,storyGate},source.region,ctx);
}
function areaReferenceReview(r){
 const audit=evidenceRows??=new Map(A.evidenceAudit(rs).rows.map(x=>[x.id,x])),a=audit.get(r.id),display=displayEncounterData(r),q=encounterCoverage(display),gap=encounterGapStatus(r,display);
 if(!a)return '<p>Area audit reference unavailable.</p>';
 const labels={trainers:'Trainer details',items:'Item details',connections:'Connection details',visual:'Map evidence',source:'Source metadata'};
 const records=(category)=>a.issues.filter(x=>x.category===category);
 const unresolved=assignCache.assigned.audit.rows.filter(x=>x.candidates.includes(r.id)&&!assignCache.assigned.byKey.has(x.key));
 const regionalUnmatched=assignCache.assigned.audit.rows.filter(x=>x.region===r.region&&!x.candidates.length).length;
 return '<h3>Reference coverage</h3><p data-ab-coverage-notice>Recorded gaps, not proof of missing in-game content or complete coverage.</p>'+
 '<small>'+esc(a.evidence+' · '+a.listed.trainers+' listed trainers · '+a.listed.items+' listed items · '+a.listed.connections+' listed connections')+'</small>'+
 (a.source?'<p>'+L(a.source,'Area source')+'</p>':'<p>Source link unavailable.</p>')+
 '<p>'+esc('Trainer coverage: '+a.coverage.trainers)+'</p><p>'+esc('Item coverage: '+a.coverage.items)+'</p>'+
 a.coverageFlags.map(x=>'<small>'+esc(x+' — verify the source before assuming absence.')+'</small>').join('')+
 Object.keys(labels).map(category=>{const rows=records(category);return '<details data-ab-coverage-kind="'+category+'"><summary>'+esc(labels[category]+' · '+rows.length+' flagged records')+'</summary>'+
 (rows.length?rows.map(x=>'<div class="ab-run-row"><b>'+esc(x.label)+'</b><small>'+esc(x.detail)+'</small>'+((category==='trainers'||category==='items')&&A.checkpoint([r],JSON.stringify([r.id,category,x.id]))?cmd('coverage-reference','Open reference',JSON.stringify([r.id,category,x.id])):'')+'</div>').join(''):'<p>No structured flags detected; completeness is not established.</p>')+'</details>'}).join('')+
 '<details data-ab-coverage-encounters><summary>Encounter reference review · '+q.species+' listed species</summary>'+
 '<p>'+esc(q.imported?'Imported encounter dataset available; imported and public reference rows are distinguished.':'No imported encounter dataset available; bundled area references only.')+'</p>'+
 '<p>'+esc(q.records+' encounter records · '+q.referenceSpecies+' public reference species · '+q.unknownIdentity+' unresolved species identities · '+q.unknownMethod+' missing methods · '+q.unknownLevel+' incomplete level ranges')+'</p>'+
 '<p>'+esc(unresolved.length+' unassigned location groups with this area as a candidate; '+regionalUnmatched+' unmatched location groups across this region (not necessarily this area).')+'</p>'+
 unresolved.slice(0,12).map(x=>'<small>'+esc((x.full||x.base)+' · '+x.status+' · '+x.rows+' records')+'</small>').join('')+
 encounterGapNotice(r,display,esc,L)+'<p>Missing encounter rows do not establish that no Pokémon appear here. Imported data remains local to this character.</p></details>'+
 '<p>'+cmd('advanced','Full area reference and evidence tools')+'</p>';
}
function areaRecords(r,kind,u){
 if(kind==='coverage')return areaReferenceReview(r);
 if(kind==='npcs')return '<div class="ab-query"><label for="ab-npc-search">Find NPC or service</label><input id="ab-npc-search" type="search" autocomplete="off" maxlength="100" value="'+esc(u.npcQuery||'')+'" placeholder="Name, service or gift"></div><div data-ab-npc-results>'+npcResults(r,u)+'</div>';
 if(kind==='items'){
  if(!(r.items||[]).length)return '<p>No items listed for this area.</p>';
  const floors=[...new Set(r.items.map(i=>i.floor).filter(f=>typeof f==='string'&&f.trim()))].sort(natural.compare);
  return '<div class="ab-query"><label for="ab-item-search">Find item or gift</label><input id="ab-item-search" type="search" autocomplete="off" maxlength="100" value="'+esc(u.itemQuery||'')+'" placeholder="Name, location or kind">'+(floors.length?'<label for="ab-item-floor">Recorded floor</label><select id="ab-item-floor">'+opt('','All floors',u.itemFloor||'')+floors.map(f=>opt(f,f,u.itemFloor||'')).join('')+'</select>':'')+'<label for="ab-item-status">Collection status</label><select id="ab-item-status">'+[['all','All items'],['remaining','Not collected'],['done','Collected'],['review','Alternative / conflict']].map(([v,l])=>opt(v,l,u.itemStatus||'all')).join('')+'</select>'+objectiveFilter('item',u.itemClass)+'</div><div data-ab-item-results>'+itemResults(r,u)+'</div>';
 }
 if(kind==='pokemon'){
  const q=displayEncounterData(r),methods=encounterMethods(q);
  if(!q.pokemon.length)return encounterGapNotice(r,q,esc,L);
  return '<div class="ab-query"><label for="ab-encounter-search">Find Pokémon</label><input id="ab-encounter-search" type="search" autocomplete="off" maxlength="100" value="'+esc(u.encounterQuery||'')+'" placeholder="Pokémon name"><label for="ab-encounter-method">Encounter method</label><select id="ab-encounter-method">'+opt('','All methods',u.encounterMethod||'')+methods.map(m=>opt(m,m,u.encounterMethod||'')).join('')+'</select><label for="ab-encounter-dex">Pokédex status</label><select id="ab-encounter-dex">'+dexOptions.map(([v,l])=>opt(v,l,u.encounterDex||'all')).join('')+'</select><label for="ab-encounter-condition">Condition</label><select id="ab-encounter-condition">'+conditionOptions.map(([v,l])=>opt(v,l,u.encounterCondition||'all')).join('')+'</select><label for="ab-encounter-horde">Horde size</label><select id="ab-encounter-horde">'+hordeOptions.map(([v,l])=>opt(v,l,u.encounterHorde||'all')).join('')+'</select></div><div data-ab-encounter-results>'+encounterResults(r,u,q)+'</div>';
 }
 if(kind==='exits'){
  const g=graph??=A.connections(rs),{out,incoming}=areaConnections(g,r.id),ctx=exitContext();
  const entry=(e,arriving)=>{
   const neighbor=g.byId.get(arriving?e.from:e.to),name=neighbor?.name||e.name,region=neighbor?.region||e.region;
   const req=exitRequirements(e,ctx),note=[region!==r.region?region:'',arriving?'From that area: '+e.direction:'Exit: '+e.direction,accessLabel(e),!neighbor?e.status:'',exitReviewLabel(req)].filter(Boolean).join(' · ');
   const review=req.length?'<details class="ab-exit-requirements"><summary>Review access requirements</summary>'+req.map(x=>'<p><b>'+esc(x.requirement)+'</b> · '+esc(x.reason)+(x.guidance?'<small>Reported acquisition: '+esc(x.guidance.location+(x.guidance.badge?' · '+x.guidance.badge:''))+'</small>':'')+(x.note?'<small>'+esc(x.note)+'</small>':'')+(x.source?' '+L(x.source,'Source'):'')+'</p>').join('')+'</details>':'';
   return '<div data-ab-exit-entry>'+(neighbor?row(name,note,'open',neighbor.id):'<div class="ab-list"><b>'+esc(name)+'</b><small>'+esc(note)+'</small></div>')+review+'</div>';
  };
  const run=activeRunContext(r);
  const beforeLeaving=run?exitRunReviewMarkup(V5AreaSweep.exitReview({imported:false,remaining:[]},run.o,V5Challenge.areaGate(run.ctx.run,r,encounterData(r),p().dex||{})),run.ctx.exitBlock,esc):'';
  return beforeLeaving+'<h3>Recorded exits ('+out.length+')</h3><div data-ab-exits>'+(out.map(e=>entry(e,false)).join('')||'<p>No exits recorded.</p>')+'</div>'+
   '<details data-ab-arrivals><summary>Recorded entrances ('+incoming.length+')</summary>'+(incoming.map(e=>entry(e,true)).join('')||'<p>No incoming connections recorded.</p>')+'</details>'+
   ((r.navigationNotes||[]).length?'<details><summary>Area navigation notes</summary>'+r.navigationNotes.map(n=>'<p>'+esc(n)+'</p>').join('')+'</details>':'')+
   '<small>Recorded directions are not tile-by-tile navigation. Missing connections are not proof of no exit; story locks may remain. Reverse access is not assumed. Field access uses the departure region, not another region’s badges.</small><p>'+cmd('connection-plan','Review all approach routes and regional access')+'</p><p>'+cmd('fly-plan','Compare Fly and ground routes')+'</p>';
 }
 const trainers=r.trainers||[],floors=[...new Set(trainers.map(t=>t.floor).filter(Boolean))].sort(natural.compare);
 if(!trainers.length)return '<p>No trainers listed for this area.</p>';
 return '<div class="ab-query"><label for="ab-trainer-search">Find trainer</label><input id="ab-trainer-search" type="search" autocomplete="off" maxlength="100" value="'+esc(u.trainerQuery||'')+'" placeholder="Name or trainer class">'+
  (floors.length>1?'<label for="ab-trainer-floor">Floor</label><select id="ab-trainer-floor">'+opt('','All floors',u.trainerFloor||'')+floors.map(f=>opt(f,f,u.trainerFloor||'')).join('')+'</select>':'')+
  '<label for="ab-trainer-status">Battle checklist</label><select id="ab-trainer-status">'+trainerStatusOptions.map(([v,l])=>opt(v,l,u.trainerStatus||'all')).join('')+'</select>'+objectiveFilter('trainer',u.trainerClass)+'</div><div data-ab-trainer-results>'+trainerResults(r,u)+'</div>';
}
const modeNames={rush:'Rush progression',story:'Story only',completion:'Full completion',collector:'Collect everything, required battles',battles:'Battle everyone, required items',custom:'Custom'};
const runStateLabels={'selected':'Selected — confirm route','access-review':'Review field access','classification-review':'Review requirement','identity-review':'Review identity or battle stage','choice-review':'Choose one reward','choice-conflict':'Review conflicting rewards','story-review':'Confirm story action'};
function activeRunContext(r){
 if(r.referenceOnly)return null;
 const run=V().drafts.challengeV5?.run;if(!run?.rules)return null;
 const ctx=V5StoryEvidence.routingContext(V().drafts.storyEvidenceV5||[],run,r);
 const f=V().drafts.atlasRegionalAccessV5,access=f?.enabled?V5TilePath.regionalAccess(f.records||[],p().checks||{},f.flyMaps||[]):null;
 const o=V5Challenge.areaObjectives(ctx.run,r,ctx.checks,A,access),pending=pendingRunRows(o.rows),blocked=new Set((ctx.blockedObjectives||[]).map(x=>x.key));
 return {run,ctx,o,pending,blocked,access};
}
const returnStateLabels={ready:'Ready for review',waiting:'Waiting for access or availability',review:'Review required','reference-review':'Reference needs review','not-selected':'Not selected in this mode',exception:'Explicit exception','alternative-excluded':'Alternative excluded',done:'Verified complete'};
function runObjectiveName(key){
 const hit=A.checkpoint(rs,key);if(hit)return hit.entry.name;
 try{const [id,kind,target]=JSON.parse(key);if(kind==='story'&&byId.has(id)&&typeof target==='string')return byId.get(id).name+' · '+target.replace(/-/g,' ')}catch{}
 return 'Unresolved prerequisite reference';
}
function runReturnRows(r,c){
 if(!(c.run.deferrals||[]).length)return [];
 const species=v5Data('species')||[],assigned=V5Locations.encounterAssignments(rs,species,V().drafts.areaEncounterLinksV5||[]);
 const collection=area=>V5Locations.areaCollection(area,species,p().dex||{},V().routeChecksV5||{},A,assigned);
 return V5Challenge.returnQueue(c.ctx.run,rs,collection,c.ctx.checks,A,c.access,p().dex||{},r.id);
}
function runReturnPanel(r,c){
 const rows=runReturnRows(r,c);if(!rows.length)return '';
 const strict=V5Challenge.policy(c.run)==='strict';
 return '<details data-ab-run-return><summary>Return later · '+rows.filter(x=>x.state==='ready').length+' ready for review · '+rows.filter(x=>x.state==='waiting').length+' waiting</summary>'+
 '<small>Postponed objectives are not completed. Reconfirm actual access and availability before returning.</small>'+
 (strict?'<p>Strict mode does not allow postponement.</p>':'')+
 rows.slice(0,12).map(x=>'<div class="ab-run-row" data-ab-return-row><b>'+esc(x.name)+'</b><small>'+esc([x.region,x.area||x.routeId,returnStateLabels[x.state]||x.state].filter(Boolean).join(' · '))+'</small><small>'+esc('Return when: '+x.trigger+' · '+x.reason)+'</small>'+
 (x.travel?'<small>'+esc(x.travel.status+(x.travel.steps.length?' · '+x.travel.steps.length+' area links':'')+(x.travel.unknownRequirements?' · Requirements unresolved':''))+'</small>':'')+
 (byId.has(x.routeId)?cmd('return-area','Review return area',x.routeId):'')+'</div>').join('')+
 (rows.length>12?'<small>'+esc((rows.length-12)+' more in Playthrough')+'</small>':'')+
 cmd('playthrough','Review all return-later objectives')+'</details>';
}
function activeRunPanel(r,u){
 const c=activeRunContext(r);if(!c)return '';
 const {run,ctx,o,pending,blocked}=c,g=V5Challenge.areaGate(ctx.run,r,encounterData(r),p().dex||{}),summary=V5Challenge.progressSummary(ctx.run,o,g);
 return '<details data-ab-run-panel '+(u.runFocus?'open':'')+'><summary><b>'+esc(modeNames[run.rules.mode]||'Active playthrough')+'</b> · '+summary.remaining+' remaining · '+summary.review+' review</summary>'+
 '<small>Run-specific verified progress, separate from the manual area checklist. Required objectives first; unknowns need review.</small>'+
 '<p>'+esc(summary.done+' / '+summary.total+' selected requirements complete · '+summary.deferred+' deferred · '+summary.exceptions+' exceptions')+'</p>'+
 (ctx.exitBlock?'<p>'+esc(ctx.exitBlock)+'</p>':'')+
 (pending.length?'<div data-ab-run-pending>'+pending.slice(0,12).map(x=>'<div class="ab-run-row"><b>'+esc(x.name)+'</b><small>'+esc(classLabel(x.classification)+' · '+(blocked.has(x.key)?'Earlier story action required':runStateLabels[x.state]||x.state))+'</small>'+blockedNotes(ctx.blockedObjectives||[],x.key,runObjectiveName).map(note=>'<small class="ab-run-blocked">'+esc(note)+'</small>').join('')+'<div class="ab-run-actions">'+(A.checkpoint([r],x.key)?cmd('run-reference','Open reference',x.key)+(x.state==='selected'&&!blocked.has(x.key)?cmd('run-map','Review map marker',x.key):''):cmd('playthrough','Review story action'))+(runPuzzleTarget(r,x,blocked,typeof V5PuzzleObjectives==='undefined'?null:V5PuzzleObjectives)?cmd('run-puzzle','Puzzle guidance',x.key):'')+'</div></div>').join('')+'</div>':'<p>No pending non-deferred listed trainer/item/story objectives.</p>')+
 (pending.length>12?'<small>'+esc((pending.length-12)+' more in the full playthrough view')+'</small>':'')+
 '<small>'+g.missing+' encounter requirements unresolved. This is not an exit or walking-path guarantee.</small>'+runReturnPanel(r,c)+
 '<div class="ab-run-actions">'+cmd('playthrough','Open playthrough for this area')+cmd('run-navigation','Review next objective path')+'</div></details>';
}
function areaProgress(r){
 const t=A.completionSummary([r],V().routeChecksV5||{});
 return '<div class="ab-area-progress" aria-label="Listed area checklist progress">'+progressRows(t).filter(x=>x.kind!=='repeatable'||x.total).map(x=>'<div data-ab-progress-kind="'+x.kind+'"><small>'+esc(x.label)+'</small><b class="'+(x.total>0&&x.done===x.total?'ab-collected':'')+'">'+(x.total?x.done+' / '+x.total:'None listed')+'</b>'+(x.total?'<progress aria-label="'+esc(x.label)+'" max="'+x.total+'" value="'+x.done+'"></progress>':'')+'</div>').join('')+'</div>'+
 (t.choiceConflicts?'<small role="alert">'+t.choiceConflicts+' conflicting alternative reward group(s) — review items.</small>':'')+
 '<small>Listed checklist only; alternative rewards count once. Story labels use the existing challenge reference and active-run reviews. Unknown is not optional.</small>';
}
function drawAreaProgress(r){const el=document.querySelector('[data-ab-area-progress]');if(el)el.innerHTML=areaProgress(r)}
function areaScreen(u,r){
 if(r.referenceOnly)return '<small>'+esc(r.region+' · Encounter reference')+'</small>'+title(r.name)+'<div class="ab-actions">'+(u.mapSearchOrigin===r.id?cmd('map-search-return','Return to map search'):cmd('search','Change'))+'</div><p>Encounter-only location. Map, access, trainers, items and story requirements have not been reviewed. This page does not add playthrough objectives.</p><p>'+L(r.source.url,r.source.date?'Public encounter snapshot · '+r.source.date:'Public encounter reference')+'</p>'+(r.region==='Sinnoh'&&r.name==='Honey Tree'?'<p>Regional honey-tree encounter pool, not a physical destination or an individual tree. Tree-specific availability and timing are not established by these records.</p>':'')+areaRecords(r,'pokemon',u);
 return '<small>'+esc(r.region)+'</small>'+title(r.name)+
  '<div class="ab-actions">'+(u.mapSearchOrigin===r.id?cmd('map-search-return','Return to map search'):cmd('search','Change'))+cmd('map','Map Overview','','ab-active')+'</div>'+areaOrientationMarkup('area')+
  '<div data-ab-area-progress aria-live="polite">'+areaProgress(r)+'</div>'+
  activeRunPanel(r,u)+
  areaPuzzleGuideMarkup(r,p().checks||{},regionData,typeof V5PuzzleReferences==='undefined'?null:V5PuzzleReferences,typeof V5PuzzleEvidence==='undefined'?null:V5PuzzleEvidence)+
  '<div class="ab-tabs" role="group" aria-label="Area sections">'+tabs.map(([v,label])=>'<button type="button" data-ab-action="tab" data-ab-value="'+v+'" aria-pressed="'+(u.tab===v||!u.tab&&v==='trainers')+'">'+label+'</button>').join('')+'</div>'+
  areaRecords(r,u.tab||'trainers',u)+'<p>'+cmd('advanced','Full area reference','','ab-back')+'</p>';
}
function rosterGrid(team,lookup,expand){
 return '<div class="ab-team" data-count="'+team.length+'">'+team.map((s,i)=>'<article class="ab-slot"><button type="button" data-ab-action="slot" data-ab-value="'+i+'" aria-expanded="'+(expand===i)+'"><b>'+esc(s.species||'Unknown Pokémon')+'</b><small>'+esc(levels(s))+'</small></button>'+
  (Array.isArray(s.moves)&&s.moves.length?'<ul>'+s.moves.map(n=>{
   const m=lookup(n),cat=m.category||'Category unknown',tag={Physical:'PHY',Special:'SPE',Status:'STA'}[m.category]||'?';
   return '<li><span class="ab-move"'+(m.color?' style="--ab-move-color:'+esc(m.color)+'"':'')+' title="'+esc(m.type||'Type unknown')+'">'+esc(n)+'<span class="ab-sr">'+esc(', '+(m.type||'Type unknown'))+'</span></span><abbr title="'+esc(cat)+'" aria-label="'+esc(cat)+'">'+tag+'</abbr></li>';
  }).join('')+'</ul>':'<small class="ab-missing">Moves not recorded</small>')+'</article>').join('')+'</div>';
}
function trainerScreen(u,r,t){
 const stages=A.battleStages(t),stage=stages.find(s=>s.id===u.stage)||stages[0],battle=A.selectBattleStage(t,stage.id),rows=A.trainerRosterSections(t,stage.id),wanted=A.battleStarter(V().drafts.regionalStartersV5||{},r.region,battle);
 const variants=rows.some(s=>s.starter),initial=rows.findIndex(s=>s.starter&&s.starter===wanted);
 const chosen=Number.isInteger(u.variant)&&rows[u.variant]?u.variant:variants?initial:0,record=rows[chosen],team=record?.team||[];
 const lookup=A.trainerMoveIndex(v5Data('moves')||[]),slot=team[u.slot],appearances=A.trainerStoryAppearances(rs,r.id,t.id).filter(x=>!x.current);
 const source=[record?.source,stage.source,t.source].find(s=>typeof s==='string'&&/^https:\/\//.test(s));
 return back('area',r.name)+title(shortName(t))+'<p class="ab-sub">'+esc([gym(t)?'Gym Leader':'Trainer',r.name,t.location].filter(Boolean).join(' · '))+'</p>'+
  (stages.length>1?'<label class="ab-stage"><span>Battle lineup</span><select id="ab-stage">'+stages.map(s=>opt(s.id,s.id==='initial'&&!t.postStoryOnly&&!t.stageUnresolved?'Story battle':s.stage,stage.id)).join('')+'</select></label>':'')+
  (rows.length>1?'<label class="ab-stage"><span>'+ (variants?'Original starter':'Opponent / phase')+'</span><select id="ab-variant">'+(variants?opt('-1','Choose starter',String(chosen)):'')+rows.map((s,i)=>opt(String(i),s.label,String(chosen))).join('')+'</select></label>':'')+
  '<div class="ab-team-title"><h3>Team &amp; moves</h3><small>'+ (stage.format?esc(stage.format)+' · ':'')+team.length+' Pokémon</small></div>'+
  (team.length?rosterGrid(team,lookup,u.slot):'<p>'+esc(record?.issue||(variants?'Choose your original starter to see the source-listed lineup.':'No roster listed.'))+'</p>')+
  (team.length?'<small class="ab-legend">PHY Physical · SPE Special · STA Status</small>':'')+
  (slot?'<aside data-ab-slot-detail tabindex="-1" class="ab-list"><b>'+esc(slot.species||'Unknown Pokémon')+'</b><small>'+esc('Ability: '+(slot.ability||'Not recorded')+' · Held item: '+A.trainerHeldItemLabel(slot))+'</small>'+(slot.species?cmd('dex','Open Pokémon reference',slot.species):'')+'</aside>':'')+
  '<details class="ab-notes"><summary>Roster source &amp; notes</summary><p>Source reference, not a live battle. A listed lineup does not predict your current rotation.</p>'+
  ((stage.scaling||stage.rotation)?'<p>'+esc([stage.scaling,stage.rotation].filter(Boolean).join(' · '))+'</p>':'')+
  (source?L(source,'Roster source'):'')+
  (appearances.length?'<h4>Other story appearances</h4>'+appearances.map(x=>row(x.area,x.checkpoint,'appearance',JSON.stringify([x.routeId,x.trainerId]))).join(''):'')+
  '<p>'+cmd('legacy-trainer','Full battle reference')+'</p></details>';
}
function panel(){
 const u=pstate(),r=byId.get(u.id),t=r?.trainers.find(t=>t.id===u.trainer);
 const screen=u.view==='trainer'&&t?'trainer':u.view==='area'&&r?'area':'search';
 return '<div class="ab" data-area-browser data-screen="'+screen+'">'+(screen==='trainer'?trainerScreen(u,r,t):screen==='area'?areaScreen(u,r):searchScreen(u))+'</div>';
}
function drawResults(){
 const root=document.querySelector('[data-ab-results]');if(!root)return;
 const u=pstate(),host=root.closest('[data-map-area-search]');root.innerHTML=searchResults(u,!!host);
 const clear=host?.querySelector('[data-ab-action="clear-search"]');if(clear)clear.disabled=!u.term&&!u.region&&u.mapBuiltOnly!==true;
}
function draw(focus='title'){
 rerender();
 const root=document.querySelector('[data-area-browser]');
 if(focus==='title'){root?.querySelector('[data-ab-title]')?.focus({preventScroll:true});window.scrollTo(0,0);}
 else if(focus==='slot')root?.querySelector('[data-ab-slot-detail]')?.focus();
 else if(focus)root?.querySelector(focus)?.focus({preventScroll:true});
}
function rememberArea(u,id){
 if(!byId.has(id))return;
 u.recent=[id,...(Array.isArray(u.recent)?u.recent:[]).filter(k=>k!==id&&byId.has(k))].slice(0,4);
}
function open(u,id){
 if(!byId.has(id))return;
 delete u.mapSearchOrigin;
 if(u.id!==id){u.tab=byId.get(id).referenceOnly?'pokemon':'trainers';u.trainerQuery='';u.trainerFloor='';u.trainerStatus='all';u.runFocus=false;u.trainerClass='all';u.itemClass='all';u.npcQuery='';u.itemQuery='';u.itemStatus='all';u.itemFloor='';u.encounterQuery='';u.encounterMethod='';u.encounterDex='all';u.encounterCondition='all';u.encounterHorde='all'}
 u.id=id;u.view='area';rememberArea(u,id);
}
function trainer(u,id){
 if(!byId.get(u.id)?.trainers.some(t=>t.id===id))return;
 Object.assign(u,{trainer:id,stage:'initial',variant:null,slot:null,view:'trainer'});
}
function drawItems(r,u){const results=document.querySelector('[data-ab-item-results]');if(results)results.innerHTML=itemResults(r,u)}
function drawEncounters(r,u){const results=document.querySelector('[data-ab-encounter-results]');if(results)results.innerHTML=encounterResults(r,u)}
document.addEventListener('toggle',e=>{if(e.target.matches?.('[data-ab-run-panel]')){pstate().runFocus=e.target.open;save()}},true);
document.addEventListener('input',e=>{
 if(e.target.id==='ab-npc-search'){const u=pstate(),r=byId.get(u.id);if(!r)return;u.npcQuery=e.target.value.slice(0,100);const results=document.querySelector('[data-ab-npc-results]');if(results)results.innerHTML=npcResults(r,u);save();return}
 if(e.target.id==='ab-encounter-search'){const u=pstate(),r=byId.get(u.id);if(!r)return;u.encounterQuery=e.target.value.slice(0,100);drawEncounters(r,u);save();return}
 if(e.target.id==='ab-item-search'){const u=pstate(),r=byId.get(u.id);if(!r)return;u.itemQuery=e.target.value.slice(0,100);drawItems(r,u);save();return}
 if(e.target.id==='ab-trainer-search'){const u=pstate(),r=byId.get(u.id);if(!r)return;u.trainerQuery=e.target.value.slice(0,100);const results=document.querySelector('[data-ab-trainer-results]');if(results)results.innerHTML=trainerResults(r,u);save();return}
 if(e.target.id!=='ab-search')return;
 const u=pstate();u.term=e.target.value.slice(0,100);u.limit=pageSize;u.mapLimit=mapPageSize;drawResults();save();
});
document.addEventListener('change',e=>{
 const id=e.target.id;
 if(id==='ab-built-only'&&e.target.closest('[data-map-area-search]')){const u=pstate();u.mapBuiltOnly=e.target.checked===true;u.mapLimit=mapPageSize;drawResults();save();return;}
 if(!['ab-region','ab-stage','ab-variant','ab-trainer-floor','ab-trainer-status','ab-item-status','ab-item-floor','ab-trainer-classification','ab-item-classification','ab-encounter-method','ab-encounter-dex','ab-encounter-condition','ab-encounter-horde'].includes(id))return;
 const u=pstate(),v=e.target.value;
 if(id.startsWith('ab-encounter-')){const r=byId.get(u.id);if(!r)return;
  if(id==='ab-encounter-method')u.encounterMethod=encounterMethods(displayEncounterData(r)).includes(v)?v:'';
  if(id==='ab-encounter-dex')u.encounterDex=dexOptions.some(x=>x[0]===v)?v:'all';
  if(id==='ab-encounter-condition')u.encounterCondition=conditionOptions.some(x=>x[0]===v)?v:'all';
  if(id==='ab-encounter-horde')u.encounterHorde=hordeOptions.some(x=>x[0]===v)?v:'all';
  drawEncounters(r,u);
 }
 if(id==='ab-trainer-classification'||id==='ab-item-classification'){
  const r=byId.get(u.id);if(!r)return;const vClass=objectiveOptions.some(x=>x[0]===v)?v:'all';
  if(id==='ab-item-classification'){u.itemClass=vClass;drawItems(r,u)}
  else{u.trainerClass=vClass;const results=document.querySelector('[data-ab-trainer-results]');if(results)results.innerHTML=trainerResults(r,u)}
 }
 if(id==='ab-item-floor'){const r=byId.get(u.id);if(!r)return;u.itemFloor=(r.items||[]).some(i=>i.floor===v)?v:'';drawItems(r,u)}
 if(id==='ab-item-status'){const r=byId.get(u.id);if(!r)return;u.itemStatus=['all','remaining','done','review'].includes(v)?v:'all';drawItems(r,u)}
 if(id==='ab-trainer-status'){const r=byId.get(u.id);if(!r)return;u.trainerStatus=trainerStatusOptions.some(x=>x[0]===v)?v:'all';const results=document.querySelector('[data-ab-trainer-results]');if(results)results.innerHTML=trainerResults(r,u)}
 if(id==='ab-trainer-floor'){const r=byId.get(u.id);if(!r)return;u.trainerFloor=r.trainers.some(t=>t.floor===v)?v:'';const results=document.querySelector('[data-ab-trainer-results]');if(results)results.innerHTML=trainerResults(r,u)}
 if(id==='ab-region'){u.region=allRegions.includes(v)?v:'';u.limit=pageSize;u.mapLimit=mapPageSize;drawResults();}
 if(id==='ab-stage'){u.stage=v;u.variant=null;u.slot=null;draw('#ab-stage');}
 if(id==='ab-variant'){u.variant=Number(v);u.slot=null;draw('#ab-variant');}
 save();
});
document.addEventListener('click',e=>{
 const trainerButton=e.target.closest('[data-ab-trainer-progress]');
 if(trainerButton){
  const u=pstate(),r=byId.get(u.id),t=r?.trainers.find(x=>x.id===trainerButton.dataset.abTrainerProgress);if(!t||u.view!=='area'||(u.tab||'trainers')!=='trainers')return;
  const checks=V().routeChecksV5||{},z=A.completion(r,'trainers',t,checks);
  try{V().routeChecksV5=A.setCompletion(r,'trainers',t.id,checks,!z.done);save();drawAreaProgress(r);const results=document.querySelector('[data-ab-trainer-results]');if(results)results.innerHTML=trainerResults(r,u);
   const next=[...document.querySelectorAll('[data-ab-trainer-progress]')].find(b=>b.dataset.abTrainerProgress===t.id);(next||document.getElementById('ab-trainer-status'))?.focus({preventScroll:true});
  }catch(err){alert(err.message)}return;
 }
 const itemButton=e.target.closest('[data-ab-item]');
 if(itemButton){
  const u=pstate(),r=byId.get(u.id),i=r?.items.find(x=>x.id===itemButton.dataset.abItem);if(!i||u.view!=='area'||u.tab!=='items')return;
  const checks=V().routeChecksV5||{},z=A.completion(r,'items',i,checks);
  try{V().routeChecksV5=A.setCompletion(r,'items',i.id,checks,!z.done);save();drawAreaProgress(r);drawItems(r,u);
   const next=[...document.querySelectorAll('[data-ab-item]')].find(b=>b.dataset.abItem===i.id);(next||document.getElementById('ab-item-status'))?.focus({preventScroll:true});
  }catch(err){alert(err.message)}return;
 }
 const b=e.target.closest('[data-ab-action]');if(!b)return;
 const {abAction:k,abValue:v}=b.dataset,u=pstate(),mapSearch=!!b.closest('[data-map-area-search]');
 if(mapSearch&&k==='open'){window.v5OpenCompactArea?.(v,{fromMapSearch:true});return;}
 if(k==='map-search-return'&&u.view==='area'&&u.mapSearchOrigin===u.id){window.v5ReturnMapSearch?.(u.id,'open');return;}
 if(mapSearch&&k==='clear-search'){
  Object.assign(u,{term:'',region:'',limit:pageSize,mapLimit:mapPageSize,mapBuiltOnly:false});
  const query=document.getElementById('ab-search'),region=document.getElementById('ab-region');if(query)query.value='';if(region)region.value='';const built=document.getElementById('ab-built-only');if(built)built.checked=false;drawResults();save();query?.focus({preventScroll:true});return;
 }
 if(k==='more'){
  const rows='[data-ab-results] [data-ab-action="open"]',n=document.querySelectorAll(rows).length;
  if(mapSearch)u.mapLimit=searchLimit(u,true)+mapPageSize;else u.limit=searchLimit(u,false)+pageSize;
  drawResults();save();document.querySelectorAll(rows).item(n)?.focus();return;
 }
 if(k==='npc-item'||k==='prerequisite'){
  const r=byId.get(u.id);if(!r||u.view!=='area')return;
  let args;try{args=JSON.parse(v)}catch{return}
  if(!Array.isArray(args)||args.length!==2||!args.every(x=>typeof x==='string'))return;
  const checks=V().routeChecksV5||{};
  const hit=k==='npc-item'&&u.tab==='npcs'?A.npcInteractionCards(r,checks).find(n=>n.id===args[0])?.linked.find(i=>i.id===args[1]):
   k==='prerequisite'&&u.tab==='items'?A.npcRewardPrerequisites(rs,r.id,args[0],checks).find(x=>x.key===args[1]):null;
  if(hit)window.v5OpenAreaCheckpoint?.(hit.key);return;
 }
 if(k==='return-area'){
  const r=byId.get(u.id),c=r&&activeRunContext(r);if(!c||!byId.has(v)||!runReturnRows(r,c).some(x=>x.routeId===v))return;
  open(u,v);u.runFocus=true;save();draw();return;
 }
 if(k==='run-puzzle'){
  const r=byId.get(u.id),c=r&&u.view==='area'&&activeRunContext(r),row=c&&c.pending.find(x=>x.key===v);
  if(!row||typeof V5PuzzleObjectives==='undefined')return;
  const host=b.closest('.ab-run-row');if(!host)return;
  const old=host.querySelector('[data-ab-run-puzzle-result]');if(old){old.remove();b.setAttribute('aria-expanded','false');return}
  const content=runPuzzleMarkup(r,row,c,V5PuzzleObjectives,{tools:A,snapshot:c.access,hmEntries:V5HMReference.entries,routes:rs});
  if(content){host.insertAdjacentHTML('beforeend',content);b.setAttribute('aria-expanded','true')}
  return;
 }
 if(k==='run-reference'||k==='run-map'||k==='run-navigation'){
  const r=byId.get(u.id),d=V().drafts.challengeV5;if(!r||!d?.run||u.view!=='area')return;
  const c=activeRunContext(r);if(!c)return;
  if(k!=='run-navigation'){
   const row=c.pending.find(x=>x.key===v),target=A.checkpoint([r],v);
   if(!row||!target)return;
   if(k==='run-reference'){
    if(target.kind==='trainers'){trainer(u,target.entry.id);save();draw();return}
    window.v5OpenAreaCheckpoint?.(v);return;
   }
   if(row.state!=='selected'||c.blocked.has(v))return;
  }
  d.area=r.id;
  const atlas=V().ui.atlasV5??={layers:{},zoom:100,mode:'none'};
  Object.assign(atlas,{areaDestination:null,areaPending:false,wikiDestination:null,wikiPending:false,mobileFocus:false,mode:'none'});
  V().ui.atlasCheckpointV5=k==='run-map'?v:'';
  V().ui['detail:v5atlas-checkpoint-link']=k==='run-map';
  V().ui['detail:v5atlas-challenge']=true;
  save();go('Adventure','Map atlas');return;
 }
 if(k==='playthrough'){const r=byId.get(u.id),d=V().drafts.challengeV5;if(!r||!d?.run)return;d.area=r.id;save();go('Adventure','Playthrough');return;}
 if(k==='fly-plan'){const r=byId.get(u.id);if(!r||!V5WikiNavigation.destination(rs,r.id))return;
  const atlas=V().ui.atlasV5??={layers:{},zoom:100,mode:'none'};
  Object.assign(atlas,{areaDestination:{id:r.id,returnMode:'compact',flyCompare:true},areaPending:true,wikiDestination:null,wikiPending:false,mobileFocus:true,mode:'none'});
  V().ui.atlasCheckpointV5='';save();go('Adventure','Map atlas');return;
 }
 if(k==='connection-plan'){const r=byId.get(u.id);if(!r)return;const old=V().drafts.pathGraphV5||{};V().drafts.pathGraphV5={...old,manual:Array.isArray(old.manual)?old.manual:[],includeManual:old.includeManual!==false,from:'',to:V5PathGraph.key(r.region,r.name),unlocked:[],zones:old.zones||[],wikiDestination:{id:r.id,kind:'workspace'}};save();go('Adventure','Map connections');return;}
 if(k==='coverage-reference'){const r=byId.get(u.id),target=r&&A.checkpoint([r],v);if(!target||u.tab!=='coverage')return;if(target.kind==='trainers'){trainer(u,target.entry.id);save();draw();return}window.v5OpenAreaCheckpoint?.(v);return;}
 if(k==='advanced'){window.v5OpenAreaReference?.(u.id);return;}
 if(k==='legacy-trainer'){window.v5OpenAreaCheckpoint?.(JSON.stringify([u.id,'trainers',u.trainer]),{stage:u.stage});return;}
 if(k==='dex'){window.v5OpenRequestedSpecies?.(v,true);return;}
 if(k==='map'||k==='search-map'){
  const id=k==='search-map'?v:u.id,area=byId.get(id);
  if(!area||area.referenceOnly||k==='search-map'&&!mapSearch&&u.view!=='search')return;
  if(mapSearch)rememberArea(u,id);
  if(mapSearch&&k==='search-map'){
   const section=builtInKind(id)==='section';
   if(window.v5OpenEmbeddedAreaMap?.(id,section||u.mapBuiltOnly===true,section?'section':'diagram'))return;
  }
  const direct=mapSearch&&k==='search-map'&&u.mapBuiltOnly===true&&builtInAreas().has(id);
  const atlas=V().ui.atlasV5??={layers:{},zoom:100,mode:'none'};
  Object.assign(atlas,{areaDestination:{id,returnMode:mapSearch?'map-search':k==='search-map'?'compact-search':'compact',...(direct?{directDiagram:true}:{})},areaPending:true,wikiDestination:null,wikiPending:false,mobileFocus:true,mode:'none'});
  if(direct&&window.v5OpenBuiltInAreaMap?.(id,{fromAtlas:true}))return;
  if(direct)delete atlas.areaDestination.directDiagram;
  save();go('Adventure','Map atlas');return;}
 if(k==='search'||k==='area')u.view=k;
 if(k==='tab'&&tabs.some(t=>t[0]===v))u.tab=v;
 if(k==='open')open(u,v);
 if(k==='trainer')trainer(u,v);
 if(k==='appearance'){const [a,t]=JSON.parse(v);open(u,a);trainer(u,t);}
 if(k==='slot')u.slot=u.slot===Number(v)?null:Number(v);
 save();draw(k==='slot'?(u.slot===null?'[data-ab-action="slot"][data-ab-value="'+v+'"]':'slot'):k==='tab'?'[data-ab-action="tab"][aria-pressed="true"]':'title');
});
// Expose a read-only summary of the same directory used for exact compact area navigation.
window.v5CompactAreaDirectory=()=>browseRoutes.map(({id,region,name,referenceOnly,source})=>({id,region,name,referenceOnly:referenceOnly===true,sourceURL:referenceOnly===true?source?.url:null}));
window.v5OpenCompactArea=function(id,{fromMapSearch=false,returnFromAtlas=false}={}){
 if(!byId.has(id))return false;
 const u=pstate(),origin=fromMapSearch||returnFromAtlas&&u.mapSearchOrigin===id;
 open(u,id);if(origin)u.mapSearchOrigin=id;save();go('Adventure',route);return true;
};
window.v5ReturnMapSearch=function(id,action='search-map'){
 if(!byId.has(id))return false;
 // An explicit search return must not reopen a previously inspected embedded map.
 if(V().ui.mapEmbeddedAreaV5){delete V().ui.mapEmbeddedAreaV5;save();}
 go('Adventure','Map');
 const root=document.querySelector('[data-map-area-search]'),button=[...(root?.querySelectorAll('[data-ab-action]')||[])].find(b=>b.dataset.abAction===action&&b.dataset.abValue===id);
 (button||root?.querySelector('#ab-search'))?.focus({preventScroll:true});return true;
};
window.v5MapAreaSearch=()=>'<div class="ab" data-map-area-search>'+searchControls(pstate(),true)+'</div>';
window.v5OpenCompactSearch=function(){
 pstate().view='search';save();go('Adventure',route);document.querySelector('#ab-search')?.focus({preventScroll:true});return true;
};
window.v5ReturnCompactSearch=function(id){
 if(!byId.has(id))return false;
 pstate().view='search';save();go('Adventure',route);return true;
};
renderers[route]=panel;moduleTabs.Adventure.push(route);v5ReadPanels.add(route);
const fullLibrary=renderers['Route library'];
if(typeof fullLibrary==='function')renderers['Route library']=()=>'<p>'+btn('go','Routes & areas','Adventure|Area browser')+'</p>'+fullLibrary();
const style=document.createElement('style');style.textContent=`
.ab{--ab-ink:#edf5fd;--ab-muted:#a9c0d2;--ab-accent:#9debd4;--ab-panel:#152739;--ab-edge:#30485d;--ab-wash:#1b3044;--ab-chip:#30485c;max-width:660px;margin:12px auto;color:var(--ab-ink)}
[data-theme=light] .ab{--ab-ink:#172b39;--ab-muted:#4c6474;--ab-accent:#155e48;--ab-panel:#fff;--ab-edge:#c1d0da;--ab-wash:#edf3f7;--ab-chip:#dbe6ed}
[data-theme=light] .ab .ab-active,[data-theme=light] .ab [aria-pressed=true],[data-theme=light] .ab .ab-exact{color:#114f3f;background:#e1f4eb;border-color:#9fc8b9}
.ab h2{font-size:clamp(24px,6vw,32px);line-height:1.1;margin:4px 0 7px}
.ab h3{font-size:16px;margin:16px 0 6px}
.ab small,.ab .ab-sub{color:var(--ab-muted);line-height:1.25}
.ab .ab-sub{margin:0 0 6px;font-size:13px}.ab button{white-space:normal}
.ab .ab-back{background:none;border:0;color:var(--ab-accent);padding:6px 0;min-height:40px}
.ab .ab-back span{margin-right:5px}.ab .ab-query{display:grid;gap:6px;margin:8px 0 12px}
.ab .ab-query input,.ab .ab-query select,.ab select{width:100%;min-width:0;min-height:42px}
.ab .ab-query label,.ab .ab-stage span{font-size:13px;color:var(--ab-muted)}
.ab[data-map-area-search] .ab-query{grid-template-columns:minmax(0,1fr)}
.ab .ab-query .ab-diagram-filter{display:flex;align-items:center;gap:9px;min-height:44px;min-width:0;overflow-wrap:anywhere;cursor:pointer}
.ab .ab-query .ab-diagram-filter input[type=checkbox]{width:23px;height:23px;min-height:0;flex:none;margin:0}
.ab[data-map-area-search] .ab-query button{min-width:0;min-height:44px;scroll-margin-block:12px 100px}
html:has([data-map-area-search]){scroll-padding-bottom:100px}
.ab .ab-actions,.ab .ab-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}
.ab .ab-actions button,.ab .ab-tabs button{min-height:44px}
.ab .ab-tabs button{flex:1;padding:4px 6px;font-size:13px}
html:has(.ab[data-screen="area"]){scroll-padding-bottom:100px}.ab[data-screen="area"]{padding-bottom:24px}.ab[data-screen="area"] button,.ab[data-screen="area"] summary{scroll-margin-block:12px 100px}
@media(max-width:520px){.ab .ab-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.ab .ab-tabs button{min-width:0;overflow-wrap:anywhere}}
.ab .ab-active,.ab [aria-pressed=true],.ab .ab-exact{color:#d4ffee;background:#18423e;border-color:#376c60}
.ab .ab-row,.ab .ab-list{display:flex;align-items:center;gap:8px;justify-content:space-between;text-align:left;width:100%;border:1px solid var(--ab-edge);background:var(--ab-panel);border-radius:10px;padding:8px 12px;min-height:50px;margin:5px 0}
.ab-row small,.ab-list small{display:block;margin-top:2px}
.ab .ab-search-entry{display:flex;gap:5px;align-items:stretch}.ab .ab-search-entry>.ab-row{flex:1;min-width:0;width:auto}.ab .ab-search-map{flex:none;min-width:48px;min-height:44px;margin:5px 0;padding:4px 8px}
.ab .ab-list{display:block}.ab .ab-list button{margin-top:6px}
.ab .ab-exit-requirements{margin:4px 0 8px;padding:4px 6px;border-inline-start:2px solid var(--ab-edge)}.ab .ab-exit-requirements summary{font-size:12px;cursor:pointer}.ab .ab-exit-requirements small{display:block}
.ab [data-ab-run-panel]{border:1px solid var(--ab-edge);border-radius:8px;padding:8px;margin:6px 0}.ab [data-ab-run-panel]>summary{cursor:pointer}.ab .ab-run-row{display:grid;gap:2px;border-top:1px solid var(--ab-edge);padding:5px 0}.ab .ab-run-row small{font-size:11px}.ab .ab-run-actions{display:flex;flex-wrap:wrap;gap:6px;margin:5px 0}.ab .ab-run-actions button{font-size:12px;min-height:38px}
.ab .ab-class-required{border-inline-start:3px solid #e78787}.ab .ab-class-optional{border-inline-start:3px solid #dfbf67}.ab .ab-class-unknown{border-inline-start:3px dashed var(--ab-muted)}
.ab .ab-area-progress{display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:6px;margin:6px 0}.ab .ab-area-progress>div{border:1px solid var(--ab-edge);border-radius:8px;padding:5px;display:grid;gap:3px;min-width:0}.ab .ab-area-progress small{font-size:11px}.ab .ab-area-progress b{font-size:13px}.ab .ab-area-progress progress{width:100%;height:6px;accent-color:#4caa80}
.ab [data-ab-npc]>summary{cursor:pointer;min-height:40px}.ab [data-ab-npc]>summary small{display:block}.ab .ab-reward-link{border-top:1px solid var(--ab-edge);padding:7px 0;margin-top:6px}.ab [data-ab-reward-prereqs]{margin-top:7px;font-size:12px}
.ab .ab-trainer-entry{display:flex;gap:5px;align-items:stretch}.ab .ab-trainer-entry>.ab-row{flex:1;min-width:0;width:auto}.ab .ab-trainer-progress{flex:none;max-width:86px;font-size:11px;padding:3px 6px;min-height:44px;margin:5px 0;white-space:normal}
.ab [data-ab-encounter-row]{padding:4px 8px}.ab [data-ab-encounter-row]>.ab-row{border:0;margin:0;min-height:40px;padding:4px}.ab-encounter-details{font-size:12px;padding:4px}.ab-encounter-details small{margin-top:5px;overflow-wrap:anywhere}
.ab .ab-item-progress{display:flex;align-items:center;justify-content:space-between;gap:6px}.ab .ab-item-progress button{flex:none;min-height:44px;font-size:12px;padding:3px 8px}.ab .ab-collected{color:var(--ab-accent);font-weight:650}
.ab .ab-stage{display:flex;align-items:center;gap:8px;margin:4px 0}.ab .ab-stage span{flex:none}.ab .ab-stage select{min-height:38px}
.ab .ab-team-title{display:flex;align-items:baseline;justify-content:space-between;margin:0 0 4px}.ab .ab-team-title h3{margin:5px 0}
.ab .ab-team{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.ab .ab-team[data-count="1"]{grid-template-columns:minmax(0,1fr)}
.ab .ab-slot{min-width:0;border:1px solid var(--ab-edge);border-radius:9px;padding:3px 6px;background:var(--ab-panel)}
.ab .ab-slot button{display:flex;align-items:center;justify-content:space-between;gap:4px;width:100%;min-height:35px;background:none;border:0;border-radius:0;border-bottom:1px solid var(--ab-edge);text-align:left;padding:3px 0;color:inherit}
.ab .ab-slot b{font-size:14px;overflow-wrap:anywhere}.ab .ab-slot small{font-size:10px;text-align:right;flex:none;white-space:nowrap}
.ab .ab-slot ul{list-style:none;padding:2px 0;margin:0}.ab .ab-slot li{display:flex;align-items:center;justify-content:space-between;gap:3px;padding:2px;min-height:20px;line-height:1.15}
.ab .ab-slot li:nth-child(odd){background:var(--ab-wash);border-radius:3px}.ab .ab-move{font-size:13px;font-weight:650;overflow-wrap:anywhere;color:var(--ab-move-color,var(--ab-ink))}
[data-theme=light] .ab .ab-move{color:color-mix(in srgb,var(--ab-move-color,var(--ab-ink)) 38%,#101822)}
.ab abbr{padding:1px 3px;font-size:10px;line-height:1.15;text-decoration:none;border-radius:3px;background:var(--ab-chip);flex:none}
.ab .ab-team[data-count="1"] .ab-slot,.ab .ab-team[data-count="2"] .ab-slot{padding:7px 9px}
.ab .ab-team[data-count="1"] .ab-slot li,.ab .ab-team[data-count="2"] .ab-slot li{min-height:24px}
.ab .ab-legend{display:block;margin:7px 0;font-size:11px}.ab .ab-notes{font-size:12px;margin:8px 0}.ab .ab-notes summary{min-height:28px}
.ab .ab-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media(max-width:520px) and (max-height:775px){
 body:has(.ab[data-screen="trainer"])>#nav{display:none}
 .ab .ab-slot li{min-height:17px;padding-block:1px}.ab .ab-slot button{min-height:31px}
}
main:has(#content>.ab[data-screen="trainer"])>.eyebrow,main:has(#content>.ab[data-screen="trainer"])>.spread,main:has(#content>.ab[data-screen="trainer"])>.flex,main:has(#content>.ab[data-screen="trainer"])>#vsub{display:none}
.ab[data-screen="trainer"]{margin-top:0}
@media(max-width:350px){.ab .ab-slot{padding-inline:3px}.ab .ab-slot b{font-size:13px}.ab .ab-slot small{font-size:9px}.ab .ab-move{font-size:12px}}
`;
document.head.append(style);
})();
