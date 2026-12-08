const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-route-tools.js'),fs=require('node:fs'),path=require('node:path');
const routes=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
test('all explicit NPC cards resolve only existing same-area items without new objectives',()=>{
 const before=JSON.stringify(routes),cards=routes.flatMap(r=>R.npcInteractionCards(r)).filter(n=>!n.derived);
 a.equal(cards.length,101);a.equal(cards.filter(n=>n.linked.length).length,69);a.equal(cards.reduce((s,n)=>s+n.linked.length,0),81);a.ok(cards.every(n=>n.unresolved.length===0&&n.source));
 a.equal(JSON.stringify(routes),before);
});
test('Juniper rewards retain source thresholds and existing item progress independently',()=>{
 const r=routes.find(x=>x.id==='unova:nuvema-town'),checks={[JSON.stringify([r.id,'items','false-swipe'])]:true},before=JSON.stringify(checks),n=R.npcInteractionCards(r,checks).find(x=>x.name==='Professor Juniper');
 a.equal(n.linked.length,4);a.equal(n.linked.find(x=>x.id==='false-swipe').status,'Marked collected');a.ok(n.linked.find(x=>x.id==='false-swipe').location.includes('25 seen'));a.ok(n.linked.find(x=>x.id==='protect').location.includes('60 seen'));a.equal(n.linked.find(x=>x.id==='protect').status,'Not marked collected');a.equal(JSON.stringify(checks),before);
});
test('missing, duplicate or conflicting IDs fail closed, not name matched',()=>{
 const item={id:'i',name:'Gift',requires:[]},npc={id:'n',name:'NPC',itemIds:['i','elsewhere','i']},r={id:'area',npcs:[npc],items:[item],trainers:[]};
 let q=R.npcInteractionCards(r)[0];a.equal(q.linked.length,1);a.deepEqual(q.unresolved,['elsewhere']);
 q=R.npcInteractionCards({...r,items:[item,item]})[0];a.equal(q.linked.length,0);a.deepEqual(q.unresolved,['i','elsewhere']);
 a.deepEqual(R.npcInteractionCards({...r,npcs:[npc,npc]}),[]);a.deepEqual(R.npcInteractionCards({...r,trainers:[{id:'n'}]}),[]);
});
test('alternative and repeatable gift labels follow the existing completion rules',()=>{
 const r={id:'a',npcs:[{id:'n',name:'NPC',itemIds:['x','y','z']}],items:[{id:'x',name:'A',choiceGroup:'g'},{id:'y',name:'B',choiceGroup:'g'},{id:'z',name:'C',repeat:'Daily'}]},checks={[JSON.stringify(['a','items','x'])]:true,[JSON.stringify(['a','items','z'])]:true};
 const rows=R.npcInteractionCards(r,checks)[0].linked;a.equal(rows[1].status,'Alternative already selected');a.equal(rows[2].status,'Previously collected; repeatable');
});

test('named NPC panel renders gift buttons and validates current-area identity before navigation',()=>{
 const ui=fs.readFileSync(path.join(__dirname,'../v5-route-library-ui.js'),'utf8'),start=ui.indexOf('function npcPrerequisitePanel(r,i)'),end=ui.indexOf('function areaQuickPanel(r)',start);
 a.ok(start>=0&&end>start);
 const r=routes.find(x=>x.id==='unova:nuvema-town'),calls=[];let listener;
 const indexHtml=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),regionStart=indexHtml.indexOf('const regionData='),regionEnd=indexHtml.indexOf('const walkthrough',regionStart),regionalData=new Function(indexHtml.slice(regionStart,regionEnd)+';return regionData;')();
 const panel=new Function('A','checks','esc','L','details','document','sub','rs','prefs','window','regionData','p',ui.slice(start,end)+';return nonbattleNPCPanel;')(R,()=>({}),x=>String(x).replace(/"/g,'&quot;'),(u,t)=>t,(t,b)=>t+b,{addEventListener(_,fn){listener=fn}},'Route library',routes,()=>({id:r.id}),{v5OpenAreaCheckpoint:key=>calls.push(key)},regionalData,()=>({checks:{}}));
 const markup=panel(r);a.ok(markup.includes('Professor Juniper'));a.ok(markup.includes('25 seen'));a.ok(markup.includes('Open collectible'));
 const click=pair=>listener({target:{closest:s=>s==='[data-npc-linked-item]'?({dataset:{npcLinkedItem:JSON.stringify(pair)}}):null}});
 const n=r.npcs.find(x=>x.name==='Professor Juniper');click([n.id,'false-swipe']);click([n.id,'super-rod']);click(['unknown','false-swipe']);
 a.deepEqual(calls,[JSON.stringify([r.id,'items','false-swipe'])]);
 a.ok(ui.includes('+observedGroupPrep(r)+nonbattleNPCPanel(r)+other+areaDialogue(r,null)'));
 a.ok(ui.includes("mode==='collect'?referenceItemPanel(area)+nonbattleNPCPanel(area)+areaCollectPanel(area)"));
});

test('Kanto item-derived interaction leads are scoped to exact current source and item records',()=>{
 const before=JSON.stringify(routes),cards=routes.filter(r=>r.region==='Kanto').flatMap(r=>R.npcInteractionCards(r)).filter(n=>n.derived);
 a.equal(cards.length,36);a.equal(cards.reduce((s,n)=>s+n.linked.length,0),38);a.ok(cards.every(n=>n.source&&n.unresolved.length===0));
 const restored=routes.find(r=>r.id==='kanto:pallet-town'),oak=R.npcInteractionCards(restored).find(n=>n.name==='Professor Oak');a.equal(oak.linked.length,2);a.equal(oak.derived,false);a.ok(!R.npcInteractionCards(restored).some(n=>n.derived&&n.name==='Professor Oak'));
 const r={...restored,npcs:[]};a.equal(R.npcInteractionCards(r).find(n=>n.name==='Professor Oak').derived,true);
 a.equal(R.npcInteractionCards({...r,source:{...r.source,revision:'changed'}}).length,0);
 const changed={...r,items:r.items.map(i=>i.id==='oak-dex'?{...i,location:'Different NPC'}:i)};a.ok(!R.npcInteractionCards(changed).some(n=>n.name==='Professor Oak'));
 const explicit={...r,npcs:[{id:'reviewed',name:'Reviewed Oak',itemIds:['oak-dex']}]};a.ok(!R.npcInteractionCards(explicit).some(n=>n.derived&&n.name==='Professor Oak'));
 a.equal(JSON.stringify(routes),before);
});
test('alternative field paths remain alternatives rather than no field move listed',()=>{
 const r=routes.find(r=>r.id==='kanto:viridian-city'),n=R.npcInteractionCards(r).find(n=>n.name==='Man beyond southwest tree');
 a.equal(n.linked[0].fieldRequirements,'Cut OR Surf');
});

test('four additional regional lead inventories resolve exact source-linked rewards without duplicate objectives',()=>{
 const before=JSON.stringify(routes),expected={"johto":[52,56,28],"hoenn":[61,66,24],"sinnoh":[51,59,30],"unova":[69,88,30]};
 for(const [region,counts] of Object.entries(expected)){
  const rr=routes.filter(r=>r.id.startsWith(region+':')),cards=rr.flatMap(r=>R.npcInteractionCards(r)).filter(n=>n.derived);
  a.equal(cards.length,counts[0]);a.equal(cards.reduce((s,n)=>s+n.linked.length,0),counts[1]);a.equal(rr.filter(r=>R.npcInteractionCards(r).some(n=>n.derived)).length,counts[2]);
  a.ok(cards.every(n=>n.source&&n.unresolved.length===0));
  const keys=cards.flatMap(n=>n.linked.map(i=>i.key));a.equal(new Set(keys).size,keys.length);
 }a.equal(JSON.stringify(routes),before);
});
test('conditional rewards, choices and explicit NPC references remain independent',()=>{
 const r=routes.find(x=>x.id==='unova:castelia-city'),cards=R.npcInteractionCards(r),outsider=cards.find(n=>n.id.endsWith(':outsider'));
 a.equal(outsider.linked.length,6);a.ok(outsider.linked.find(i=>i.id==='outsider-50').location.includes('50 distinct outsider IDs'));
 const old=routes.find(x=>x.id==='hoenn:rustboro-city');a.ok(R.npcInteractionCards(old).some(n=>n.name==='Mr. Stone'&&!n.derived));a.ok(R.npcInteractionCards(old).some(n=>n.name==='Southwest apartment boy'&&n.derived));
 const castle=routes.find(x=>x.id==='unova:relic-castle'),checks={[JSON.stringify([castle.id,'items','cover-fossil-1'])]:true},choice=R.npcInteractionCards(castle,checks).find(n=>n.id.endsWith(':backpacker'));a.equal(choice.linked.find(i=>i.id==='plume-fossil-2').status,'Alternative already selected');
});


test('additional regional gift links preserve exact source evidence and original collectible state',()=>{
 const expected=[{"area":"kanto:cerulean-city","id":"interaction-derived:kanto:cerulean-city:misty-reward","items":["water-pulse"]},{"area":"kanto:cerulean-city","id":"interaction-derived:kanto:cerulean-city:eastern-house","items":["powder"]},{"area":"johto:violet-city","id":"interaction-derived:johto:violet-city:falkner-reward","items":["falkner-roost"]},{"area":"johto:goldenrod-city","id":"interaction-derived:johto:goldenrod-city:whitney-reward","items":["attract"]},{"area":"johto:goldenrod-city","id":"interaction-derived:johto:goldenrod-city:department-store","items":["return"]},{"area":"hoenn:mauville-city","id":"interaction-derived:hoenn:mauville-city:southern-house","items":["coin"]},{"area":"hoenn:mauville-city","id":"interaction-derived:hoenn:mauville-city:rock-smash-house","items":["rock-smash"]},{"area":"hoenn:rustboro-city","id":"interaction-derived:hoenn:rustboro-city:roxanne-reward","items":["roxanne-tomb"]},{"area":"sinnoh:eterna-city","id":"interaction-derived:sinnoh:eterna-city:gardenia-reward","items":["grass-knot"]},{"area":"unova:nacrene-city","id":"interaction-derived:unova:nacrene-city:western-house-choice","items":["seed","water","charcoal"]},{"area":"unova:nimbasa-city","id":"interaction-derived:unova:nimbasa-city:elesa-reward","items":["volt"]},{"area":"hoenn:mauville-city","id":"interaction-derived:hoenn:mauville-city:wattson","items":["basement","thunderbolt","shock-wave"]}];
 for(const e of expected){const r=routes.find(x=>x.id===e.area),n=R.npcInteractionCards(r).find(x=>x.id===e.id);a.ok(n?.derived&&n.source,e.id);a.deepEqual(n.linked.map(i=>i.id),e.items);a.equal(n.unresolved.length,0);a.ok(!R.npcInteractionCards({...r,source:{...r.source,revision:'changed'}}).some(x=>x.id===e.id));}
 const r=routes.find(x=>x.id==='unova:nacrene-city'),checks={[JSON.stringify([r.id,'items','seed'])]:true},before=JSON.stringify(checks),n=R.npcInteractionCards(r,checks).find(x=>x.id.endsWith(':western-house-choice'));
 a.equal(n.linked.find(x=>x.id==='seed').status,'Marked collected');a.equal(n.linked.find(x=>x.id==='water').status,'Alternative already selected');a.equal(n.linked.find(x=>x.id==='charcoal').status,'Alternative already selected');a.equal(JSON.stringify(checks),before);
});


test('second regional gift expansion retains exact item and source identity',()=>{
 const expected=[{"area":"kanto:celadon-city","id":"interaction-derived:kanto:celadon-city:rooftop-room","items":["eevee"]},{"area":"kanto:celadon-city","id":"interaction-derived:kanto:celadon-city:department-store","items":["counter"]},{"area":"kanto:celadon-city","id":"interaction-derived:kanto:celadon-city:erika-reward","items":["giga-drain"]},{"area":"kanto:fuchsia-city","id":"interaction-derived:kanto:fuchsia-city:gym-reward","items":["toxic"]},{"area":"kanto:saffron-city","id":"interaction-derived:kanto:saffron-city:sabrina-reward","items":["calm-mind"]},{"area":"johto:ecruteak-city","id":"interaction-derived:johto:ecruteak-city:dance-theater-bell","items":["bell"]},{"area":"johto:ecruteak-city","id":"interaction-derived:johto:ecruteak-city:dowsing-house","items":["dowsing"]},{"area":"johto:ecruteak-city","id":"interaction-derived:johto:ecruteak-city:dance-theater-surf","items":["surf"]},{"area":"johto:ecruteak-city","id":"interaction-derived:johto:ecruteak-city:morty-reward","items":["shadow"]},{"area":"hoenn:dewford-town","id":"interaction-derived:hoenn:dewford-town:brawly-reward","items":["bulk-up"]},{"area":"hoenn:lavaridge-town","id":"interaction-derived:hoenn:lavaridge-town:flannery-reward","items":["tm-overheat"]},{"area":"sinnoh:hearthome-city","id":"interaction-derived:sinnoh:hearthome-city:fantina-reward","items":["shadow"]},{"area":"unova:driftveil-city","id":"interaction-derived:unova:driftveil-city:shell-bell-house","items":["shell"]},{"area":"unova:driftveil-city","id":"interaction-derived:unova:driftveil-city:center-upper-floor","items":["repeat"]},{"area":"unova:driftveil-city","id":"interaction-derived:unova:driftveil-city:bianca-fly","items":["fly"]},{"area":"unova:driftveil-city","id":"interaction-derived:unova:driftveil-city:daily-heart-scale","items":["heart-daily"]}];
 for(const e of expected){const r=routes.find(x=>x.id===e.area),cards=R.npcInteractionCards(r),n=cards.find(x=>x.id===e.id);a.ok(n?.derived&&n.source,e.id);a.deepEqual(n.linked.map(i=>i.id),e.items);a.equal(n.unresolved.length,0);for(const id of e.items){a.equal(cards.filter(c=>c.linked.some(i=>i.id===id)).length,1);const changed={...r,items:r.items.map(i=>i.id===id?{...i,location:'changed location'}:i)};a.ok(!R.npcInteractionCards(changed).some(x=>x.id===e.id));}}
});


test('third regional gift expansion preserves source, exact collectible and checklist state',()=>{
 const expected=[{"area":"kanto:cinnabar-island","id":"interaction-derived:kanto:cinnabar-island:blaine-reward","items":["fire-blast"]},{"area":"kanto:cinnabar-island","id":"interaction-derived:kanto:cinnabar-island:lab-second-room","items":["metronome"]},{"area":"johto:mahogany-town","id":"interaction-derived:johto:mahogany-town:pryce-reward","items":["snow"]},{"area":"hoenn:fortree-city","id":"interaction-derived:hoenn:fortree-city:mental-herb-treehouse","items":["mental"]},{"area":"hoenn:fortree-city","id":"interaction-derived:hoenn:fortree-city:winona-reward","items":["aerial"]},{"area":"hoenn:fortree-city","id":"interaction-derived:hoenn:fortree-city:sleep-talk-treehouse","items":["sleep"]},{"area":"hoenn:mossdeep-city","id":"interaction-derived:hoenn:mossdeep-city:steven-house-beldum","items":["beldum"]},{"area":"hoenn:mossdeep-city","id":"interaction-derived:hoenn:mossdeep-city:tate-liza-reward","items":["calm"]},{"area":"sinnoh:pastoria-city","id":"interaction-derived:sinnoh:pastoria-city:combee-house","items":["macho-brace"]},{"area":"sinnoh:canalave-city","id":"interaction-derived:sinnoh:canalave-city:byron-reward","items":["flash-cannon"]},{"area":"unova:icirrus-city","id":"interaction-derived:unova:icirrus-city:rocket-house","items":["rage"]},{"area":"unova:icirrus-city","id":"interaction-derived:unova:icirrus-city:brycen-reward","items":["gym-frost-breath"]},{"area":"unova:opelucid-city","id":"interaction-derived:unova:opelucid-city:destiny-knot-building","items":["knot"]},{"area":"unova:opelucid-city","id":"interaction-derived:unova:opelucid-city:drayden-house-float","items":["float"]},{"area":"unova:opelucid-city","id":"interaction-derived:unova:opelucid-city:drayden-house-ring","items":["ring"]}];
 for(const e of expected){const r=routes.find(x=>x.id===e.area),cards=R.npcInteractionCards(r),n=cards.find(x=>x.id===e.id);a.ok(n?.derived&&n.source,e.id);a.deepEqual(n.linked.map(i=>i.id),e.items);a.equal(n.unresolved.length,0);for(const id of e.items){a.equal(cards.filter(c=>c.linked.some(i=>i.id===id)).length,1);const changed={...r,items:r.items.map(i=>i.id===id?{...i,location:'changed location'}:i)};a.ok(!R.npcInteractionCards(changed).some(x=>x.id===e.id));}}
});


test('fourth regional gift expansion preserves source identity and existing collectible links',()=>{
 const expected=[{"area":"kanto:route-12","id":"interaction-derived:kanto:route-12:lavender-gate","items":["return"]},{"area":"kanto:route-16","id":"interaction-derived:kanto:route-16:northwest-house","items":["fly"]},{"area":"johto:olivine-city","id":"interaction-derived:johto:olivine-city:jasmine-reward","items":["iron"]},{"area":"johto:blackthorn-city","id":"interaction-derived:johto:blackthorn-city:effort-ribbon-house","items":["effort-ribbon"]},{"area":"johto:azalea-town","id":"interaction-derived:johto:azalea-town:bugsy-reward","items":["uturn"]},{"area":"johto:goldenrod-city","id":"interaction-derived:johto:goldenrod-city:coin-case-house","items":["coin"]},{"area":"johto:goldenrod-city","id":"interaction-derived:johto:goldenrod-city:underground-entrance","items":["fashion"]},{"area":"johto:goldenrod-city","id":"interaction-derived:johto:goldenrod-city:gracidea-house","items":["gracidea"]},{"area":"hoenn:slateport-city","id":"interaction-derived:hoenn:slateport-city:battle-tent","items":["full-heal"]},{"area":"hoenn:slateport-city","id":"interaction-derived:hoenn:slateport-city:fan-club-happiness","items":["soothe"]},{"area":"unova:nimbasa-city","id":"interaction-derived:unova:nimbasa-city:sun-stone-building","items":["sun"]},{"area":"unova:nimbasa-city","id":"interaction-derived:unova:nimbasa-city:musical-prop-case","items":["prop"]},{"area":"unova:route-7","id":"interaction-derived:unova:route-7:battle-girl","items":["charge-beam"]}];
 for(const e of expected){const r=routes.find(x=>x.id===e.area),cards=R.npcInteractionCards(r),n=cards.find(x=>x.id===e.id);a.ok(n?.derived&&n.source,e.id);a.deepEqual(n.linked.map(i=>i.id),e.items);a.equal(n.unresolved.length,0);for(const id of e.items){a.equal(cards.filter(c=>c.linked.some(i=>i.id===id)).length,1);const changed={...r,items:r.items.map(i=>i.id===id?{...i,location:'changed location'}:i)};a.ok(!R.npcInteractionCards(changed).some(x=>x.id===e.id));}}
});


test('fifth regional gift expansion retains exact collectible and source scope',()=>{
 const expected=[{"area":"unova:mistralton-city","id":"interaction-derived:unova:mistralton-city:cargo-service","items":["sharp-beak"]},{"area":"hoenn:sootopolis-city","id":"interaction-derived:hoenn:sootopolis-city:gym-victory","items":["water-pulse"]},{"area":"johto:blackthorn-city","id":"interaction-derived:johto:blackthorn-city:northeast-house-trade","items":["smoke-ball"]},{"area":"sinnoh:oreburgh-city","id":"interaction-derived:sinnoh:oreburgh-city:geodude-house","items":["geodude-heal"]},{"area":"sinnoh:oreburgh-city","id":"interaction-derived:sinnoh:oreburgh-city:center-basement","items":["center-pal"]},{"area":"sinnoh:oreburgh-city","id":"interaction-derived:sinnoh:oreburgh-city:roark-reward","items":["roark-stealth"]},{"area":"hoenn:route-119","id":"interaction-derived:hoenn:route-119:rival-reward","items":["fly"]},{"area":"johto:route-35","id":"interaction-derived:johto:route-35:mail-delivery","items":["hp-up"]}];
 for(const e of expected){const r=routes.find(x=>x.id===e.area),cards=R.npcInteractionCards(r),n=cards.find(x=>x.id===e.id);a.ok(n?.derived&&n.source,e.id);a.deepEqual(n.linked.map(i=>i.id),e.items);a.equal(n.unresolved.length,0);for(const id of e.items){a.equal(cards.filter(c=>c.linked.some(i=>i.id===id)).length,1);const changed={...r,items:r.items.map(i=>i.id===id?{...i,location:'changed location'}:i)};a.ok(!R.npcInteractionCards(changed).some(x=>x.id===e.id));}}
});
