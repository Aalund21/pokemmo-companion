'use strict';
// Actual authenticated Guide with synthetic prior observations only. No real
// game or geometry; missing map release is deliberate and must not imply a route.
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const pack=require('../reference/challenge-reference.json');
const ice=['johto-rainbow-wing'],iceStairs=['johto-waterfall','johto-ice-first-ladder','johto-ice-boulder-ladder','johto-ice-center-ladder','johto-ice-east-ladder','johto-ice-return-b1','johto-ice-final-ladder'];
const rocket=['kanto-surge-win','celadon-tea','kanto-hideout-guard','kanto-hideout-poster'];
const mansion=['kanto-surge-win','tower-fuji-flute','kanto-sabrina-win','mansion-main-stairs','mansion-north-stairs','mansion-west-drop'];
const safari=['kanto-surge-win','tower-fuji-flute','kanto-route12-snorlax','kanto-koga-win'];
const hq=['johto-rage-boss','rage-lance'],hqPhases=['hq-passwords','johto-hq-petrel','johto-hq-ariana','hq-signal','hq-whirlpool'];
const tower=['kanto-surge-win','celadon-tea','hideout-scope'];
const victory=['johto-morty-win','johto-pryce-win','johto-tohjo-cross'];
const sinnohSummit=['celestic-surf','iron-island-strength','route217-rock-climb','sinnoh-candice-win','sinnoh-hq-saturn'];
const sinnohWorld=[...sinnohSummit,'sinnoh-coronet-summit','spear-grunts','sinnoh-commander-pair'];
const granite=['hoenn-brawly-win','devon-letter'],pyre=['hoenn-norman-win','hoenn-norman-facade','petalburg-surf','hoenn-winona-win','hoenn-lilycove-center'];
const hoennPhases=['hoenn-granite-flash','granite-letter','hoenn-pyre-aqua','pyre-magma-emblem'];
const inland=['mauville-rock-smash','hoenn-wattson-win'],meteor=[...inland,'hoenn-fiery-cross'],rusturf=[...meteor,'hoenn-meteor-falls-scene','rusturf-aqua-grunt','rusturf-devon-goods'],cable=[...rusturf,'hoenn-rusturf-strength'];
const inlandPhases=['hoenn-fiery-cross','hoenn-meteor-falls-scene','hoenn-rusturf-strength','hoenn-cable-car'];
const earlyKanto=['kanto-brock-win'],ship=['bill-ticket','kanto-misty-win','cerulean-rocket'];
const earlyPhases=['kanto-forest-north','kanto-mtmoon-fossil-nerd','mt-moon-fossil-choice','ss-anne-gary','ss-anne-cut'];
const cases=[
 ['kanto:viridian-forest','kanto-forest-north',['pallet-starter','pallet-first-rival','viridian-parcel','pallet-dex'],/north/i],
 ['kanto:mt-moon','kanto-mtmoon-fossil-nerd',earlyKanto,/Miguel/],
 ['kanto:mt-moon','mt-moon-fossil-choice',[...earlyKanto,'kanto-mtmoon-fossil-nerd'],/Choose one fossil/i,'Dome Fossil'],
 ['kanto:mt-moon','mt-moon-fossil-choice',[...earlyKanto,'kanto-mtmoon-fossil-nerd'],/Choose one fossil/i,'Helix Fossil'],
 ['kanto:s-s-anne','ss-anne-gary',ship,/Gary/],
 ['kanto:s-s-anne','ss-anne-cut',[...ship,'ss-anne-gary'],/Cut/],
 ['hoenn:fiery-path','hoenn-fiery-cross',inland,/Reach the north exit/i],
 ['hoenn:meteor-falls','hoenn-meteor-falls-scene',meteor,/Meteor Falls encounter/i],
 ['hoenn:rusturf-tunnel','hoenn-rusturf-strength',rusturf,/HM - Strength/],
 ['hoenn:route-112','hoenn-cable-car',cable,/Ride the cable car/i],
 ['hoenn:granite-cave','hoenn-granite-flash',granite,/HM - Flash/],
 ['hoenn:granite-cave','granite-letter',[...granite,'hoenn-granite-flash'],/Steven/i],
 ['hoenn:mt-pyre','hoenn-pyre-aqua',pyre,/Aqua/i],
 ['hoenn:mt-pyre','pyre-magma-emblem',[...pyre,'hoenn-pyre-aqua'],/Magma Emblem/],
 ['sinnoh:mt-coronet','sinnoh-coronet-summit',sinnohSummit,/Reach Spear Pillar/i],
 ['sinnoh:distortion-world','sinnoh-distortion-puzzle',sinnohWorld,/platform and boulder puzzle/i],
 ['sinnoh:distortion-world','distortion-cyrus',[...sinnohWorld,'sinnoh-distortion-puzzle'],/Defeat Cyrus/i],
 ['sinnoh:distortion-world','distortion-giratina',[...sinnohWorld,'sinnoh-distortion-puzzle','distortion-cyrus'],/Defeat Giratina/i],
 ['kanto:rock-tunnel','kanto-rock-tunnel-cross',['kanto-surge-win'],/Rock Tunnel/i],
 ['johto:victory-road','johto-rock-climb',victory,/HM - Rock Climb/],
 ['johto:victory-road','johto-league-rival',[...victory,'johto-rock-climb'],/Silver/i],
 ['kanto:pokemon-tower','tower-gary',tower,/Rival Gary/i],
 ['kanto:pokemon-tower','tower-ghost',[...tower,'tower-gary'],/Marowak ghost/i],
 ['kanto:pokemon-tower','tower-rocket-rescue',[...tower,'tower-gary','tower-ghost'],/Team Rocket Grunt 1/],
 ...hqPhases.map((id,i)=>['johto:team-rocket-hq',id,[...hq,...hqPhases.slice(0,i)],[/password/i,/Petrel/,/Ariana/,/signal/i,/Whirlpool/][i]]),
 ['johto:ilex-forest','ilex-cut',['johto-bugsy-win','azalea-silver'],/HM - Cut/],
 ['kanto:safari-zone','safari-teeth',safari,/Gold Teeth/],
 ['kanto:safari-zone','safari-surf',[...safari,'safari-teeth'],/HM - Surf/],
 ['johto:ice-path','johto-waterfall',ice,/Waterfall/],
 ['johto:ice-path','johto-ice-first-ladder',[...ice,...iceStairs.slice(0,1)],/ladder/i],
 ['johto:ice-path','johto-ice-boulder-ladder',[...ice,...iceStairs.slice(0,2)],/Prepare the boulder puzzle/],
 ['johto:ice-path','johto-ice-center-ladder',[...ice,...iceStairs.slice(0,3)],/central ladder/],
 ['johto:ice-path','johto-ice-kimono',[...ice,...iceStairs],/Kimono Girl/i],
 ['kanto:rocket-game-corner','hideout-lift-key',rocket,/Lift Key/],
 ['kanto:rocket-game-corner','hideout-giovanni',[...rocket,'hideout-lift-key'],/Giovanni/],
 ['kanto:rocket-game-corner','hideout-scope',[...rocket,'hideout-lift-key','hideout-giovanni'],/Silph Scope/],
 ['kanto:pokemon-mansion','mansion-basement-stairs',mansion,/Descend to the basement/],
 ['kanto:pokemon-mansion','mansion-secret-key',[...mansion,'mansion-basement-stairs'],/Secret Key/]
];
const victoryCases=[
 ['Kanto',['kanto-surge-win','tower-fuji-flute','kanto-sabrina-win','kanto-giovanni-win','kanto-route22-rival'],['victory-road-first-ladder','victory-road-second-ladder','victory-road-boulder-drop','victory-road-return-ladder','victory-road-final-ladder','kanto-victory-road-cross'],'kanto:route-23'],
 ['Hoenn',['hoenn-winona-win','hoenn-waterfall','hoenn-juan-win'],['hoenn-victory-wally','hoenn-vr-first-ladder','hoenn-vr-second-ladder','hoenn-vr-waterfall-room','hoenn-vr-final-ladder','hoenn-victory-cross'],'hoenn:pokemon-league'],
 ['Sinnoh',['sunyshore-waterfall'],['sinnoh-vr-first-stairs','sinnoh-vr-boulder-stairs','sinnoh-vr-basement-room','sinnoh-vr-waterfall-stairs','sinnoh-victory-cross'],'sinnoh:pokemon-league'],
 ['Unova',['opelucid-legend-badge','route10-cheren'],['unova-vr-first-stair','unova-vr-east-cave-stair','unova-vr-dwayne-stair','unova-vr-west-cave-stair','unova-vr-doctor-stair','unova-vr-fifth-floor','unova-vr-sixth-floor','unova-vr-final-stair','victory-road-ascent'],'unova:pokemon-league']
];
async function checkWikiPhases(page,snapshot,area,query,expectedSources=1){
  // Actual Wiki area search; opening and reading the reference is not a mark.
  const beforeWiki=await snapshot();
  await page.evaluate(()=>go('Adventure','Companion wiki'));
  await page.getByRole('button',{name:'Find an area',exact:true}).click();
  const root=page.locator('[data-area-browser]');
  await root.locator('#ab-search').fill(query);
  await root.locator('[data-ab-action=open][data-ab-value="'+area+'"]').click();
  const guide=root.locator('[data-ab-puzzle-guide]');await guide.locator('summary').click();
  const wiki=await guide.innerText();
  assert.match(wiki,/Reading marks do not record game progress/);
  assert.match(wiki,/Not independently gameplay verified/);
  const q=await page.evaluate(area=>V5PuzzleReferences.reference(area),area);
  assert.equal(q.checkpoint.gameplayVerified,false);assert.equal(q.routable,false);assert.equal(q.checkpoint.landmarks.length,0);
  assert.equal(await guide.getByRole('link',{name:'Historical PokeMMO story traversal'}).count(),expectedSources);
  for(const step of q.checkpoint.steps)assert.ok(wiki.includes(step),area+' missing '+step);
  const reading=guide.getByRole('checkbox',{name:'Mark reference 1 as read',exact:true});await reading.check();assert(await reading.isChecked());
  assert.equal(await snapshot(),beforeWiki);
  await guide.getByRole('button',{name:'Clear reading marks',exact:true}).click();assert(!(await reading.isChecked()));
  assert.equal(await snapshot(),beforeWiki);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
}
async function checkVictory(page,width,snapshot){
 for(const [region,prior,ids,dest] of victoryCases){
  const area=region.toLowerCase()+':victory-road';
  await checkWikiPhases(page,snapshot,area,region+' Victory Road');
  // Fresh synthetic run: only the listed exact marks move progress forward.
  await page.evaluate(({area,prior})=>{
   const C=V5Challenge,A=V5StoryEvidence,R=V5RouteTools,refs=[...V5ChallengeReference.objectives,...V5ChallengeReference.storyReviewCandidates];
   const run=C.newRun({id:'synthetic-victory-'+area,name:'Synthetic Victory Road review',mode:'story',at:Date.now()-60000});let h=[],t=run.startedAt;
   for(const id of prior){
    const ref=refs.find(x=>x.id===id),route=V5Routes.find(r=>r.id===ref.areaId);
    for(const target of ref.targets.length?ref.targets:[['guide-action',id]]){
     const objective=JSON.stringify([route.id,...target]),kind=target[0]==='trainers'?'trainer-victory':target[0]==='items'?'item-collected':'story-action';
     h=A.record(h,run,route,R,C,{objective,kind,at:++t,confirmed:true,evidence:'Synthetic prior observation',result:kind==='trainer-victory'?'victory':C.guideActionTarget(route,objective)?.result??null,stage:kind==='trainer-victory'?'story':null,actionCompleted:true});
    }
   }
   V().drafts.challengeV5={run,area,quickStart:true};V().drafts.storyEvidenceV5=h;V().routeChecksV5={};save();
   go('Adventure','Playthrough');window.v5GuideShowNext();rerender();
  },{area,prior});
  const cont=page.getByRole('button',{name:'Continue',exact:true});if(await cont.count())await cont.click();
  const note=page.locator('.guide-step');await note.waitFor();
  const start=JSON.parse(await snapshot())[1].length;
  for(const [i,id] of ids.entries()){
   const ref=pack.storyReviewCandidates.find(x=>x.id===id),key=JSON.stringify([area,...(ref.targets[0]||['guide-action',id])]);
   const mark=page.locator('[data-guide-confirm]');
   const matches=async()=>await mark.count()===1&&JSON.parse(await mark.getAttribute('data-guide-confirm'))[3]===key;
   for(let j=0;j<25&&!(await matches());j++){
    const next=page.locator('.guide-pages').getByRole('button',{name:'Next',exact:true});assert(await next.isEnabled(),id+' '+await note.innerText());await next.click();
   }
   assert(await matches(),id+' missing exact pending mark');
   const displayed=await note.innerText();assert(displayed.includes(ref.note),id+' missing canonical directions');
   assert.equal(await page.locator('[data-playthrough-open-area="'+dest+'"]').count(),0);
   await mark.click();
   const after=JSON.parse(await snapshot())[1];assert.equal(after.length,start+i+1);assert.equal(after.at(-1).objective,key);
   assert(!after.slice(start).some(x=>JSON.parse(x.objective)[1]==='items'));
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   console.log(width,id,'Victory Road exact manual phase passed');
  }
  const handoff=page.locator('[data-playthrough-open-area="'+dest+'"]');
  for(let j=0;j<25&&!(await handoff.count());j++){
   const next=page.locator('.guide-pages').getByRole('button',{name:'Next',exact:true});assert(await next.isEnabled(),area+' '+await note.innerText());await next.click();
  }
  assert.equal(await handoff.count(),1);await handoff.click();
  const after=JSON.parse(await snapshot())[1];assert.equal(after.length,start+ids.length);
  assert(!after.slice(start).some(x=>x.areaId!==area));
  console.log(width,area,'Wiki reading and actual Guide exit passed');
 }
}
const warehousePhases=['warehouse-east-stairs','warehouse-up-b1f','warehouse-west-panel','warehouse-next-panel','warehouse-up-1f','warehouse-2f-west-panel','warehouse-down-2f','warehouse-down-to-key','sinnoh-galactic-key'];
const hqPassages=['hq-enter-2f','hq-meeting-panel','sinnoh-hq-looker','hq-hall-west-panel','hq-rest-room-stairs','hq-3f-west-panel','hq-cyrus-stairs','sinnoh-hq-cyrus','hq-lab-panel','hq-control-room-door','sinnoh-hq-saturn'];
const bellPassages=['bell-tower-up-1f','bell-tower-up-2f','bell-tower-up-3f','bell-tower-up-4f','bell-tower-up-5f','bell-tower-up-6f','bell-tower-up-7f','bell-tower-8f-south-panel','bell-tower-9f-west-panel','bell-tower-8f-central-panel','bell-tower-up-9f','bell-tower-up-10f','bell-tower-ho-oh'];
const magmaPhases=['magma-hideout-first-door','magma-hideout-second-door','magma-hideout-maxie-door','hoenn-magma-approach','magma-maxie'];
const aquaPhases=['aqua-hideout-down-1f','aqua-hideout-left-panel','aqua-hideout-southeast-panel','aqua-hideout-down-central','aqua-hideout-northeast-panel','aqua-hideout-up-west','aqua-hideout-down-west','aqua-hideout-dock-panel','hoenn-aqua-approach','aqua-matt'];
const seafloorPhases=['seafloor-enter-room1','seafloor-rock-smash-room1','seafloor-strength-room2','seafloor-current-room6','seafloor-north-room3','hoenn-seafloor-approach','seafloor-archie'];
async function checkLateStoryPhases(page,width,snapshot){
 const sinnohPrior=['route217-rock-climb','sinnoh-candice-win','acuity-barry','sinnoh-hq-storage-key'];
 for(const [area,query,prior,ids] of [
  ['johto:bell-tower','Bell Tower',['johto-rainbow-wing','johto-kimono-sequence','ecruteak-clear-bell'],bellPassages],
  ['sinnoh:galactic-warehouse','Galactic Warehouse',sinnohPrior,warehousePhases],
  ['sinnoh:team-galactic-hq','Team Galactic HQ',[...sinnohPrior,...warehousePhases],hqPassages],
  ['hoenn:magma-hideout','Magma Hideout',['hoenn-pyre-aqua','pyre-magma-emblem'],magmaPhases],
  ['hoenn:aqua-hideout','Aqua Hideout',['magma-maxie','hoenn-slateport-theft'],aquaPhases],
  ['hoenn:seafloor-cavern','Seafloor Cavern',['hoenn-tate-liza','hoenn-space-center','mossdeep-dive'],seafloorPhases]
 ]){
  await checkWikiPhases(page,snapshot,area,query);console.log(width,area,'Late-story Wiki phase and read-only checklist passed');
  await page.evaluate(({area,prior})=>{
   const C=V5Challenge,A=V5StoryEvidence,R=V5RouteTools,refs=[...V5ChallengeReference.objectives,...V5ChallengeReference.storyReviewCandidates];
   let run=C.newRun({id:'synthetic-late-story-'+area,name:'Synthetic late story review',mode:'story',at:Date.now()-60000}),h=[],t=run.startedAt;
   for(const id of prior){
    const ref=refs.find(x=>x.id===id),route=V5Routes.find(r=>r.id===ref.areaId);
    if(id==='johto-kimono-sequence')run=C.recordStoryGuideVisit(run,route,{stage:'kimono-finale',at:++t,confirmed:true,evidence:'Synthetic return visit'});
    if(id==='mossdeep-dive')run=C.recordStoryGuideVisit(run,route,{stage:'after-space-center',at:++t,confirmed:true,evidence:'Synthetic return visit'});
    for(const target of ref.targets.length?ref.targets:[['guide-action',id]]){
     const objective=JSON.stringify([route.id,...target]),kind=target[0]==='trainers'?'trainer-victory':target[0]==='items'?'item-collected':'story-action';
     h=A.record(h,run,route,R,C,{objective,kind,at:++t,confirmed:true,evidence:'Synthetic prior observation',result:kind==='trainer-victory'?'victory':C.guideActionTarget(route,objective)?.result??null,stage:kind==='trainer-victory'?'story':null,actionCompleted:true});
    }
   }
   V().drafts.challengeV5={run,area,quickStart:true};V().drafts.storyEvidenceV5=h;V().routeChecksV5={};save();
   go('Adventure','Playthrough');window.v5GuideShowNext();rerender();
  },{area,prior});
  const cont=page.getByRole('button',{name:'Continue',exact:true});if(await cont.count())await cont.click();
  const note=page.locator('.guide-step');await note.waitFor();
  const before=JSON.parse(await snapshot()),expected=[];
  for(const id of ids){
   const ref=[...pack.objectives,...pack.storyReviewCandidates].find(x=>x.id===id),key=JSON.stringify([area,...(ref.targets[0]||['guide-action',id])]);
   const mark=page.locator('[data-guide-confirm]'),matches=async()=>await mark.count()===1&&JSON.parse(await mark.getAttribute('data-guide-confirm'))[3]===key;
   for(let j=0;j<25&&!(await matches());j++){
    const next=page.locator('.guide-pages').getByRole('button',{name:'Next',exact:true});assert(await next.isEnabled(),id+' '+await note.innerText());await next.click();
   }
   assert(await matches(),id+' missing exact pending mark');
   const displayed=await note.innerText();assert(displayed.includes(ref.note),id+' missing canonical directions');
   if(id==='hq-control-room-door')assert.doesNotMatch(displayed,/defeat Saturn and press the release switch/i);
   if(id==='magma-hideout-maxie-door')assert.match(displayed,/reaching Maxie is a separate step/);
   if(id==='aqua-hideout-dock-panel')assert.match(displayed,/reaching Matt is the following step/);
   if(id==='hoenn-magma-approach')assert.match(displayed,/Defeating Maxie is the following battle step/);
   if(id==='hoenn-aqua-approach')assert.match(displayed,/Optional Master Ball and item rooms remain separate/);
   await mark.click();expected.push(key);
   const after=JSON.parse(await snapshot());
   assert.deepEqual(after[1].slice(before[1].length).map(e=>e.objective),expected);
   assert.equal(after[0].catches.length,before[0].catches.length);
   if(area.startsWith('hoenn:'))assert.equal(after[1].at(-1).kind,ref.kind==='battle'?'trainer-victory':'story-action');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   console.log(width,id,'Late-story exact manual phase passed');
  }
 }
}
const password='synthetic-story-dungeon-browser';
async function check(browser,origin,width){
 const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());page.setDefaultTimeout(30000);
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());
  if(u.origin!==origin)return r.abort();
  if(u.pathname.startsWith('/api/unova-map/')&& !u.pathname.endsWith('/npc-references'))return r.fulfill({status:404});
  return r.continue();
 });
 const snapshot=()=>page.evaluate(()=>JSON.stringify([V().drafts.challengeV5?.run,V().drafts.storyEvidenceV5,V().routeChecksV5]));
 try{
  await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready');
  await checkLateStoryPhases(page,width,snapshot);
  await checkVictory(page,width,snapshot);
  for(const [area,name,sources] of [
   ['kanto:silph-co','Silph Co.',1],['johto:goldenrod-radio-tower','Goldenrod Radio Tower',1],
   ['hoenn:sky-pillar','Sky Pillar',1],['unova:n-s-castle',"N's Castle",2]
  ]){
   await checkWikiPhases(page,snapshot,area,name,sources);
   console.log(width,area,'Late-story Wiki phase and read-only checklist passed');
  }
  for(const [area,id,prior,title,choice] of cases){
   const ref=[...pack.objectives,...pack.storyReviewCandidates,...pack.gymMilestones].find(x=>x.id===id);
   await page.evaluate(({area,prior,id,choice})=>{
    const C=V5Challenge,A=V5StoryEvidence,R=V5RouteTools,refs=[...V5ChallengeReference.objectives,...V5ChallengeReference.storyReviewCandidates];
    let run=C.newRun({id:'synthetic-'+area+'-'+id+(choice?'-'+choice:''),name:'Synthetic dungeon review',mode:'story',at:Date.now()-60000});let h=[],t=run.startedAt;
    for(const key of prior){
     const ref=refs.find(x=>x.id===key),route=V5Routes.find(r=>r.id===ref.areaId);
     if(key==='pallet-dex')run=C.recordStoryGuideVisit(run,route,{stage:'parcel-return',at:++t,confirmed:true,evidence:'Synthetic parcel return'});
     if(key==='devon-letter'||key==='petalburg-surf')run=C.recordStoryGuideVisit(run,route,{stage:key==='devon-letter'?'devon-return':'after-norman',at:++t,confirmed:true,evidence:'Synthetic return visit'});
     const targets=ref.targets.length?ref.targets:[['guide-action',ref.id]];
     for(const target of targets){
      const objective=JSON.stringify([route.id,...target]),kind=target[0]==='trainers'?'trainer-victory':target[0]==='items'?'item-collected':'story-action';
      h=A.record(h,run,route,R,C,{objective,kind,at:++t,confirmed:true,evidence:'Synthetic prior observation',result:kind==='trainer-victory'?'victory':C.guideActionTarget(route,objective)?.result??null,stage:kind==='trainer-victory'?'story':null,actionCompleted:true});
     }
    }
    V().drafts.challengeV5={run,area,quickStart:true};V().drafts.storyEvidenceV5=h;V().routeChecksV5={};save();
    go('Adventure','Playthrough');window.v5GuideShowNext();rerender();
   },{area,prior,id,choice});
   const cont=page.getByRole('button',{name:'Continue',exact:true});if(await cont.count())await cont.click();
   const note=page.locator('.guide-step');await note.waitFor();
   // Find the actual pending badge page; do not mark any unrelated step.
   for(let i=0;i<25&&!(title.test(await note.innerText())&&(await note.innerText()).includes(ref.storyRouteDirections.phase));i++){
    const next=page.locator('.guide-pages').getByRole('button',{name:'Next',exact:true});assert(await next.isEnabled(),id+' '+await note.innerText());await next.click();
   }
   const before=await snapshot(),actual=await note.innerText();
   assert.match(actual,title);assert.match(actual,/Historical community directions, not gameplay verified/);
   for(const step of ref.storyRouteDirections.steps)assert.ok(actual.includes(step),id+' missing '+step+' in '+actual);
   const m=await page.evaluate(area=>({html:V5PuzzleReferences.render(area),reference:V5PuzzleReferences.reference(area)}),area);
   for(const step of ref.storyRouteDirections.steps)assert(m.reference.checkpoint.steps.some(x=>x.includes(step)),step);
   assert.equal(m.reference.routable,false);assert.equal(m.reference.checkpoint.gameplayVerified,false);assert.match(m.html,/not gameplay verified/);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.equal(await snapshot(),before);
   if(['ilex-cut','safari-teeth','safari-surf'].includes(id)){
    const beforeList=JSON.parse(before)[1];await page.locator('[data-guide-confirm]').click();
    const after=JSON.parse(await snapshot())[1];assert.equal(after.length,beforeList.length+1);
    assert.equal(after.at(-1).objective,JSON.stringify([area,...ref.targets[0]]));
    assert.equal(after.filter(e=>e.objective===JSON.stringify(['kanto:fuchsia-city','items','strength'])).length,0);
    if(id==='safari-teeth')assert.equal(after.filter(e=>e.objective===JSON.stringify(['kanto:safari-zone','items','hm-surf-12'])).length,0);
    const dest=id==='ilex-cut'?/Go to Route 34/:id==='safari-teeth'?/HM - Surf/:/Go to Fuchsia City/;
    for(let i=0;i<25&&!dest.test(await note.innerText());i++){
      const next=page.locator('.guide-pages').getByRole('button',{name:'Next',exact:true});assert(await next.isEnabled(),await note.innerText());await next.click();
    }
    assert.match(await note.innerText(),dest);
    assert.equal(JSON.parse(await snapshot())[1].length,after.length);
   }
   if(earlyPhases.includes(id)){
    const old=JSON.parse(before)[1];
    const controls=page.locator('[data-guide-confirm]');
    if(choice){
     assert.equal(await controls.count(),2);
     await page.getByRole('button',{name:choice,exact:true}).click();
    } else await controls.click();
    const after=JSON.parse(await snapshot())[1];assert.equal(after.length,old.length+1);
    const exact=choice?ref.targets[choice==='Dome Fossil'?0:1]:(ref.targets[0]||['guide-action',id]);
    assert.equal(after.at(-1).objective,JSON.stringify([area,...exact]));
    if(choice){
     assert.ok(!after.some(e=>e.objective===JSON.stringify([area,...ref.targets[choice==='Dome Fossil'?1:0]])));
     assert.ok(!after.some(e=>e.objective===JSON.stringify([area,'items','moon-ground'])));
    }
    const dest=id==='kanto-forest-north'?/Go to Route 2/:id==='kanto-mtmoon-fossil-nerd'?/Choose one fossil/:id==='mt-moon-fossil-choice'?/Go to Route 4/:id==='ss-anne-gary'?/HM - Cut/:/Go to Vermilion City/;
    for(let i=0;i<25&&!dest.test(await note.innerText());i++){
     const next=page.locator('.guide-pages').getByRole('button',{name:'Next',exact:true});assert(await next.isEnabled(),id+' '+await note.innerText());await next.click();
    }
    assert.match(await note.innerText(),dest);
    assert.equal(JSON.parse(await snapshot())[1].length,after.length);
    const target=id==='kanto-forest-north'?'kanto:route-2':id==='mt-moon-fossil-choice'?'kanto:route-4':id==='ss-anne-cut'?'kanto:vermilion-city':null;
    if(target){await page.locator('[data-playthrough-open-area="'+target+'"]').click();assert.equal(JSON.parse(await snapshot())[1].length,after.length);}
   }
   if(inlandPhases.includes(id)){
    const old=JSON.parse(before)[1];await page.locator('[data-guide-confirm]').click();
    const after=JSON.parse(await snapshot())[1];assert.equal(after.length,old.length+1);
    const key=JSON.stringify([area,...(ref.targets[0]||['guide-action',id])]);
    assert.equal(after.at(-1).objective,key);
    if(id==='hoenn-rusturf-strength')assert.equal(after.filter(e=>e.objective===JSON.stringify([area,'items','goods'])).length,1);
    for(const id of ['hoenn-chimney-1','chimney-maxie']){const battle=[...pack.objectives,...pack.storyReviewCandidates].find(x=>x.id===id);assert.ok(!after.some(e=>e.objective===JSON.stringify([battle.areaId,...(battle.targets[0]||['guide-action',id])])));}
    const [target,dest]=id==='hoenn-fiery-cross'?['hoenn:route-112',/Go to Route 112/]:id==='hoenn-meteor-falls-scene'?['hoenn:route-115',/Go to Route 115/]:id==='hoenn-rusturf-strength'?['hoenn:verdanturf-town',/Go to Verdanturf Town/]:['hoenn:mt-chimney',/Go to Mt\. Chimney/];
    for(let i=0;i<25&&!dest.test(await note.innerText());i++){
     const next=page.locator('.guide-pages').getByRole('button',{name:'Next',exact:true});assert(await next.isEnabled(),id+' '+await note.innerText());await next.click();
    }
    assert.match(await note.innerText(),dest);
    await page.locator('[data-playthrough-open-area="'+target+'"]').click();
    assert.equal(JSON.parse(await snapshot())[1].length,after.length);
   }
   if(hoennPhases.includes(id)){
    const old=JSON.parse(before)[1];
    await page.locator('[data-guide-confirm]').click();
    const after=JSON.parse(await snapshot())[1];assert.equal(after.length,old.length+1);
    assert.equal(after.at(-1).objective,JSON.stringify([area,...(ref.targets[0]||['guide-action',id])]));
    const nextId=id==='hoenn-granite-flash'?'granite-letter':id==='hoenn-pyre-aqua'?'pyre-magma-emblem':null;
    if(nextId){
     const nextRef=pack.storyReviewCandidates.find(x=>x.id===nextId);
     assert.ok(!after.some(e=>e.objective===JSON.stringify([area,...(nextRef.targets[0]||['guide-action',nextId])])));
    }
    const dest=id==='hoenn-granite-flash'?/Granite Cave stairs to Steven and back/:id==='granite-letter'?/Go to Route 106/:id==='hoenn-pyre-aqua'?/Mt\. Pyre summit elder and Magma Emblem/:/Go to Route 122/;
    for(let i=0;i<25&&!dest.test(await note.innerText());i++){
     const next=page.locator('.guide-pages').getByRole('button',{name:'Next',exact:true});assert(await next.isEnabled(),await note.innerText());await next.click();
    }
    assert.match(await note.innerText(),dest);
    assert.equal(JSON.parse(await snapshot())[1].length,after.length);
    if(id==='granite-letter'||id==='pyre-magma-emblem'){
     const target=id==='granite-letter'?'hoenn:route-106':'hoenn:route-122';
     await page.locator('[data-playthrough-open-area="'+target+'"]').click();
     assert.equal(JSON.parse(await snapshot())[1].length,after.length);
    }
   }
   if(['sinnoh-coronet-summit','sinnoh-distortion-puzzle','distortion-cyrus','distortion-giratina'].includes(id)){
    const old=JSON.parse(before)[1];await page.locator('[data-guide-confirm]').click();
    const after=JSON.parse(await snapshot())[1];assert.equal(after.length,old.length+1);
    assert.equal(after.at(-1).objective,JSON.stringify([area,'guide-action',id]));
    const later=id==='sinnoh-coronet-summit'?['sinnoh:spear-pillar','sinnoh-commander-pair']:id==='sinnoh-distortion-puzzle'?[area,'distortion-cyrus']:id==='distortion-cyrus'?[area,'distortion-giratina']:null;
    if(later)assert.ok(!after.some(e=>e.objective===JSON.stringify([later[0],'guide-action',later[1]])));
    const dest=id==='sinnoh-coronet-summit'?/Go to Spear Pillar/:id==='sinnoh-distortion-puzzle'?/Defeat Cyrus/:id==='distortion-cyrus'?/Defeat Giratina/:/Go to Sendoff Spring/;
    for(let i=0;i<25&&!dest.test(await note.innerText());i++){
      const next=page.locator('.guide-pages').getByRole('button',{name:'Next',exact:true});assert(await next.isEnabled(),await note.innerText());await next.click();
    }
    assert.match(await note.innerText(),dest);
    assert.equal(JSON.parse(await snapshot())[1].length,after.length);
    if(id==='sinnoh-coronet-summit'||id==='distortion-giratina'){
      const target=id==='sinnoh-coronet-summit'?'sinnoh:spear-pillar':'sinnoh:sendoff-spring';
      await page.locator('[data-playthrough-open-area="'+target+'"]').click();
      assert.equal(JSON.parse(await snapshot())[1].length,after.length);
    }
   }
   if(id==='kanto-rock-tunnel-cross'){
    const old=JSON.parse(before)[1];await page.locator('[data-guide-confirm]').click();
    const after=JSON.parse(await snapshot())[1];assert.equal(after.length,old.length+1);
    assert.equal(after.at(-1).objective,JSON.stringify([area,'guide-action',id]));
    for(let i=0;i<25&&!/Go to Route 10/.test(await note.innerText());i++){
     const next=page.locator('.guide-pages').getByRole('button',{name:'Next',exact:true});assert(await next.isEnabled(),await note.innerText());await next.click();
    }
    assert.match(await note.innerText(),/southern cave mouth/);
    await page.locator('[data-playthrough-open-area="kanto:route-10"]').click();
    assert.equal(JSON.parse(await snapshot())[1].length,after.length);
   }
   if(id==='johto-rock-climb'||id==='johto-league-rival'){
    const old=JSON.parse(before)[1],hmKey=JSON.stringify([area,'items','hm-rock-climb-3f-7']),silverKey=JSON.stringify([area,'trainers','npc:johto:victory-road:rival-silver']);
    await page.locator('[data-guide-confirm]').click();
    const after=JSON.parse(await snapshot())[1];assert.equal(after.length,old.length+1);
    assert.equal(after.at(-1).objective,id==='johto-rock-climb'?hmKey:silverKey);
    const dest=id==='johto-rock-climb'?/Silver/i:/Go to Indigo Plateau/;
    for(let i=0;i<25&&!dest.test(await note.innerText());i++){
     const next=page.locator('.guide-pages').getByRole('button',{name:'Next',exact:true});assert(await next.isEnabled(),await note.innerText());await next.click();
    }
    assert.match(await note.innerText(),dest);
    assert.equal(JSON.parse(await snapshot())[1].length,after.length);
    if(id==='johto-rock-climb') assert.ok(!after.some(e=>e.objective===silverKey));
    else{
     await page.locator('[data-playthrough-open-area="johto:indigo-plateau"]').click();
     assert.equal(JSON.parse(await snapshot())[1].length,after.length);
    }
   }
   if(id==='tower-gary'||id==='tower-ghost'){
    const old=JSON.parse(before)[1];await page.locator('[data-guide-confirm]').click();
    const after=JSON.parse(await snapshot())[1];assert.equal(after.length,old.length+1);
    assert.equal(after.at(-1).objective,JSON.stringify([area,...(ref.targets[0]||['guide-action',id])]));
    if(id==='tower-gary')assert.ok(!after.some(e=>e.objective===JSON.stringify([area,'guide-action','tower-ghost'])));
   }
   if(id==='tower-rocket-rescue'){
    let count=JSON.parse(before)[1].length;
    const fluteKey=JSON.stringify(['kanto:lavender-town','items','poke-flute']);
    const advance=async pattern=>{
     for(let i=0;i<25&&!pattern.test(await note.innerText());i++){
      const next=page.locator('.guide-pages').getByRole('button',{name:'Next',exact:true});assert(await next.isEnabled(),await note.innerText());await next.click();
     }
     assert.match(await note.innerText(),pattern);
    };
    for(let i=0;i<3;i++){
     await advance(new RegExp('Team Rocket Grunt '+(i+1)));
     assert.match(await note.innerText(),/Seventh-floor Rocket rescue/);
     await page.locator('[data-guide-confirm]').click();
     const after=JSON.parse(await snapshot())[1];assert.equal(after.length,++count);
     assert.equal(after.at(-1).objective,JSON.stringify([area,...ref.targets[i]]));
     assert.ok(!after.some(e=>e.objective===fluteKey));
     for(const later of ref.targets.slice(i+1))assert.ok(!after.some(e=>e.objective===JSON.stringify([area,...later])));
    }
    await advance(/Go to Lavender Town/);
    await page.locator('[data-playthrough-open-area="kanto:lavender-town"]').click();
    await advance(/Poké Flute/);
    assert.match(await note.innerText(),/Mr. Fuji.*house in Lavender Town/);
    assert.equal(JSON.parse(await snapshot())[1].length,count);
    await page.locator('[data-guide-confirm]').click();
    const after=JSON.parse(await snapshot())[1];assert.equal(after.length,count+1);assert.equal(after.at(-1).objective,fluteKey);
   }
   if(hqPhases.includes(id)){
    const old=JSON.parse(before)[1],key=JSON.stringify([area,...(ref.targets[0]||['guide-action',id])]);
    await page.locator('[data-guide-confirm]').click();
    const after=JSON.parse(await snapshot())[1];assert.equal(after.length,old.length+1);
    assert.equal(after.at(-1).objective,key);
    const i=hqPhases.indexOf(id);
    for(const later of hqPhases.slice(i+1)){
     const laterRef=[...pack.objectives,...pack.storyReviewCandidates].find(x=>x.id===later);
     assert.ok(!after.some(e=>e.objective===JSON.stringify([area,...(laterRef.targets[0]||['guide-action',later])])));
    }
   }
   if(['hideout-scope','mansion-secret-key'].includes(id)){
    const destination=id==='hideout-scope'?/Go to Celadon City/:/Go to Cinnabar Island/;
    await page.locator('[data-guide-confirm]').click();
    for(let i=0;i<25&&!destination.test(await note.innerText());i++){
      const next=page.locator('.guide-pages').getByRole('button',{name:'Next',exact:true});assert(await next.isEnabled(),await note.innerText());await next.click();
    }
    const handoffText=await note.innerText(),after=await snapshot();
    assert.match(handoffText,destination);
    for(const step of ref.storyRouteDirections.steps)assert(handoffText.includes(step),step);
    assert.equal(JSON.parse(after)[1].length,JSON.parse(before)[1].length+1);
    assert.equal(await snapshot(),after);
   }
   console.log(width,id,'Guide page and manual checkpoints passed; no progress change except explicit item mark');
  }
  assert.deepEqual(errors,[]);
 }finally{await ctx.close()}
}
(async()=>{const server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{browser=await chromium.launch({headless:true});for(const width of [390,1280])await check(browser,'http://127.0.0.1:'+server.address().port,width)}finally{await browser?.close();server.closeAllConnections();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
