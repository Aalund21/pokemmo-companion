/* Exact reviewed original-map arrival references, not verified player travel.
   One registry for Guide handoff identity and native-map objective matching. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5GuideArrivalReferences=a})(globalThis,function(){
'use strict';
const freezeRow=r=>Object.freeze({...r,labels:Object.freeze(r.labels),goals:Object.freeze(r.goals.map(g=>Object.freeze(g)))});
const rows=Object.freeze([
 {"sourceRoute":"kanto:rock-tunnel","destinationRoute":"kanto:route-10","region":"Kanto","fromArea":"Rock Tunnel","toArea":"Route 10","id":"kanto-rock-tunnel-cross","from":"1_81","to":"3_28","labels":["Rock Tunnel · 1F","Route 10"],"goals":[["trainers","npc:kanto:route-10:hiker-trent"],["items","nanab"]]},
 {"sourceRoute":"kanto:victory-road","destinationRoute":"kanto:route-23","region":"Kanto","fromArea":"Victory Road","toArea":"Route 23","id":"kanto-victory-road-cross","from":"1_40","to":"3_42","labels":["Victory Road · 2F","Route 23"],"goals":[["items","lum"],["items","apicot"]]},
 {"sourceRoute":"sinnoh:eterna-forest","destinationRoute":"sinnoh:route-205","region":"Sinnoh","fromArea":"Eterna Forest","toArea":"Route 205","id":"sinnoh-forest-cross","from":"203","to":"349","labels":["Eterna Forest · Forest","Route 205"],"goals":[["items","super-n"],["items","guard"]]},
 {"sourceRoute":"sinnoh:victory-road","destinationRoute":"sinnoh:pokemon-league","region":"Sinnoh","fromArea":"Victory Road","toArea":"Pokémon League","id":"sinnoh-victory-cross","from":"244","to":"172","labels":["Victory Road · 1F","Pokémon League"],"goals":[["items","sky-plate-1"]]},
 {"sourceRoute":"sinnoh:oreburgh-gate","destinationRoute":"sinnoh:route-203","region":"Sinnoh","fromArea":"Oreburgh Gate","toArea":"Route 203","id":"handoff:sinnoh:route-203","from":"258","to":"344","labels":["Oreburgh Gate · 1F","Route 203"],"goals":[["items","east-defend"],["trainers","npc:sinnoh:route-203:sebastian"],["trainers","npc:sinnoh:route-203:madeline"]]},
 {"sourceRoute":"johto:union-cave","destinationRoute":"johto:route-32","region":"Johto","fromArea":"Union Cave","toArea":"Route 32","id":"handoff:johto:route-32","from":"99","to":"36","labels":["Union Cave · 1F","Route 32"],"goals":[["items","cave-ball"]]},
 {"sourceRoute":"johto:union-cave","destinationRoute":"johto:route-33","region":"Johto","fromArea":"Union Cave","toArea":"Route 33","id":"handoff:johto:route-33","from":"99","to":"37","labels":["Union Cave · 1F","Route 33"],"goals":[["items","black"],["items","pink"]]},
 {"sourceRoute":"johto:route-33","destinationRoute":"johto:union-cave","region":"Johto","fromArea":"Route 33","toArea":"Union Cave","id":"handoff:johto:union-cave","from":"37","to":"99","labels":["Route 33","Union Cave · 1F"],"goals":[["items","ball"],["items","lure"],["items","awake"],["items","parlyz"],["trainers","npc:johto:union-cave:bill"]]},
 {"sourceRoute":"johto:azalea-town","destinationRoute":"johto:slowpoke-well","region":"Johto","fromArea":"Azalea Town","toArea":"Slowpoke Well","id":"handoff:johto:slowpoke-well","from":"74","to":"114","labels":["Azalea Town","Slowpoke Well · Entrance"],"goals":[["items","ball"]]},
 {"sourceRoute":"johto:route-32","destinationRoute":"johto:ruins-of-alph","region":"Johto","fromArea":"Route 32","toArea":"Ruins of Alph","id":"handoff:johto:ruins-of-alph","from":"98","to":"113","labels":["Route 32 · Ruins of Alph gatehouse","Ruins of Alph"],"goals":[["items","great-ball"]]},
 {"sourceRoute":"johto:route-32","destinationRoute":"johto:union-cave","region":"Johto","fromArea":"Route 32","toArea":"Union Cave","id":"handoff:johto:union-cave","from":"36","to":"99","labels":["Route 32","Union Cave · 1F"],"goals":[["items","attack"],["items","hidden-ball"],["trainers","npc:johto:union-cave:daniel"]]},
 {"sourceRoute":"hoenn:granite-cave","destinationRoute":"hoenn:route-106","region":"Hoenn","fromArea":"Granite Cave","toArea":"Route 106","id":"handoff:hoenn:route-106","from":"24_7","to":"0_21","labels":["Granite Cave · 1F","Route 106"],"goals":[["trainers","npc:hoenn:route-106:fisherman-elliot"],["items","heart-scale"],["items","poke-ball"],["items","stardust"]]},
 {"sourceRoute":"hoenn:trainer-hill","destinationRoute":"hoenn:route-111","region":"Hoenn","fromArea":"Trainer Hill","toArea":"Route 111","id":"handoff:hoenn:route-111","from":"26_60","to":"0_26","labels":["Trainer Hill · section 26_60","Route 111"],"goals":[["trainers","npc:hoenn:route-111:winstrate-victor"],["trainers","npc:hoenn:route-111:aroma-lady-celina"],["trainers","npc:hoenn:route-111:camper-tyron"],["trainers","npc:hoenn:route-111:picnicker-bianca"],["trainers","npc:hoenn:route-111:kindler-hayden"],["items","elixir"]]},
 {"sourceRoute":"sinnoh:route-203","destinationRoute":"sinnoh:oreburgh-gate","region":"Sinnoh","fromArea":"Route 203","toArea":"Oreburgh Gate","id":"handoff:sinnoh:oreburgh-gate","from":"344","to":"258","labels":["Route 203","Oreburgh Gate · 1F"],"goals":[["items","rock-smash"]]},
 {"sourceRoute":"sinnoh:oreburgh-city","destinationRoute":"sinnoh:oreburgh-gate","region":"Sinnoh","fromArea":"Oreburgh City","toArea":"Oreburgh Gate","id":"handoff:sinnoh:oreburgh-gate","from":"45","to":"258","labels":["Oreburgh City","Oreburgh Gate · 1F"],"goals":[["trainers","npc:sinnoh:oreburgh-gate:curtis"],["trainers","npc:sinnoh:oreburgh-gate:diana"]]},
 {"sourceRoute":"kanto:cinnabar-island","destinationRoute":"kanto:pokemon-mansion","region":"Kanto","fromArea":"Cinnabar Island","toArea":"Pokémon Mansion","id":"handoff:kanto:pokemon-mansion","from":"3_8","to":"1_59","labels":["Cinnabar Island","Pokémon Mansion · 1F"],"goals":[["items","escape-rope-1"],["items","moon-stone-3"]]},
 {"sourceRoute":"johto:azalea-town","destinationRoute":"johto:ilex-forest","region":"Johto","fromArea":"Azalea Town","toArea":"Ilex Forest","id":"handoff:johto:ilex-forest","from":"100","to":"117","labels":["Azalea Town · Ilex Forest gatehouse","Ilex Forest · section 117"],"goals":[["items","cut"]]},
 {"sourceRoute":"kanto:underground-route-5-6","destinationRoute":"kanto:route-6","region":"Kanto","fromArea":"Underground Route 5-6","toArea":"Route 6","id":"handoff:kanto:route-6","from":"1_32","to":"3_24","labels":["Underground Path · South entrance","Route 6"],"sourceGroup":"Underground Path","goals":[["items","rare"],["items","sitrus"],["trainers","npc:kanto:route-6:bug-catcher-keigo"],["trainers","npc:kanto:route-6:bug-catcher-elijah"],["trainers","npc:kanto:route-6:picnicker-isabelle"],["trainers","npc:kanto:route-6:camper-jeff"]]},
 {"sourceRoute":"kanto:underground-route-7-8","destinationRoute":"kanto:route-7","region":"Kanto","fromArea":"Underground Route 7-8","toArea":"Route 7","id":"handoff:kanto:route-7","from":"1_33","to":"3_25","labels":["Underground Path · West entrance","Route 7"],"sourceGroup":"Underground Path","goals":[["items","wepear"]]},
 {"sourceRoute":"kanto:underground-route-7-8","destinationRoute":"kanto:route-8","region":"Kanto","fromArea":"Underground Route 7-8","toArea":"Route 8","id":"handoff:kanto:route-8","from":"1_35","to":"3_26","labels":["Underground Path · East entrance","Route 8"],"sourceGroup":"Underground Path","goals":[["trainers","npc:kanto:route-8:lass-julia"],["trainers","npc:kanto:route-8:gamer-rich"],["trainers","npc:kanto:route-8:lass-paige"],["trainers","npc:kanto:route-8:super-nerd-leslie"],["trainers","npc:kanto:route-8:lass-andrea"],["trainers","npc:kanto:route-8:lass-megan"],["trainers","npc:kanto:route-8:super-nerd-aidan"]]},
 {"sourceRoute":"johto:route-29","destinationRoute":"johto:route-46","region":"Johto","fromArea":"Route 29","toArea":"Route 46","from":"134","to":"48","labels":["Route 29 · section 134","Route 46"],"goals":[["items","x-speed"],["items","green"],["items","yellow"],["trainers","npc:johto:route-46:camper-ted"],["trainers","npc:johto:route-46:picnicker-erin"],["trainers","npc:johto:route-46:hiker-baily"]],"id":"handoff:johto:route-46","strictNative":true},
 {"sourceRoute":"sinnoh:oreburgh-gate","destinationRoute":"sinnoh:oreburgh-city","region":"Sinnoh","fromArea":"Oreburgh Gate","toArea":"Oreburgh City","from":"258","to":"45","labels":["Oreburgh Gate · 1F","Oreburgh City"],"goals":[["items","mine-dire"],["items","mine-scale"],["items","mine-pearl"],["items","worker-super"],["items","mine-shard"]],"id":"handoff:sinnoh:oreburgh-city","strictNative":true},
 {"sourceRoute":"johto:route-31","destinationRoute":"johto:violet-city","region":"Johto","fromArea":"Route 31","toArea":"Violet City","from":"97","to":"73","labels":["Route 31 · Violet gatehouse","Violet City"],"goals":[["items","gym-ball"],["items","yellow-apricorn"]],"id":"handoff:johto:violet-city","strictNative":true},
 {"sourceRoute":"johto:slowpoke-well","destinationRoute":"johto:azalea-town","region":"Johto","fromArea":"Slowpoke Well","toArea":"Azalea Town","from":"114","to":"74","labels":["Slowpoke Well · Entrance","Azalea Town"],"goals":[["items","full-heal"],["items","white-apricorn"]],"id":"handoff:johto:azalea-town","strictNative":true},
 {"sourceRoute":"johto:ilex-forest","destinationRoute":"johto:route-34","region":"Johto","fromArea":"Ilex Forest","toArea":"Route 34","from":"117","to":"171","labels":["Ilex Forest · section 117","Route 34 · section 171"],"goals":[["items","taunt"]],"id":"handoff:johto:route-34","strictNative":true},
 {"sourceRoute":"sinnoh:route-208","destinationRoute":"sinnoh:mt-coronet","region":"Sinnoh","fromArea":"Route 208","toArea":"Mt. Coronet","from":"354","to":"207","labels":["Route 208","Mt. Coronet · 1F south"],"goals":[["items","1f-1-energypowder-1"],["items","1f-1-revive-2"],["items","1f-1-stardust-3"]],"id":"handoff:sinnoh:mt-coronet","strictNative":true},
 {"sourceRoute":"johto:sprout-tower","destinationRoute":"johto:violet-city","region":"Johto","fromArea":"Sprout Tower","toArea":"Violet City","from":"110","to":"73","labels":["Sprout Tower · 1F","Violet City"],"goals":[["items","gym-ball"],["items","yellow-apricorn"]],"id":"handoff:johto:violet-city","strictNative":true},
 {"sourceRoute":"johto:burned-tower","destinationRoute":"johto:ecruteak-city","region":"Johto","fromArea":"Burned Tower","toArea":"Ecruteak City","from":"7","to":"78","labels":["Burned Tower · 1F","Ecruteak City"],"goals":[["items","ether"],["items","hyper"],["items","rare"],["items","ultra"]],"id":"handoff:johto:ecruteak-city","strictNative":true},
 {"sourceRoute":"sinnoh:snowpoint-temple","destinationRoute":"sinnoh:snowpoint-city","region":"Sinnoh","fromArea":"Snowpoint Temple","toArea":"Snowpoint City","from":"278","to":"165","labels":["Snowpoint Temple · section 278","Snowpoint City"],"goals":[["items","ultra-ball"],["items","rare-candy-gym"]],"id":"handoff:sinnoh:snowpoint-city","strictNative":true},
 {"sourceRoute":"sinnoh:mt-coronet","destinationRoute":"sinnoh:route-208","region":"Sinnoh","fromArea":"Mt. Coronet","toArea":"Route 208","from":"207","to":"354","labels":["Mt. Coronet · 1F south","Route 208"],"goals":[["items","great"],["items","tiny"],["items","keystone"],["trainers","npc:sinnoh:route-208:hiker-robert"],["trainers","npc:sinnoh:route-208:black-belt-kyle"],["trainers","npc:sinnoh:route-208:hiker-jonathan"],["trainers","npc:sinnoh:route-208:aroma-lady-hannah"],["trainers","npc:sinnoh:route-208:artist-william"],["trainers","npc:sinnoh:route-208:fisherman-cody"],["trainers","npc:sinnoh:route-208:hiker-alexander"]],"id":"handoff:sinnoh:route-208","strictNative":true}
].map(freezeRow));
const destinations=new Map(rows.map(r=>[r.sourceRoute+'|'+r.id,r.destinationRoute]));
function destination(sourceRoute,id){return destinations.get(sourceRoute+'|'+id)??null}
function candidate(region,fromArea,id,goal){
 return goal?.region===region&&rows.find(r=>r.region===region&&r.fromArea===fromArea&&r.id===id&&r.toArea===goal.area&&r.to===goal.section&&r.goals.some(([k,id])=>goal.kind===k&&goal.id===id))||null;
}

// Two reviewed reciprocal Unova gate chains from the v122 source register.
// These describe original doorways, not player position or verified travel.
const unovaGates=Object.freeze([[['Route 3',321,'0','321:0',6.5,54.5],['Nacrene Gate',27,null,'27:0',15.5,4.5],['Nacrene Gate',27,null,'27:1',1.5,4.5],['Nacrene City',16,'0','16:10',63.5,22.5]],
   [['Accumula Town',397,'0','397:5',.5,7.5],['Accumula Gate',320,null,'320:0',15.5,4.5],['Accumula Gate',320,null,'320:1',1.5,4.5],['Route 2',319,'0','319:0',25.5,39.5]]
  ].map(g=>Object.freeze(g.map(r=>Object.freeze(r)))));
const gateRouteIds=Object.freeze({'Accumula Town':'unova:accumula-town','Route 2':'unova:route-2','Route 3':'unova:route-3','Nacrene City':'unova:nacrene-city','Wellspring Cave':'unova:wellspring-cave','Pinwheel Forest':'unova:pinwheel-forest'});
function unovaGateHandoff(from,to){
 return unovaGates.some(g=>g[0][0]===from&&g[3][0]===to||g[3][0]===from&&g[0][0]===to)&&gateRouteIds[from]&&gateRouteIds[to]?{source:gateRouteIds[from],destination:gateRouteIds[to]}:null;
}
const gateItemGoals=Object.freeze({'Route 2':['west-potion','east-potion','east-ball'],'Route 3':['great-ball','potion','repel','antidote','pok-ball','awakening'],'Nacrene City':['revive','ultra'],'Wellspring Cave':['tm-detect','full-heal'],'Pinwheel Forest':['super1','ether1','potion1','net','antidote1','mushroom1','ball']});
// Both Guide and the canonical reference API must agree about the ordinary
// reciprocal edge. The original-map doors alone cannot establish access.
// The direct cave pairing is restricted to the known original outdoor and
// entrance-floor sections. Warp keys and coordinates come only from current
// native metadata, never a hardcoded or guessed tile.
const unovaDirectSections=Object.freeze([Object.freeze(['Route 3',321,'0']),Object.freeze(['Wellspring Cave',324,null]),Object.freeze(['Nacrene City',16,'0']),Object.freeze(['Pinwheel Forest',154,'0'])]);
const unovaDirectPairs=Object.freeze([Object.freeze(['Route 3','Wellspring Cave']),Object.freeze(['Nacrene City','Pinwheel Forest'])]);
function unovaDirectZonePair(from,to){
 return from===321&&to===324||from===324&&to===321||from===16&&to===154||from===154&&to===16;
}
function unovaDirectHandoff(from,to){
 if(!unovaDirectPairs.some(([a,b])=>a===from&&b===to||b===from&&a===to))return null;
 return {source:gateRouteIds[from],destination:gateRouteIds[to]};
}
function unovaHandoff(from,to){return unovaGateHandoff(from,to)||unovaDirectHandoff(from,to);}
function unovaRoutePair(source,dest){
 const gate=unovaHandoff(source?.name,dest?.name);
 if(!gate||source.region!=='Unova'||dest.region!=='Unova'||gate.source!==source.id||gate.destination!==dest.id)return null;
 const direct=(a,b)=>{
  const matches=Array.isArray(a.connections)?a.connections.filter(x=>x?.name===b.name&&(x.region||a.region)===a.region):[];
  return matches.length===1&&matches[0].referenceOnly!==true&&!matches[0].conditional&&!matches[0].oneWay&&Array.isArray(matches[0].requires)&&matches[0].requires.length===0;
 };
 return direct(source,dest)&&direct(dest,source)?{to:dest.name,key:JSON.stringify([source.id,'exits','handoff:'+dest.id])}:null;
}
function unovaGateRoutePair(source,dest){return unovaGateHandoff(source?.name,dest?.name)?unovaRoutePair(source,dest):null;}
function unovaDirectRoutePair(source,dest){return unovaDirectHandoff(source?.name,dest?.name)?unovaRoutePair(source,dest):null;}
function gatePickupKey(area,raw){
 const ids=Object.hasOwn(gateItemGoals,area)&&gateItemGoals[area];
 if(!ids||typeof raw!=='string'||raw.length>500)return null;
 return ids.find(id=>raw===JSON.stringify([gateRouteIds[area],'items',id]))||null;
}
function gatePickupRecord(area,raw,items){
 const id=gatePickupKey(area,raw),hits=Array.isArray(items)?items.filter(i=>i?.id===id):[],item=hits[0];
 return id&&hits.length===1&&['item','hidden'].includes(item.kind)&&Array.isArray(item.requires)&&item.requires.length===0&&!item.repeat&&!item.identityUnknown&&!item.stageUnresolved&&!item.reportedUnavailable&&!item.choiceGroup&&!item.derived?item:null;
}
function pickupDescriptor(area,raw,goal,end){
 const id=gatePickupKey(area,raw);
 return !!(id&&end&&goal?.region==='Unova'&&goal.area===area&&goal.kind==='items'&&goal.id===id&&String(end[1])===goal.section&&['item','hidden'].includes(goal.expected)&&typeof goal.key==='string'&&!goal.referenceMapOnly&&!goal.sharedMembers&&!goal.variantMembers&&!goal.sharedGuideTarget);
}
function gatePickupDescriptor(area,raw,goal){return pickupDescriptor(area,raw,goal,unovaGates.flatMap(g=>[g[0],g[3]]).find(r=>r[0]===area));}
function directPickupDescriptor(area,raw,goal){return pickupDescriptor(area,raw,goal,unovaDirectSections.find(r=>r[0]===area));}
function unovaDirectExit(from,to,ref){
 const handoff=unovaDirectHandoff(from,to);
 if(!handoff||ref?.region!=='Unova'||ref.area!==from||ref.requestedArea!==from||ref.routeId!==handoff.source)return false;
 const exits=Array.isArray(ref.guideDirectExits)?ref.guideDirectExits.filter(e=>e?.to===to):[];
 return exits.length===1&&exits[0].key===JSON.stringify([handoff.source,'exits','handoff:'+handoff.destination]);
}
function unovaDirectDeparture(from,to,raw,ref,goal){
 return !!(unovaDirectExit(from,to,ref)&&gatePickupRecord(from,raw,ref.collectibles)&&directPickupDescriptor(from,raw,goal));
}
function unovaDirectRescue(goal){
 return goal?.region==='Unova'&&goal.area==='Wellspring Cave'&&goal.section==='324'&&(
  goal.kind==='npcs'&&goal.id==='interaction:unova:wellspring-cave:cheren-rescue-dialogue'&&goal.key==='324:actor:0'&&goal.script===2000&&goal.expected==='interaction'||
  goal.kind==='rooms'&&goal.id==='plasma-wellspring-room'&&goal.roomOnly===true);
}
function pinwheelStoryArrival(goal){return goal?.region==='Unova'&&goal.area==='Pinwheel Forest'&&goal.section==='155'&&(goal.kind==='items'&&goal.id==='skull'&&goal.key==='155:actor:26'&&goal.script===2000&&goal.expected==='gift'||goal.kind==='rooms'&&goal.id==='plasma-pinwheel-room'&&goal.roomOnly===true);}
function unovaDirectGoal(source,raw,goal,ref){
 const handoff=unovaDirectHandoff(source,goal?.area);
 if(!handoff||raw!==JSON.stringify([handoff.source,'exits','handoff:'+handoff.destination])||!unovaDirectExit(goal.area,source,ref))return false;
 const key=JSON.stringify([handoff.destination,'items',goal.id]);
 return !!(unovaDirectRescue(goal)||source==='Nacrene City'&&pinwheelStoryArrival(goal)||gatePickupRecord(goal.area,key,ref.collectibles)&&directPickupDescriptor(goal.area,key,goal));
}
// A reviewed direct portal requires explicit unit size and reciprocal source
// evidence from the generated catalog. Missing proof or another competing
// warp (even from another floor) suppresses the reference.
function reviewedGuideUnitWarp(catalog,from,to){
 if(catalog?.version!=='v122'||!unovaDirectHandoff(from,to))return null;
 const find=(name,other)=>{
  const spec=unovaDirectSections.find(r=>r[0]===name),matches=(catalog.areas||[]).filter(a=>a.name===name);
  if(matches.length!==1)return null;
  const area=matches[0],views=area.views.filter(v=>v.kind==='native'&&v.zone===spec[1]&&(v.matrix??null)===spec[2]);
  if(views.length!==1)return null;
  const v=views[0],all=area.views.flatMap(w=>(w.markers||[]).filter(m=>m.destination?.name===other&&(m.type==='warp'||m.type==='adjacent'&&m.walkable===true)).map(m=>({v:w,m})));
  if(all.length!==1||all[0].v!==v)return null;
  const m=all[0].m;
  if(m.type!=='warp'||m.nativeUnitPortal!==true||m.conditional||m.oneWay||m.referenceMapOnly||
   m.footprint!==undefined&&(!Array.isArray(m.footprint)||m.footprint.length!==2||m.footprint[0]!==1||m.footprint[1]!==1)||
   typeof m.key!=='string'||!m.key.startsWith(v.zone+':')||!/^\d+:\d+$/.test(m.key)||typeof m.arrivalKey!=='string'||
   v.markers.filter(o=>o.key===m.key||(o.type==='warp'||o.type==='adjacent'&&o.walkable===true)&&o.x===m.x&&o.y===m.y).length!==1||
   ![m.x,m.y].every(x=>Number.isFinite(x)&&x*32%1===.5)||m.x<0||m.y<0||m.x>=v.w||m.y>=v.h)return null;
  if(!v.cells?.some(c=>m.x-.5/32>=c.x&&m.y-.5/32>=c.y&&m.x+.5/32<=c.x+c.size&&m.y+.5/32<=c.y+c.size))return null;
  return {area,v,m};
 };
 const a=find(from,to),b=find(to,from);
 if(!a||!b)return null;
 const connected=(p,q)=>{const d=p.m.destination;return d?.name===q.area.name&&d.zone===q.v.zone&&(d.matrix??null)===(q.v.matrix??null)&&p.m.arrivalKey===q.m.key&&Array.isArray(d.arrival)&&d.arrival.length===2&&d.arrival[0]===q.m.x&&d.arrival[1]===q.m.y&&q.area.views.filter(v=>v.zone===d.zone&&(d.matrix==null||v.matrix===d.matrix)).length===1;};
 return connected(a,b)&&connected(b,a)?{first:a,destination:b}:null;
}
// A mesh seam is not a warp, a gameplay-verified connection, or a regular
// clickable Map marker. Check the exact reciprocal proof emitted for the
// two named original-map views, including stale coverage and occupied tiles.
function reviewedGuideBoundary(catalog,from,to){
 if(catalog?.version!=='v122'||!unovaDirectPairs[1].includes(from)||!unovaDirectPairs[1].includes(to)||from===to)return null;
 const find=(name,other)=>{
  const spec=unovaDirectSections.find(r=>r[0]===name),areas=(catalog.areas||[]).filter(a=>a.name===name);
  if(areas.length!==1)return null;
  const area=areas[0],views=area.views.filter(v=>v.kind==='native'&&v.zone===spec[1]&&v.matrix===spec[2]);
  if(views.length!==1||area.views.some(v=>(v.markers||[]).some(m=>m.destination?.name===other&&(m.type==='warp'||m.type==='adjacent'&&m.walkable===true))))return null;
  const v=views[0],m=v.guideBoundary;
  if(!m||m.type!=='boundary'||m.key!=='guide-boundary:'+v.zone||m.destination?.name!==other||m.destination.matrix!=='0'||m.conditional!==false||m.referenceMapOnly===true||
   !Array.isArray(m.origin)||m.origin.length!==2||!m.origin.every(Number.isInteger)||!Array.isArray(m.worldTile)||m.worldTile.length!==2||!m.worldTile.every(Number.isInteger)||!Number.isFinite(m.elevation)||
   ![m.x,m.y].every(n=>Number.isFinite(n)&&n*32%1===.5)||m.x<0||m.y<0||m.x>=v.w||m.y>=v.h||
   m.worldTile[0]!==m.origin[0]*32+m.x*32-.5||m.worldTile[1]!==m.origin[1]*32+m.y*32-.5)return null;
  if(v.cells?.filter(c=>c.size===1&&m.x>=c.x&&m.y>=c.y&&m.x<c.x+1&&m.y<c.y+1).length!==1)return null;
  if((v.markers||[]).some(o=>{
   if(o.key===m.key)return true;
   if(!['actor','interactable','warp'].includes(o.type))return false;
   const [w,h]=o.type==='warp'&&Array.isArray(o.footprint)?o.footprint:[1,1];
   return m.x>=o.x&&m.x<o.x+w/32&&m.y>=o.y&&m.y<o.y+h/32;
  }))return null;
  return {area,v,m};
 };
 const a=find(from,to),b=find(to,from);
 if(!a||!b||a.m.elevation!==b.m.elevation||Math.abs(a.m.worldTile[0]-b.m.worldTile[0])+Math.abs(a.m.worldTile[1]-b.m.worldTile[1])!==1)return null;
 const match=(p,q)=>p.m.destination.zone===q.v.zone&&p.m.arrivalKey===q.m.key&&Array.isArray(p.m.destination.arrival)&&p.m.destination.arrival.length===2&&p.m.destination.arrival[0]===q.m.x&&p.m.destination.arrival[1]===q.m.y;
 return match(a,b)&&match(b,a)?{first:a,destination:b,boundary:true}:null;
}
// Specifically approved original 2×1-to-unit Wellspring portal. The
// wider source side is not a general relaxation of unit portal validation.
function reviewedWellspringDoor(catalog,from,to){
 if(catalog?.version!=='v122'||!((from==='Route 3'&&to==='Wellspring Cave')||(to==='Route 3'&&from==='Wellspring Cave')))return null;
 const specs=[['Route 3',321,'0','321:3',7.5,10.5,[1,2]],['Wellspring Cave',324,null,'324:0',30.5,5.5,[1,1]]];
 const rows=specs.map(([name,zone,matrix,key,x,y,footprint],i)=>{const other=specs[1-i],areas=(catalog.areas||[]).filter(a=>a.name===name);if(areas.length!==1)return null;const area=areas[0],views=area.views.filter(v=>v.kind==='native'&&v.zone===zone&&(v.matrix??null)===matrix);if(views.length!==1)return null;const v=views[0],matches=area.views.flatMap(w=>(w.markers||[]).filter(m=>m.destination?.name===other[0]&&(m.type==='warp'||m.type==='adjacent'&&m.walkable===true)).map(m=>({v:w,m})));if(matches.length!==1||matches[0].v!==v)return null;const m=matches[0].m;
  if(m.type!=='warp'||m.key!==key||m.wellspringStoryDoor!==true||m.conditional||m.oneWay||m.referenceMapOnly||m.requires?.length||m.x!==x/32||m.y!==y/32||m.arrivalKey!==other[3]||m.destination.zone!==other[1]||(m.destination.matrix??null)!==other[2]||JSON.stringify(m.destination.arrival)!==JSON.stringify([other[4]/32,other[5]/32])||JSON.stringify(m.footprint??[1,1])!==JSON.stringify(footprint)||v.markers.filter(n=>n.key===key).length!==1)return null;
  if(!Array.from({length:footprint[1]},(_,j)=>j).every(j=>v.cells?.some(c=>c.size===1&&m.x>=c.x&&m.x<c.x+1&&m.y+j/32>=c.y&&m.y+j/32<c.y+1))||v.markers.some(n=>n!==m&&(n.type==='warp'||n.type==='adjacent'&&n.walkable===true)&&Number.isFinite(n.x)&&Number.isFinite(n.y)&&n.x<m.x+1/32&&n.x+(n.footprint?.[0]||1)/32>m.x&&n.y<m.y+footprint[1]/32&&n.y+(n.footprint?.[1]||1)/32>m.y))return null;
  return {area,v,m};
 });if(rows.some(x=>!x)||rows.some(x=>x.v.guideBoundary))return null;const i=from==='Route 3'?0:1;return {first:rows[i],destination:rows[1-i]};
}
// A complete original west-road aperture has two independent hitboxes,
// not the entire shared boundary. Select the primary four-tile lane only
// when both groups and their exact reciprocal coordinates remain present.
function reviewedNacreneRoad(catalog,from,to){
 const names=['Nacrene City','Pinwheel Forest'],zones=[16,154],groups=[[10,10,10],[12,15,13]];
 if(catalog?.version!=='v122'||!names.includes(from)||!names.includes(to)||from===to)return null;
 const key=(i,row)=>'verified:'+(i?'pinwheel-east:':'nacrene-west:')+row,point=(i,row)=>[(i?31.5:.5)/32,(row+.5)/32];
 const rows=names.map((name,i)=>{
  const areas=(catalog.areas||[]).filter(a=>a.name===name);if(areas.length!==1)return null;
  const area=areas[0],views=area.views.filter(v=>v.kind==='native'&&v.zone===zones[i]&&v.matrix==='0');
  if(views.length!==1||views[0].guideBoundary)return null;const v=views[0],matches=area.views.flatMap(w=>(w.markers||[]).filter(m=>m.destination?.name===names[1-i]&&(m.type==='warp'||m.type==='adjacent'&&m.walkable===true)).map(m=>({v:w,m})));
  if(matches.length!==2||matches.some(x=>x.v!==v))return null;
  const road=groups.map(([lo,hi,row])=>{
   const mark=matches.filter(x=>x.m.key===key(i,row)),m=mark[0]?.m,p=point(i,row),back=point(1-i,row);
   if(mark.length!==1||v.markers.filter(x=>x.key===m.key).length!==1||m.type!=='adjacent'||m.nativeSeam!==true||m.sourceReference!==true||m.nacrenePinwheelLane!==row||m.conditional!==false||m.referenceMapOnly||m.oneWay||m.requires?.length||m.x!==p[0]||m.y!==p[1]||JSON.stringify(m.hitbox)!==JSON.stringify([i?31/32:0,lo/32,i?1:1/32,(hi+1)/32])||m.destination?.zone!==zones[1-i]||m.destination.matrix!=='0'||m.arrivalKey!==key(1-i,row)||JSON.stringify(m.destination.arrival)!==JSON.stringify(back))return null;
   for(let y=lo;y<=hi;y++){const [px,py]=point(i,y);if(v.cells?.filter(c=>c.size===1&&px>=c.x&&px<c.x+1&&py>=c.y&&py<c.y+1).length!==1||v.markers.some(n=>n!==m&&['actor','interactable','warp'].includes(n.type)&&Number.isFinite(n.x)&&Number.isFinite(n.y)&&px>=n.x-.5/32&&px<n.x+((n.footprint?.[0]||1)-.5)/32&&py>=n.y-.5/32&&py<n.y+((n.footprint?.[1]||1)-.5)/32))return null;}
   return {area,v,m};
  });return road.every(Boolean)?road:null;
 });if(rows.some(x=>!x))return null;
 const i=names.indexOf(from);return {first:rows[i][1],destination:rows[1-i][1]};
}
// Complete, explicitly source-proved Driftveil apertures. Never infer
// a wider crossing, a different seasonal view, or a Route 6 cave seam.
const driftveilRoadSpecs=[
 [['Cold Storage',191,'verified:cold-storage-north',17.5,.5,[15,0,20,1]],['Driftveil City',96,'verified:driftveil-south',17.5,63.5,[15,63,20,64]]],
 [['Driftveil City',96,'verified:driftveil-west',.5,20.5,[0,20,1,22]],['Route 6',331,'verified:route6-east',63.5,52.5,[63,52,64,54]]]
];
function reviewedDriftveilRoad(catalog,from,to){
 if(catalog?.version!=='v122'||from===to)return null;
 const pair=driftveilRoadSpecs.flatMap(p=>[p,[p[1],p[0]]]).find(([a,b])=>a[0]===from&&b[0]===to);if(!pair)return null;
 const find=(s,t)=>{
  const [name,zone,key,x,y,box]=s,[other,target,back,bx,by]=t,areas=(catalog.areas||[]).filter(a=>a.name===name),area=areas[0];if(areas.length!==1)return null;
  const views=area.views.filter(v=>v.kind==='native'&&v.zone===zone&&v.matrix==='0'),v=views[0];if(views.length!==1)return null;
  const matches=area.views.filter(w=>w.kind==='native'&&w.matrix==='0').flatMap(w=>w.markers.filter(m=>m.destination?.name===other&&(m.type==='warp'||m.type==='adjacent'&&m.walkable===true)).map(m=>({v:w,m}))),m=matches[0]?.m;
  if(matches.length!==1||matches[0].v!==v||v.markers.filter(n=>n.key===key).length!==1||m.key!==key||m.type!=='adjacent'||m.nativeSeam!==true||m.sourceReference!==true||m.driftveilRoad!==true||m.walkable!==true||m.conditional!==false||m.referenceMapOnly||m.oneWay||m.requires?.length||m.x!==x/32||m.y!==y/32||JSON.stringify(m.hitbox)!==JSON.stringify(box.map(n=>n/32))||m.arrivalKey!==back||m.destination.zone!==target||m.destination.matrix!=='0'||JSON.stringify(m.destination.arrival)!==JSON.stringify([bx/32,by/32]))return null;
  for(let px=box[0]+.5;px<box[2];px++)for(let py=box[1]+.5;py<box[3];py++){const x=px/32,y=py/32;if(v.cells.filter(c=>c.size===1&&x>=c.x&&x<c.x+1&&y>=c.y&&y<c.y+1).length!==1||v.markers.some(n=>n!==m&&['actor','interactable','warp'].includes(n.type)&&x>=n.x-.5/32&&x<n.x+((n.footprint?.[0]||1)-.5)/32&&y>=n.y-.5/32&&y<n.y+((n.footprint?.[1]||1)-.5)/32))return null;}
  return {area,v,m,i:area.views.indexOf(v)};
 };
 const a=find(pair[0],pair[1]),b=find(pair[1],pair[0]);return a&&b?{first:a,destination:b}:null;
}
function reviewedGuideDirect(catalog,from,to){
 const warp=reviewedGuideUnitWarp(catalog,from,to);
 if(warp&&(warp.first.v.guideBoundary||warp.destination.v.guideBoundary))return null;
 return warp||reviewedWellspringDoor(catalog,from,to)||reviewedNacreneRoad(catalog,from,to)||reviewedGuideBoundary(catalog,from,to);
}
function unovaGateGoal(source,raw,goal){
 const handoff=unovaGateHandoff(source,goal?.area);
 if(!handoff||goal.region!=='Unova'||raw!==JSON.stringify([handoff.source,'exits','handoff:'+handoff.destination]))return false;
 const end=unovaGates.flatMap(g=>[g[0],g[3]]).find(r=>r[0]===goal.area);
 if(String(end[1])!==goal.section)return false;
 return goal.area==='Route 2'&&goal.kind==='rooms'&&goal.id==='mmo-unova-gift-319-mom-shoes'||goal.area==='Nacrene City'&&goal.kind==='trainers'&&goal.id==='npc:unova:nacrene-city:n'&&goal.expected==='unova-story-landmark'&&goal.key==='16:11'||gatePickupDescriptor(goal.area,JSON.stringify([handoff.destination,'items',goal.id]),goal);
}
function unovaGateDeparture(from,to,raw,ref,goal){
 const handoff=unovaGateHandoff(from,to);
 if(!handoff||ref?.region!=='Unova'||ref.area!==from||ref.requestedArea!==from||ref.routeId!==handoff.source)return false;
 const exits=Array.isArray(ref.guideGateExits)?ref.guideGateExits.filter(e=>e?.to===to):[];
 return !!(exits?.length===1&&exits[0].key===JSON.stringify([handoff.source,'exits','handoff:'+handoff.destination])&&gatePickupRecord(from,raw,ref.collectibles)&&gatePickupDescriptor(from,raw,goal));
}
function reviewedGuideGate(catalog,from,to){
  if(catalog?.version!=='v122')return null;
  const gates=unovaGates;
  const match=gates.find(g=>g[0][0]===from&&g[3][0]===to||g[3][0]===from&&g[0][0]===to);
  if(!match)return null;
  const ends=match[0][0]===from?match:[...match].reverse();
  const find=([name,zone,matrix,key,x,y])=>{
   const areas=(catalog.areas||[]).filter(a=>a.name===name);if(areas.length!==1)return null;
   const views=(areas[0].views||[]).filter(v=>v.kind==='native'&&v.zone===zone&&(v.matrix??null)===matrix);if(views.length!==1)return null;
   const v=views[0],markers=(v.markers||[]).filter(m=>m.key===key);if(markers.length!==1)return null;
   const m=markers[0];
   if(v.markers.some(o=>o!==m&&o.type==='warp'&&o.x===m.x&&o.y===m.y))return null;
   if(m.type!=='warp'||m.conditional||m.oneWay||m.x!==x/32||m.y!==y/32||m.footprint?.length!==2||m.footprint[0]!==1||m.footprint[1]!==3)return null;
   if(![0,1,2].every(j=>{const px=m.x-.5/32,py=m.y-.5/32+j/32;return px>=0&&py>=0&&px<v.w&&py<v.h&&v.cells?.some(c=>px>=c.x&&py>=c.y&&px<c.x+c.size&&py<c.y+c.size)}))return null;
   return {area:areas[0],v,m};
  };
  const rows=ends.map(find);if(rows.some(x=>!x)||rows[1].v!==rows[2].v)return null;
  const connected=(a,b)=>{
   const d=a.m.destination;
   if(!d||d.name!==b.area.name||d.zone!==b.v.zone||(d.matrix??null)!==(b.v.matrix??null)&&d.matrix!=null||a.m.arrivalKey!==b.m.key||d.arrival?.length!==2||d.arrival[0]!==b.m.x||d.arrival[1]!==b.m.y)return false;
   const matches=b.area.views.filter(v=>v.zone===d.zone&&(d.matrix==null||v.matrix===d.matrix));
   return matches.length===1&&matches[0]===b.v;
  };
  if(!connected(rows[0],rows[1])||!connected(rows[1],rows[0])||!connected(rows[2],rows[3])||!connected(rows[3],rows[2]))return null;
  // A newly present direct doorway competes with this through-gate reference.
  if([[rows[0],rows[3]],[rows[3],rows[0]]].some(([a,b])=>a.area.views.some(v=>(v.markers||[]).some(m=>m.destination?.name===b.area.name&&(m.type==='warp'||m.type==='adjacent'&&m.walkable===true)))))return null;
  return {first:rows[0],entry:rows[1],second:rows[2],destination:rows[3]};
 }

// Find a unique shortest chain in a small, already validated doorway graph.
// Edges are references, not proof that a player can currently traverse them.
// Never pick between equally short alternatives or silently skip floors.
function uniqueDoorChain(nodes,from,to,edge){
 if(!Array.isArray(nodes)||nodes.length<2||nodes.length>24||new Set(nodes).size!==nodes.length||!nodes.includes(from)||!nodes.includes(to)||from===to)return null;
 const queue=[from],distance=new Map([[from,0]]),ways=new Map([[from,1]]),parent=new Map();
 for(let i=0;i<queue.length;i++){
  const a=queue[i],n=distance.get(a)+1;
  if(distance.has(to)&&n>distance.get(to))break;
  for(const b of nodes){
   if(a===b||distance.has(b)&&distance.get(b)<n)continue;
   const pair=edge(a,b);if(!pair)continue;
   if(!distance.has(b)){distance.set(b,n);ways.set(b,ways.get(a));parent.set(b,{from:a,to:b,pair});queue.push(b)}
   else if(distance.get(b)===n)ways.set(b,Math.min(2,ways.get(b)+ways.get(a)));
  }
 }
 if(ways.get(to)!==1)return null;
 const result=[];for(let b=to;b!==from;){const row=parent.get(b);if(!row)return null;result.unshift(row);b=row.from}
 return result.length<=8?result:null;
}
// These original gate apertures are larger than one tile. Permit only
// the reviewed reciprocal pairs, never an arbitrary multi-tile portal.
const wideGateSpecs=[
 [['Castelia Gate',51,null,'51:1',4.5,1.5,3,1],['Route 4',326,'0','326:1',45.5,119.5,3,1]],
 [['Route 4',326,'0','326:0',45.5,9.5,3,1],['Nimbasa Gate',90,null,'90:1',4.5,14.5,3,1]],
 [['Nimbasa Gate',90,null,'90:0',4.5,1.5,3,1],['Nimbasa City',62,'0','62:0',45.5,63.5,3,1]],
 [['Nimbasa City',62,'0','62:1',.5,21.5,1,3],['Nimbasa Gate',91,null,'91:0',15.5,4.5,1,3]],
 [['Nimbasa Gate',91,null,'91:1',1.5,4.5,1,3],['Route 5',329,'0','329:0',57.5,21.5,1,3]],
 [['Nimbasa City',62,'0','62:4',52.5,44.5,1,5],['Nimbasa City',64,null,'64:0',9.5,12.5,1,4]],
 [['Nimbasa City',64,null,'64:1',39.5,10.5,1,1],['Nimbasa City',63,null,'63:0',13.5,45.5,3,1]],
 [['Route 5',329,'0','329:1',9.5,15.5,1,3],['Driftveil Drawbridge',253,null,'253:1',180.5,12.5,1,7]],
 [['Driftveil Drawbridge',253,null,'253:0',11.5,12.5,1,7],['Driftveil City',96,'0','96:0',86.5,47.5,1,3]],
 [['Cold Storage',191,'0','191:0',4.5,24.5,1,1],['Cold Storage',192,null,'192:0',7.5,31.5,3,1]],
 [['Cold Storage',192,null,'192:1',5.5,7.5,1,1],['Cold Storage',193,null,'193:0',3.5,17.5,3,1]],
 [['Driftveil City',96,'0','96:9',52.5,16.5,1,1],['Driftveil City',98,null,'98:0',6.5,15.5,3,1]],
 [['Route 7',337,'0','337:0',11.5,8.5,1,1],['Celestial Tower',338,null,'338:0',15.5,28.5,3,1]],
 [['Mistralton City',107,'0','107:2',14.5,12.5,1,1],['Mistralton City',108,null,'108:0',14.5,40.5,3,1]],
 [['Icirrus City',113,'0','113:3',11.5,7.5,3,1],['Icirrus City',114,null,'114:0',16.5,63.5,3,1]],
 [['Dragonspiral Tower',205,'0','205:0',19.5,13.5,2,1],['Dragonspiral Tower',206,null,'206:0',21.5,19.5,2,1]],
 [['Dragonspiral Tower',206,null,'206:1',21.5,2.5,2,1],['Dragonspiral Tower',207,null,'207:0',14.5,30.5,1,1]],
 [['Dragonspiral Tower',207,null,'207:1',25.5,.5,1,1],['Dragonspiral Tower',208,null,'208:0',15.5,26.5,1,1]],
 [['Dragonspiral Tower',212,null,'212:1',9.5,24.5,1,1],['Dragonspiral Tower',213,null,'213:0',11.5,24.5,1,1]],
 [['Desert Resort',157,'0','157:0',18.5,8.5,3,1],['Route Gate',159,null,'159:0',4.5,14.5,3,1]],
 [['Route Gate',159,null,'159:1',4.5,1.5,3,1],['Desert Resort',158,null,'158:0',82.5,83.5,3,1]],
 [['Desert Resort',158,null,'158:1',61.5,29.5,1,1],['Relic Castle',160,null,'160:2',24.5,24.5,1,1]],
 [['Route 8',345,'0','345:0',52.5,20.5,1,1],['Bridge Gate',347,null,'347:0',1.5,7.5,1,3]],
 [['Bridge Gate',347,null,'347:1',15.5,8.5,1,1],['Tubeline Bridge',254,null,'254:0',7.5,159.5,18,1]],
 [['Tubeline Bridge',254,null,'254:1',7.5,32.5,18,1],['Bridge Gate',349,null,'349:0',.5,8.5,1,1]],
 [['Bridge Gate',349,null,'349:1',14.5,7.5,1,3],['Route 9',348,'0','348:0',15.5,15.5,1,1]],
 [['Route 8',307,'175','307:0',50.5,20.5,1,1],['Tubeline Bridge',302,null,'302:0',15.5,158.5,1,1]],
 [['Tubeline Bridge',302,null,'302:1',15.5,33.5,1,1],['Route 9',308,'175','308:0',16.5,15.5,1,1]],
 [['Route 9',348,'0','348:1',57.5,14.5,1,3],['Opelucid Gate',131,null,'131:0',1.5,4.5,1,3]],
 [['Opelucid Gate',131,null,'131:1',15.5,4.5,1,3],['Opelucid City',120,'0','120:0',.5,46.5,1,3]],
 [['Route 9',308,'175','308:1',54.5,15.5,1,1],['Opelucid City',293,'175','293:0',3.5,47.5,1,1]],
 [['Opelucid City',120,'0','120:3',34.5,31.5,1,1],['Opelucid City',123,null,'123:0',8.5,14.5,3,1]],
 [['Opelucid City',120,'0','120:2',21.5,16.5,1,1],['Opelucid City',121,null,'121:0',26.5,50.5,3,1]],
 [['Opelucid City',120,'0','120:8',46.5,6.5,3,1],['Opelucid Gate',132,null,'132:0',4.5,14.5,3,1]],
 [['Opelucid Gate',132,null,'132:1',4.5,1.5,3,1],['Route 10',355,'0','355:0',14.5,31.5,3,1]],
 [['Route 10',355,'0','355:1',82.5,11.5,1,1],['Route 10',356,null,'356:0',14.5,25.5,3,1]],
 [['Route 10',356,null,'356:1',13.5,7.5,5,1],['Route 10',357,null,'357:0',13.5,21.5,5,1]],
 [['Route 10',357,null,'357:1',13.5,7.5,5,1],['Route 10',358,null,'358:0',13.5,21.5,5,1]],
 [['Route 10',358,null,'358:1',13.5,7.5,5,1],['Route 10',359,null,'359:0',15.5,21.5,1,1]],
 [['Route 10',359,null,'359:1',13.5,7.5,5,1],['Route 10',360,null,'360:0',13.5,21.5,5,1]],
 [['Route 10',360,null,'360:1',13.5,7.5,3,1],['Route 10',361,null,'361:0',13.5,21.5,3,1]],
 [['Route 10',361,null,'361:1',13.5,7.5,5,1],['Route 10',362,null,'362:0',14.5,21.5,3,1]],
 [['Route 10',362,null,'362:1',13.5,7.5,5,1],['Route 10',363,null,'363:0',13.5,21.5,5,1]],
 [['Route 10',363,null,'363:1',13.5,7.5,5,1],['Route 10',364,null,'364:0',13.5,21.5,5,1]],
 [['Pokémon League',139,null,'139:0',30.5,11.5,1,1],["N's Castle",264,null,'264:1',25.5,20.5,1,1]],
 [["N's Castle",264,null,'264:0',43.5,4.5,1,4],["N's Castle",265,null,'265:0',6.5,14.5,1,4]],
 [["N's Castle",265,null,'265:1',42.5,8.5,1,4],["N's Castle",269,null,'269:0',42.5,14.5,1,4]],
 [["N's Castle",269,null,'269:4',6.5,8.5,1,4],["N's Castle",273,null,'273:0',6.5,14.5,1,4]],
 [["N's Castle",273,null,'273:4',42.5,8.5,1,4],["N's Castle",277,null,'277:0',42.5,14.5,1,3]],
 [["N's Castle",277,null,'277:1',23.5,8.5,3,1],["N's Castle",278,null,'278:0',15.5,60.5,3,1]]
];
function unovaWideGatePair(catalog,source,sourceZone,destination,destinationZone){
 if(catalog?.version!=='v122'||!Array.isArray(catalog.areas))return null;
 const rows=wideGateSpecs.flatMap(pair=>[pair,[pair[1],pair[0]]]).filter(([a,b])=>a[0]===source&&a[1]===sourceZone&&b[0]===destination&&b[1]===destinationZone);
 if(rows.length!==1)return null;
 const find=(s,t)=>{
  const [name,zone,matrix,key,x,y,w,h]=s,[other,target,tm,back,bx,by]=t,areas=catalog.areas.filter(a=>a.name===name),area=areas[0];
  if(areas.length!==1||!Array.isArray(area.views))return null;
  const views=area.views.filter(v=>v.kind==='native'&&v.zone===zone&&(v.matrix??null)===matrix),v=views[0];if(views.length!==1||!Array.isArray(v.markers)||!Array.isArray(v.cells))return null;
  const out=v.markers.filter(m=>m.type==='warp'&&m.destination?.name===other&&m.destination.zone===target),hits=v.markers.filter(m=>m.key===key),m=hits[0];
  // Tubeline's two standard gate groups have a reciprocal central tile and
  // two explicitly one-way flanking tiles with the same bridge destination.
  // Only these exact groups may have more than one outgoing native record.
  const bridgeFlanks=key==='347:1'&&back==='254:0'?['347:2','347:3']:key==='349:0'&&back==='254:1'?['349:2','349:3']:null;
  // Exact original split at the fifth badge room: a wide central
  // reciprocal portal and a different reciprocal side lane plus one
  // one-way tile. Validate all identities but use only the central anchor.
  const badgeSplit=key==='360:1'&&back==='361:0'?[['360:2',16.5,7.5,'361:2',16.5,21.5,false],['360:3',17.5,7.5,'361:2',16.5,21.5,true]]:key==='361:0'&&back==='360:1'?[['361:2',16.5,21.5,'360:2',16.5,7.5,false]]:null;
  const exactGroup=badgeSplit?out.length===badgeSplit.length+1&&out.includes(m)&&badgeSplit.every(([id,x,y,k,bx,by,oneWay])=>{const found=out.filter(n=>n.key===id),n=found[0];return found.length===1&&v.markers.filter(p=>p.key===id).length===1&&!!n.oneWay===oneWay&&n.conditional===false&&!n.referenceMapOnly&&!n.requires?.length&&n.x===x/32&&n.y===y/32&&JSON.stringify(n.footprint??[1,1])==='[1,1]'&&n.arrivalKey===k&&(n.destination.matrix??null)===tm&&JSON.stringify(n.destination.arrival)===JSON.stringify([bx/32,by/32]);}):bridgeFlanks?out.length===3&&out.includes(m)&&bridgeFlanks.every((id,i)=>{const found=out.filter(n=>n.key===id),n=found[0];return found.length===1&&v.markers.filter(p=>p.key===id).length===1&&n.oneWay===true&&n.conditional===false&&!n.referenceMapOnly&&!n.requires?.length&&n.x===x/32&&n.y===(y+(i?1:-1))/32&&JSON.stringify(n.footprint??[1,1])==='[1,1]'&&n.arrivalKey===back&&(n.destination.matrix??null)===tm&&JSON.stringify(n.destination.arrival)===JSON.stringify([bx/32,by/32]);}):out.length===1&&out[0]===m;
  if(hits.length!==1||!exactGroup||m.type!=='warp'||m.conditional!==false||m.oneWay||m.referenceMapOnly||m.reciprocal===false||m.requires!==undefined&&(!Array.isArray(m.requires)||m.requires.length)||m.x!==x/32||m.y!==y/32||JSON.stringify(m.footprint??[1,1])!==JSON.stringify([w,h])||m.arrivalKey!==back||(m.destination.matrix??null)!==tm||JSON.stringify(m.destination.arrival)!==JSON.stringify([bx/32,by/32]))return null;
  for(let dx=0;dx<w;dx++)for(let dy=0;dy<h;dy++)if(v.cells.filter(c=>c.size===1&&m.x+dx/32>=c.x&&m.x+dx/32<c.x+1&&m.y+dy/32>=c.y&&m.y+dy/32<c.y+1).length!==1)return null;
  if(v.markers.some(n=>{if(n===m||n.type!=='warp'||![n.x,n.y].every(Number.isFinite))return false;const f=Array.isArray(n.footprint)&&n.footprint.length===2&&n.footprint.every(k=>Number.isSafeInteger(k)&&k>0&&k<=32)?n.footprint:[1,1];return n.x<m.x+w/32&&n.x+f[0]/32>m.x&&n.y<m.y+h/32&&n.y+f[1]/32>m.y;}))return null;
  return {area,v,m,i:area.views.indexOf(v)};
 };
 const [s,t]=rows[0],a=find(s,t),b=find(t,s);return a&&b?{first:a,destination:b}:null;
}
// Exact original Chargestone Cave unit doors, including the two distinct
// B1F staircases. A same-room pair is not a verified continuous walk.
const chargestoneDoors=[
 [['Chargestone Cave',194,'0','194:0',11.5,19.5],['Chargestone Cave',195,null,'195:0',7.5,60.5]],
 [['Chargestone Cave',195,null,'195:3',22.5,42.5],['Chargestone Cave',196,null,'196:0',23.5,10.5]],
 [['Chargestone Cave',196,null,'196:1',61.5,18.5],['Chargestone Cave',195,null,'195:2',66.5,50.5]],
 [['Chargestone Cave',195,null,'195:1',75.5,5.5],['Mistralton City',107,'0','107:5',39.5,55.5]]
];
const twistDoors=[
 [['Twist Mountain',198,'0','198:0',12.5,10.5],['Twist Mountain',200,null,'200:0',4.5,61.5]],
 [['Twist Mountain',201,null,'201:7',56.5,9.5],['Twist Mountain',202,null,'202:6',42.5,6.5]],
 [['Twist Mountain',202,null,'202:3',61.5,14.5],['Icirrus City',113,'0','113:4',10.5,48.5]],
 [['Twist Mountain',298,'175','298:0',12.5,11.5],['Icirrus City',292,'175','292:0',11.5,48.5]]
];
const unovaVictoryDoors=[
 [['Victory Road',215,null,'215:1',16.5,24.5],['Victory Road',216,null,'216:0',12.5,10.5]],
 [['Victory Road',220,null,'220:1',3.5,16.5],['Victory Road',219,null,'219:0',11.5,14.5]],
 [['Victory Road',219,null,'219:2',7.5,4.5],['Victory Road',221,null,'221:1',7.5,4.5]],
 [['Victory Road',222,null,'222:1',11.5,3.5],['Victory Road',223,null,'223:2',5.5,4.5]],
 [['Victory Road',223,null,'223:1',11.5,13.5],['Victory Road',224,null,'224:2',8.5,18.5]],
 [['Victory Road',224,null,'224:1',13.5,6.5],['Victory Road',225,null,'225:1',5.5,12.5]],
 [['Victory Road',225,null,'225:2',7.5,4.5],['Victory Road',226,null,'226:2',18.5,16.5]],
 [['Victory Road',227,null,'227:1',12.5,12.5],['Victory Road',228,null,'228:2',13.5,4.5]]
];
function reviewedUnovaVictoryDoor(catalog,key){return reviewedStoryUnitDoor(catalog,key,unovaVictoryDoors);}
// Source partial exits identify the original cliff exterior but not an
// arrival tile. The two southern 6F doors remain distinct; the eastern
// one matches the walkthrough direction, not a measured access state.
function reviewedUnovaVictoryPartialExit(catalog,key){
 if(catalog?.version!=='v122'||!Array.isArray(catalog.areas))return null;
 const specs=[['216:1',216,5.5,18.5],['221:0',221,8.5,10.5],['226:1',226,23.5,22.5],['228:0',228,9.5,10.5]],spec=specs.find(r=>r[0]===key);if(!spec)return null;
 const aa=catalog.areas.filter(a=>a.name==='Victory Road'),area=aa[0];if(aa.length!==1)return null;
 const vv=area.views.filter(v=>v.zone===spec[1]&&v.matrix==null&&v.kind==='native'),dest=area.views.filter(v=>v.zone===214&&v.matrix==null&&v.kind==='native');if(vv.length!==1||dest.length!==1)return null;
 const v=vv[0],hits=v.markers.filter(m=>m.key===key),m=hits[0];if(hits.length!==1||m.type!=='warp'||m.conditional!==false||m.oneWay||m.referenceMapOnly||m.requires?.length||m.x!==spec[2]/32||m.y!==spec[3]/32||JSON.stringify(m.footprint??[1,1])!=='[1,1]'||m.destination?.name!==area.name||m.destination.zone!==214||m.destination.matrix!=null||m.destination.arrival!=null||m.arrivalKey!=null||v.markers.filter(n=>n.type==='warp'&&n.x===m.x&&n.y===m.y).length!==1||v.cells.filter(c=>c.size===1&&m.x>=c.x&&m.x<c.x+1&&m.y>=c.y&&m.y<c.y+1).length!==1)return null;
 return {area,v,m,i:area.views.indexOf(v),destination:dest[0]};
}
const relicDoors=[
 [['Relic Castle',160,null,'160:0',7.5,20.5],['Relic Castle',161,null,'161:2',18.5,19.5]],
 [['Relic Castle',161,null,'161:1',19.5,4.5],['Relic Castle',162,null,'162:0',13.5,7.5]],
 [['Relic Castle',162,null,'162:1',8.5,7.5],['Relic Castle',163,null,'163:0',15.5,5.5]],
 [['Relic Castle',163,null,'163:1',10.5,5.5],['Relic Castle',164,null,'164:0',12.5,6.5]],
 [['Relic Castle',164,null,'164:1',6.5,6.5],['Relic Castle',165,null,'165:0',7.5,7.5]]
];
// The final badge-room exit names Victory Road section 214, but the
// original rendered reciprocal anchor is missing. Do not invent a landing.
function reviewedUnovaLeagueReturn(catalog,zone){
 if(catalog?.version!=='v122'||!Array.isArray(catalog.areas)||![140,141,142,143].includes(zone))return null;
 const aa=catalog.areas.filter(a=>a.name==='Pokémon League'),area=aa[0];if(aa.length!==1)return null;
 const vv=area.views.filter(v=>v.zone===zone&&v.matrix==null&&v.kind==='native'),dest=area.views.filter(v=>v.zone===137&&v.matrix==null&&v.kind==='native');if(vv.length!==1||dest.length!==1)return null;
 const v=vv[0],hits=v.markers.filter(m=>m.key===zone+':0'),m=hits[0];if(hits.length!==1||m.type!=='warp'||m.conditional!==false||m.oneWay||m.referenceMapOnly||m.requires?.length||m.x!==14.5/32||m.y!==30.5/32||JSON.stringify(m.footprint)!=='[3,1]'||m.destination?.name!==area.name||m.destination.zone!==137||m.destination.matrix!=null||m.destination.arrival!=null||m.arrivalKey!=null||v.markers.filter(n=>n.type==='warp'&&n.x===m.x&&n.y===m.y).length!==1)return null;
 for(let i=0;i<3;i++)if(v.cells.filter(c=>c.size===1&&m.x+i/32>=c.x&&m.x+i/32<c.x+1&&m.y>=c.y&&m.y<c.y+1).length!==1)return null;
 return {area,v,m,i:area.views.indexOf(v),destination:{area,v:dest[0],i:area.views.indexOf(dest[0])}};
}
function reviewedUnovaVictoryEntrance(catalog){
 if(catalog?.version!=='v122'||!Array.isArray(catalog.areas))return null;
 const a=catalog.areas.filter(x=>x.name==='Route 10'),b=catalog.areas.filter(x=>x.name==='Victory Road');if(a.length!==1||b.length!==1)return null;
 const vv=a[0].views.filter(v=>v.zone===364&&v.matrix==null&&v.kind==='native'),dest=b[0].views.filter(v=>v.zone===214&&v.matrix==null&&v.kind==='native');if(vv.length!==1||dest.length!==1)return null;
 const v=vv[0],hits=v.markers.filter(m=>m.key==='364:1'),m=hits[0];if(hits.length!==1||m.type!=='warp'||m.conditional!==false||m.oneWay||m.referenceMapOnly||m.requires?.length||m.x!==15.5/32||m.y!==3.5/32||JSON.stringify(m.footprint??[1,1])!=='[1,1]'||m.destination?.name!=='Victory Road'||m.destination.zone!==214||m.destination.matrix!=null||m.destination.arrival!=null||m.arrivalKey!=null||v.markers.filter(n=>n.type==='warp'&&n.x===m.x&&n.y===m.y).length!==1||v.cells.filter(c=>c.size===1&&m.x>=c.x&&m.x<c.x+1&&m.y>=c.y&&m.y<c.y+1).length!==1)return null;
 return {area:a[0],v,m,i:a[0].views.indexOf(v),destination:{area:b[0],v:dest[0],i:b[0].views.indexOf(dest[0])}};
}
function reviewedRelicDoor(catalog,key){return reviewedStoryUnitDoor(catalog,key,relicDoors);}
function reviewedChargestoneDoor(catalog,key){return reviewedStoryUnitDoor(catalog,key,chargestoneDoors);}
function reviewedTwistDoor(catalog,key){return reviewedStoryUnitDoor(catalog,key,twistDoors);}
function reviewedStoryUnitDoor(catalog,key,specs){
 if(catalog?.version!=='v122'||!Array.isArray(catalog.areas))return null;
 const pairs=specs.flatMap(p=>[p,[p[1],p[0]]]).filter(p=>p[0][3]===key);if(pairs.length!==1)return null;
 const find=(s,t)=>{const [name,zone,matrix,id,x,y]=s,[other,to,tm,back,bx,by]=t;
  const aa=catalog.areas.filter(a=>a.name===name),area=aa[0];if(aa.length!==1||!Array.isArray(area.views))return null;
  const vv=area.views.filter(v=>v.zone===zone&&(v.matrix??null)===matrix&&v.kind==='native'),v=vv[0];if(vv.length!==1||!Array.isArray(v.markers)||!Array.isArray(v.cells))return null;
  const hits=v.markers.filter(m=>m.key===id),m=hits[0];
  if(hits.length!==1||m.type!=='warp'||m.conditional!==false||m.oneWay||m.referenceMapOnly||m.reciprocal===false||m.requires!==undefined&&(!Array.isArray(m.requires)||m.requires.length)||m.x!==x/32||m.y!==y/32||JSON.stringify(m.footprint??[1,1])!=='[1,1]'||m.arrivalKey!==back||m.destination?.name!==other||m.destination.zone!==to||(m.destination.matrix??null)!==tm||JSON.stringify(m.destination.arrival)!==JSON.stringify([bx/32,by/32]))return null;
  if(v.cells.filter(c=>c.size===1&&m.x>=c.x&&m.x<c.x+1&&m.y>=c.y&&m.y<c.y+1).length!==1||v.markers.filter(n=>n.type==='warp'&&n.x===m.x&&n.y===m.y).length!==1)return null;
  return {area,v,m,i:area.views.indexOf(v)};
 };
 const [a,b]=pairs[0],first=find(a,b),destination=find(b,a);return first&&destination?{first,destination}:null;
}
// Four known descending stair landmarks. The paired upstairs
// coordinates are missing from the available original source; preserve
// the destination floor reference without inventing a landing or path.
function celestialStairReference(catalog,zone){
 if(catalog?.version!=='v122'||!Array.isArray(catalog.areas))return null;
 const specs=[[339,17.5,22.5],[340,15.5,8.5],[341,16.5,20.5],[342,21.5,14.5]],s=specs.find(x=>x[0]===zone);if(!s)return null;
 const aa=catalog.areas.filter(a=>a.name==='Celestial Tower'),area=aa[0];if(aa.length!==1||!Array.isArray(area.views))return null;
 const vv=area.views.filter(v=>v.zone===zone&&v.matrix==null&&v.kind==='native'),v=vv[0],below=area.views.filter(v=>v.zone===zone-1&&v.matrix==null&&v.kind==='native');
 if(vv.length!==1||below.length!==1||v.w!==1||v.h!==1||v.cells?.length!==1||v.cells[0].x!==0||v.cells[0].y!==0||v.cells[0].size!==1)return null;
 const hits=v.markers?.filter(m=>m.key===zone+':0'),m=hits?.[0];
 if(hits?.length!==1||m.type!=='warp'||m.conditional!==false||m.oneWay||m.referenceMapOnly||m.requires?.length||m.x!==s[1]/32||m.y!==s[2]/32||JSON.stringify(m.footprint)!=='[1,3]'||m.destination?.name!==area.name||m.destination.zone!==zone-1||m.destination.matrix!=null||m.destination.arrival!=null||m.arrivalKey!=null||v.markers.filter(n=>n.type==='warp'&&n.x===m.x&&n.y===m.y).length!==1)return null;
 return {area,v,m,i:area.views.indexOf(v),below:below[0]};
}
// First tunnel door has a source-linked destination map but its
// courtyard arrival anchor is outside the available native coverage.
function reviewedTwistFirstTunnel(catalog){
 if(catalog?.version!=='v122'||!Array.isArray(catalog.areas))return null;
 const aa=catalog.areas.filter(a=>a.name==='Twist Mountain'),area=aa[0];if(aa.length!==1||!Array.isArray(area.views))return null;
 const vv=area.views.filter(v=>v.zone===200&&v.matrix==null&&v.kind==='native'),v=vv[0],to=area.views.filter(v=>v.zone===199&&v.matrix==null&&v.kind==='native');
 if(vv.length!==1||to.length!==1||!Array.isArray(v.markers)||!Array.isArray(v.cells))return null;
 const hits=v.markers.filter(m=>m.key==='200:1'),m=hits[0];if(hits.length!==1||m.twistFirstTunnel!==true||m.type!=='warp'||m.conditional!==false||m.oneWay||m.referenceMapOnly||m.requires?.length||m.x!==17.5/32||m.y!==48.5/32||JSON.stringify(m.footprint??[1,1])!=='[1,1]'||m.destination?.name!==area.name||m.destination.zone!==199||m.destination.arrival!=null||m.arrivalKey!=null||v.markers.filter(n=>n.type==='warp'&&n.x===m.x&&n.y===m.y).length!==1||v.cells.filter(c=>c.size===1&&m.x>=c.x&&m.x<c.x+1&&m.y>=c.y&&m.y<c.y+1).length!==1)return null;
 return {area,v,m,i:area.views.indexOf(v),destination:to[0]};
}
function reviewedRoute4DesertRoad(catalog,from){
 if(catalog?.version!=='v122'||!['Route 4','Desert Resort'].includes(from))return null;
 const names=['Route 4','Desert Resort'],zones=[326,157],keys=['verified:route4-desert-north','verified:desert-route4-south'],points=[[17.5/32,1+.5/32],[1+17.5/32,31.5/32]],boxes=[[15/32,1,20/32,1+1/32],[1+15/32,31/32,1+20/32,1]];
 const find=i=>{const aa=(catalog.areas||[]).filter(a=>a.name===names[i]),area=aa[0];if(aa.length!==1)return null;const vv=area.views.filter(v=>v.zone===zones[i]&&v.matrix==='0'&&v.kind==='native'),v=vv[0];if(vv.length!==1)return null;
 const rows=v.markers.filter(m=>m.destination?.name===names[1-i]&&(m.type==='warp'||m.type==='adjacent'&&m.walkable===true)),m=rows[0];if(rows.length!==1||v.markers.filter(n=>n.key===keys[i]).length!==1||m.key!==keys[i]||m.type!=='adjacent'||m.nativeSeam!==true||m.sourceReference!==true||m.walkable!==true||m.conditional!==false||m.referenceMapOnly||m.oneWay||m.requires?.length||m.x!==points[i][0]||m.y!==points[i][1]||JSON.stringify(m.hitbox)!==JSON.stringify(boxes[i])||m.arrivalKey!==keys[1-i]||m.destination.zone!==zones[1-i]||m.destination.matrix!=='0'||JSON.stringify(m.destination.arrival)!==JSON.stringify(points[1-i]))return null;
 for(let x=15.5;x<20;x++){const px=(i?1:0)+x/32,py=points[i][1];if(v.cells.filter(c=>c.size===1&&px>=c.x&&px<c.x+1&&py>=c.y&&py<c.y+1).length!==1||v.markers.some(n=>n!==m&&['actor','interactable','warp'].includes(n.type)&&px>=n.x-.5/32&&px<n.x+((n.footprint?.[0]||1)-.5)/32&&py>=n.y-.5/32&&py<n.y+((n.footprint?.[1]||1)-.5)/32))return null;}return {area,v,m,i:area.views.indexOf(v)};};
 const i=names.indexOf(from),a=find(i),b=find(1-i);return a&&b?{first:a,destination:b}:null;
}
function reviewedIcirrusRoad(catalog,matrix,from){
 if(catalog?.version!=='v122'||!['0','175'].includes(matrix)||!['Icirrus City','Dragonspiral Tower'].includes(from))return null;
 const names=['Icirrus City','Dragonspiral Tower'],zones=matrix==='0'?[113,205]:[292,299],suffix=matrix==='0'?'':'-winter',keys=['verified:icirrus-north'+suffix,'verified:dragonspiral-south'+suffix],points=[[19.5/32,.5/32],[19.5/32,31.5/32]],boxes=[[17/32,0,23/32,1/32],[17/32,31/32,23/32,1]];
 const find=i=>{const aa=(catalog.areas||[]).filter(a=>a.name===names[i]),area=aa[0];if(aa.length!==1)return null;const vv=area.views.filter(v=>v.zone===zones[i]&&v.matrix===matrix&&v.kind==='native'),v=vv[0];if(vv.length!==1)return null;
  const rows=v.markers.filter(m=>m.destination?.name===names[1-i]&&(m.type==='warp'||m.type==='adjacent'&&m.walkable===true)),m=rows[0];if(rows.length!==1||v.markers.filter(n=>n.key===keys[i]).length!==1||m.key!==keys[i]||m.type!=='adjacent'||m.icirrusRoad!==true||m.nativeSeam!==true||m.sourceReference!==true||m.walkable!==true||m.conditional!==false||m.referenceMapOnly||m.oneWay||m.requires?.length||m.x!==points[i][0]||m.y!==points[i][1]||JSON.stringify(m.hitbox)!==JSON.stringify(boxes[i])||m.arrivalKey!==keys[1-i]||m.destination.zone!==zones[1-i]||m.destination.matrix!==matrix||JSON.stringify(m.destination.arrival)!==JSON.stringify(points[1-i]))return null;
  for(let x=17.5;x<23;x++){const px=x/32,py=points[i][1];if(v.cells.filter(c=>c.size===1&&px>=c.x&&px<c.x+1&&py>=c.y&&py<c.y+1).length!==1||v.markers.some(n=>n!==m&&['actor','interactable','warp'].includes(n.type)&&px>=n.x-.5/32&&px<n.x+((n.footprint?.[0]||1)-.5)/32&&py>=n.y-.5/32&&py<n.y+((n.footprint?.[1]||1)-.5)/32))return null;}
  return {area,v,m,i:area.views.indexOf(v)};
 };
 const a=find(names.indexOf(from)),b=find(1-names.indexOf(from));return a&&b?{first:a,destination:b}:null;
}
// Only four original partial Dragonspiral floor links survive in the
// rendered source. They identify a destination room, never its arrival
// tile; the two missing jump/ring-room exits require manual selection.
function reviewedDragonspiralPartialDoor(catalog,key){
 if(catalog?.version!=='v122'||!Array.isArray(catalog.areas))return null;
 const specs=[['208:1',208,209,.5,13.5,1,3],['210:0',210,209,31.5,15.5,1,1],['210:1',210,211,15.5,1.5,1,1],['212:0',212,211,17.5,28.5,1,1]],s=specs.find(x=>x[0]===key);if(!s)return null;
 const name='Dragonspiral Tower',aa=catalog.areas.filter(a=>a.name===name),area=aa[0];if(aa.length!==1||!Array.isArray(area.views))return null;
 const [,zone,to,x,y,w,h]=s,vv=area.views.filter(v=>v.zone===zone&&v.matrix==null&&v.kind==='native'),v=vv[0],dest=area.views.filter(v=>v.zone===to&&v.matrix==null&&v.kind==='native');
 if(vv.length!==1||dest.length!==1||!Array.isArray(v.markers)||!Array.isArray(v.cells))return null;
 const hits=v.markers.filter(m=>m.key===key),m=hits[0];if(hits.length!==1||m.type!=='warp'||m.conditional!==false||m.oneWay||m.referenceMapOnly||m.requires?.length||m.x!==x/32||m.y!==y/32||JSON.stringify(m.footprint??[1,1])!==JSON.stringify([w,h])||m.destination?.name!==name||m.destination.zone!==to||m.destination.matrix!=null||m.destination.arrival!=null||m.arrivalKey!=null||v.markers.filter(n=>n.type==='warp'&&n.x===m.x&&n.y===m.y).length!==1)return null;
 for(let i=0;i<w;i++)for(let j=0;j<h;j++)if(v.cells.filter(c=>c.size===1&&m.x+i/32>=c.x&&m.x+i/32<c.x+1&&m.y+j/32>=c.y&&m.y+j/32<c.y+1).length!==1)return null;
 return {area,v,m,i:area.views.indexOf(v),destination:dest[0]};
}
// Shared original native obstacle inventory for mesh construction and display.
// Unknown blocking coordinates or aperture size cannot establish clear tiles.
function nativeObstacleFootprints(markers){
 if(!Array.isArray(markers))return null;
 const result=[];
 for(const m of markers){
  if(!m||typeof m!=='object'||Array.isArray(m)||typeof m.type!=='string')return null;
  if(!['actor','interactable','warp'].includes(m.type))continue;
  const x=m.x*32-.5,y=m.y*32-.5;
  if(!Number.isFinite(m.x)||!Number.isFinite(m.y)||!Number.isSafeInteger(x)||!Number.isSafeInteger(y))return null;
  const footprint=m.type==='warp'&&m.footprint!==undefined?m.footprint:[1,1];
  if(!Array.isArray(footprint)||footprint.length!==2||!footprint.every(n=>Number.isSafeInteger(n)&&n>=1&&n<=32))return null;
  result.push([x,y,...footprint]);
 }
 return result;
}
function meshSegment(v,prior,goal,wideGymDoor=null){
 if(v?.kind!=='native'||!Number.isSafeInteger(v.w)||!Number.isSafeInteger(v.h)||v.w<1||v.h<1||!goal?.key||!prior?.key||goal.referenceMapOnly===true||prior.referenceMapOnly===true||prior.key===goal.key||!Array.isArray(v.referenceWalks))return null;
 const hits=v.referenceWalks.filter(r=>r?.from===prior.key&&r.to===goal.key||r?.from===goal.key&&r.to===prior.key);
 if(hits.length!==1)return null;
 const ref=hits[0];if(!Array.isArray(ref.points)||ref.points.length<2||ref.points.length>512)return null;
 const path=ref.from===prior.key?ref.points:[...ref.points].reverse();
 if(!path.every(p=>Array.isArray(p)&&p.length===2&&p.every(x=>Number.isFinite(x)&&x%1===.5)&&p[0]>=0&&p[0]<v.w*32&&p[1]>=0&&p[1]<v.h*32))return null;
 const near=(p,m)=>m===wideGymDoor&&(v.zone===7&&m.key==='7:0'&&m.striatonGymDoor===true||v.zone===18&&m.key==='18:0'&&m.nacreneLibraryDoor===true&&m.x===8.5/32&&m.y===30.5/32||v.zone===326&&v.matrix==='0'&&m.key==='326:1'&&m.route4CherenGate===true&&m.x===45.5/32&&m.y===119.5/32)&&JSON.stringify(m.footprint)==='[3,1]'?[0,1,2].some(dx=>Math.abs(p[0]-m.x*32-dx)+Math.abs(p[1]-m.y*32)===1):Math.abs(p[0]-m.x*32)+Math.abs(p[1]-m.y*32)===(m.type==='boundary'||m.type==='adjacent'&&m.walkable===true&&m.nativeSeam===true?0:1);
 if(!near(path[0],prior)||!near(path.at(-1),goal)||!path.slice(1).every((p,i)=>Math.abs(p[0]-path[i][0])+Math.abs(p[1]-path[i][1])===1))return null;
 // A source walk may be cached against a different terrain/marker revision.
 // Check exact original coverage and occupied tiles for every corridor, not
 // only gate routes. This does not certify current PokeMMO collision data.
 const obstacles=nativeObstacleFootprints(v.markers);
 if(!Array.isArray(v.cells)||!obstacles)return null;
 if(!path.every(([x,y])=>v.cells.some(c=>c&&Number.isFinite(c.x)&&Number.isFinite(c.y)&&Number.isFinite(c.size)&&c.size>0&&x/32>=c.x&&y/32>=c.y&&x/32<c.x+c.size&&y/32<c.y+c.size)&&!obstacles.some(([a,b,w,h])=>x>=a+.5&&x<a+.5+w&&y>=b+.5&&y<b+.5+h)))return null;
 return {points:path.map(p=>p.join(',')).join(' '),label:'Original-map mesh reference walk; exact PokeMMO walking tiles and current position not verified'};
}
// Existing gate callers retain the same API and exact source checks.
const gateMeshSegment=meshSegment;
return Object.freeze({nativeObstacleFootprints,meshSegment,gateMeshSegment,reviewedUnovaLeagueReturn,reviewedUnovaVictoryDoor,reviewedUnovaVictoryPartialExit,reviewedUnovaVictoryEntrance,reviewedRelicDoor,reviewedRoute4DesertRoad,reviewedDragonspiralPartialDoor,reviewedIcirrusRoad,reviewedTwistDoor,reviewedTwistFirstTunnel,celestialStairReference,reviewedChargestoneDoor,reviewedDriftveilRoad,unovaWideGatePair,uniqueDoorChain,rows,destination,candidate,unovaGateHandoff,unovaGateRoutePair,unovaHandoff,unovaRoutePair,unovaDirectHandoff,unovaDirectZonePair,unovaDirectRoutePair,unovaDirectExit,unovaDirectDeparture,unovaDirectRescue,pinwheelStoryArrival,unovaDirectGoal,reviewedGuideDirect,reviewedGuideBoundary,unovaDirectPairs,gatePickupRecord,unovaGateGoal,unovaGateDeparture,reviewedGuideGate,unovaGates});
});
