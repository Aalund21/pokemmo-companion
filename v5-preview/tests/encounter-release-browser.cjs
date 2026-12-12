const a=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer();
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port;
 try{
  for(const [engine,width] of [[chromium,320],[chromium,390],[chromium,1280],[webkit,390]]){
   const browser=await engine.launch();
   try{
    const page=await browser.newPage({viewport:{width,height:812},isMobile:width<500,hasTouch:width<500});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
    await page.goto(url+'/');await page.waitForFunction(()=>v5ReadState.status==='ready');
    await page.evaluate(()=>go('Adventure','Find Pokémon'));
    const search=page.locator('[data-starter-dex] [name=query]'),card=id=>page.locator('[data-starter-select="'+id+'"]');
    const single=id=>card(id).locator('[data-dex-result-single]');
    await search.fill('unown');await single(201).waitFor();
    a.match(await single(201).innerText(),/Solaceon Ruins.*100%.*Form #3/s);
    a.equal(await single(201).locator('.dex-result-region').innerText(),'Sinnoh');
    a.equal(await single(201).locator('.dex-result-region').getAttribute('title'),'Sinnoh');
    a.match(await single(201).getAttribute('title'),/not a combined species probability/);
    await search.fill('psyduck');await single(54).waitFor();
    a.match(await single(54).innerText(),/Safari Zone.*100% spawn/s);
    a.equal(await single(54).locator('.dex-result-region').innerText(),'Hoenn');
    a.equal(await single(54).locator('.dex-result-region').getAttribute('title'),'Hoenn');
    a.match(await single(54).getAttribute('title'),/capture and flee probabilities are separate/);
    a.match(await card(54).locator('[data-dex-result-multi]').innerText(),/Oreburgh Gate.*100%/s);
    a.equal(await card(54).locator('[data-dex-result-multi] .dex-result-region').innerText(),'Sinnoh');
    await card(54).locator('[data-starter-card-open]').click();
    const popup=page.getByRole('dialog',{name:'Psyduck details'});await popup.waitFor();
    await popup.getByText('Where to find it',{exact:true}).click();
    const results=popup.locator('[data-dex-ranked-results]');
    const safari=results.locator('[data-dex-encounter-row]').filter({has:page.getByRole('cell',{name:'Hoenn',exact:true})}).filter({has:page.locator('[data-dex-map-place]').filter({hasText:/^Safari Zone(?:\s+Map overview)?$/})}).filter({has:page.locator('[data-dex-time][title="Safari spawn rate, not catch rate"]').filter({hasText:/^100%$/})});
    a.ok(await safari.count()>0,'Hoenn Safari Zone 100% spawn rate must remain in the exact encounter row');
    const row=safari.first();
    await row.locator('details > summary').click();
    a.match(await row.innerText(),/Listed spawn rarity \(not capture probability\)/);
    a.match(await popup.locator('[data-dex-encounter-locations]').innerText(),/Safari percentages are spawn rates, not catch rates/);
    await popup.getByRole('button',{name:'Close Pokémon details'}).click();
    a.equal(await search.inputValue(),'psyduck');
    // Use current canonical area references, not invented map coordinates.
    await page.evaluate(()=>{
     const id='unova:dreamyard';
     V().ui.routeLibraryV5={id,region:'Unova',q:'',focusMode:'map',builtInMapByAreaV5:{[id]:{referenceLayer:'none'}}};
     V().routeChecksV5={ [JSON.stringify([id,'trainers','npc:unova:dreamyard:grunt-1'])]:true };
     go('Adventure','Route library');
    });
    const layer=mode=>page.locator('[data-map-reference-layer="'+mode+'"]');
    await layer('both').click();
    a.equal(await layer('both').getAttribute('aria-pressed'),'true');
    const referenceRows=()=>page.locator('[data-map-reference-key]').evaluateAll(buttons=>buttons.map(b=>({key:JSON.parse(b.dataset.mapReferenceKey),text:b.closest('.vrow').innerText})));
    let references=await referenceRows();
    const findRef=id=>references.find(r=>r.key[2]===id)?.text||'';
    a.match(findRef('npc:unova:dreamyard:grunt-1'),/Story required.*Marked complete/s);
    a.match(findRef('npc:unova:dreamyard:grunt-2'),/Story required.*Not marked complete/s);
    a.match(findRef('early-monkey-gift'),/Optional.*Not marked complete/s);
    a.match(findRef('npc:unova:dreamyard:eri'),/Requirement unknown/);
    await layer('none').click();
    a.equal((await referenceRows()).length,0);
    // The existing built-in Route 8 view can retain unknown classifications.
    await page.evaluate(()=>{
     const id='unova:route-8';
     V().ui.routeLibraryV5={id,region:'Unova',q:'',focusMode:'map',builtInMapByAreaV5:{[id]:{referenceLayer:'none'}}};
     rerender();
    });
    await layer('trainers').click();
    references=await referenceRows();
    a.match(findRef('npc:unova:route-8:pok-mon-ranger-lewis'),/Requirement unknown/);
    a.equal(await page.evaluate(()=>sub),'Route library');
    // Existing area screen: advisory exit review must not mutate run/checklist state.
    await page.evaluate(()=>{
     V().drafts.challengeV5={run:V5Challenge.newRun({id:'synthetic-exit-run',name:'Exit review fixture',at:Date.now(),mode:'story',catchMode:'area',progression:'strict'})};
     V().drafts.storyEvidenceV5=[];
     window.v5OpenCompactArea('unova:dreamyard');
    });
    const exitTab=page.locator('[data-ab-action="tab"][data-ab-value="exits"]');
    const beforeExit=await page.evaluate(()=>JSON.stringify([V().drafts.challengeV5.run,V().routeChecksV5]));
    await exitTab.click();
    const exitSummary=page.locator('[data-ab-exit-run-review]');
    a.match(await exitSummary.innerText(),/Before leaving · active playthrough/);
    a.match(await exitSummary.innerText(),/Required outstanding: [1-9]/);
    a.match(await exitSummary.innerText(),/Needs review: [1-9]/);
    a.match(await exitSummary.innerText(),/not proof of passage/);
    a.equal(await page.evaluate(()=>JSON.stringify([V().drafts.challengeV5.run,V().routeChecksV5])),beforeExit);
    a.equal(await page.locator('[data-area-browser]').getAttribute('data-screen'),'area');
    await page.evaluate(()=>{delete V().drafts.challengeV5;rerender()});
    a.equal(await exitSummary.count(),0);
    // Local synthetic snapshot: no external data, no changes to actual inventory.
    await page.evaluate(()=>{
     v5Owner=state.current;
     v5Loaded={...v5Loaded,species:{data:[{id:1,name:'Synthetic catcher',obtainable:true,stats:{},yields:{},abilities:[],moves:[{id:1},{id:2}],egg_groups:[],locations:[]}]},moves:{data:[{id:1,name:'False Swipe',skill_damage_type:'Physical'},{id:2,name:'Spore',skill_damage_type:'Status'}]},owned:{data:{records:[{object_id:'synthetic-private-id',species_id:1,species_name:'Synthetic catcher',level:40,moves:[{move_id:1},{move_id:2}]}]}}};
     V().drafts.savedBreedingPlansV5=[];V().ui.farmTeamPresetV5='catching';
     go('Workshop','Hunting resources');
    });
    const team=page.locator('[data-farm-team-panel]'),activity=team.locator('[data-farm-team-preset]');
    await team.locator('summary').click();
    a.match(await team.innerText(),/2 \/ 2 roles matched/);
    a.match(await team.innerText(),/Synthetic catcher/);
    a.doesNotMatch(await team.innerText(),/synthetic-private-id/);
    await activity.selectOption('hordes');
    a.equal(await team.getAttribute('open'),'');
    a.equal(await activity.inputValue(),'hordes');
    a.match(await team.innerText(),/0 \/ 1 roles matched/);
    a.match(await team.innerText(),/Missing roles: Horde caller/);
    a.equal(await activity.evaluate(el=>el===document.activeElement),true);
    await activity.selectOption('catching');
    a.match(await team.innerText(),/2 \/ 2 roles matched/);
    // Mixed historical report labels must not invent species artwork.
    const reportIcons=await page.evaluate(()=>{
     const saved=v5Loaded;
     try{
      v5Loaded={...saved,species:{data:[{id:1,name:'Synthetic catcher',forms:[]}]}};
      const known=V5ArtUI.knownSpeciesReference('Synthetic catcher');
      const unknown=V5ArtUI.knownSpeciesReference('Pickup item');
      const old=V().drafts.rotationsObservedV5;
      let rendered;
      try{
       const at=Date.now();
       V().drafts.rotationsObservedV5={rows:['Synthetic catcher','Pickup item'].map(label=>V5Rotations.observation({site:'great-marsh',area:'Synthetic area',label,at,confirmed:true})),calc:{base:'',bonus:30,encounters:1000}};
       const template=document.createElement('template');template.innerHTML=window.v5LocalRotationDetails();
       const rows=[...template.content.querySelectorAll('.vrow')];
       rendered=['Synthetic catcher','Pickup item'].map(label=>!!rows.find(r=>r.textContent.includes(label+' · slot'))?.querySelector('[data-rotation-label-art]'));
      }finally{if(old===undefined)delete V().drafts.rotationsObservedV5;else V().drafts.rotationsObservedV5=old}
      v5Loaded={...v5Loaded,items:{data:[{id:7,name:'Synthetic catcher',icon_id:7}]}};
      const collision=V5ArtUI.knownSpeciesReference('Synthetic catcher');
      v5Loaded={...v5Loaded,items:{data:[]}};
      v5Loaded={...v5Loaded,species:{data:[{id:1,name:'Synthetic catcher'},{id:2,name:'Synthetic catcher'}]}};
      return {known,unknown,rendered,collision,ambiguous:V5ArtUI.knownSpeciesReference('Synthetic catcher')};
     }finally{v5Loaded=saved}
    });
    a.ok(reportIcons.known);
    a.equal(reportIcons.unknown,'');
    a.equal(reportIcons.collision,'');
    a.deepEqual(reportIcons.rendered,[true,false]);
    a.equal(reportIcons.ambiguous,'');
    // Artwork audit leaves heavyweight controls unmounted until opened.
    await page.evaluate(()=>go('Settings','Artwork coverage'));
    const dup=page.locator('[data-art-duplicates]'),similar=page.locator('[data-art-similar]'),bulk=page.locator('[data-art-bulk]'),revalidate=page.locator('[data-art-revalidate]');
    await page.locator('#v5-art-audit-export').waitFor();
    for(const panel of [dup,similar,bulk,revalidate])a.equal(await panel.evaluate(el=>el.childElementCount),0);
    await dup.locator('..').locator('summary').click();
    await dup.getByRole('button',{name:'Scan selected pages'}).waitFor();
    await dup.locator('..').locator('summary').click();
    await dup.locator('..').locator('summary').click();
    a.equal(await dup.getByRole('button',{name:'Scan selected pages'}).count(),1);
    a.equal(await bulk.evaluate(el=>el.childElementCount),0);
    a.deepEqual(errors,[]);
    await page.close();
   }finally{await browser.close();}
  }
 }finally{await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});
