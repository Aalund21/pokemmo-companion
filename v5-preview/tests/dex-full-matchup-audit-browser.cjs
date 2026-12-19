/* Audits compact cards against the reviewed base roster and 17-type matrix, no imports. */
const a=require('node:assert/strict'),{createHash}=require('node:crypto'),{chromium,webkit}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer(),engine=process.env.V5_TRACKER_TEST_ENGINE==='webkit'?webkit:chromium;
const rosterDigest='10be530173dfd67b92a033476ce47c2a1bb9af2d5b94529f325874fba56edf91';
const matrixDigest='a89ec103e9f756e6efc24c9af302879498183700b2ad0c4dbce5b22756efcd99';
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port,b=await engine.launch();
 try{for(const width of engine===webkit?[320,390,430]:[320,390,430,1280]){
  const page=await b.newPage({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await page.goto(origin);await page.waitForFunction(()=>v5ReadState.status==='ready');
  await page.evaluate(()=>go('Adventure','Find Pokémon'));
  const dataset=await page.evaluate(()=>{
   const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").trim();
   const all=V5DexDetail.types;
   return {
    roster:names.map((name,i)=>[i+1,norm(name),[...v5DexTrackerMeta(i+1).types].sort()]),
    matrix:[all,all.map(attack=>[attack,all.map(defender=>V5DexDetail.match(attack,[defender]))])]
   };
  });
  a.equal(dataset.roster.length,649);
  a.equal(digest(dataset.roster),rosterDigest);
  a.equal(digest(dataset.matrix),matrixDigest);
  const ids=new Set(),bad=[];
  for(let pageNo=0;pageNo<22;pageNo++){
   await page.locator('[data-dex-live-results][data-dex-match-ready="true"]').waitFor();
   const rows=await page.locator('[data-starter-select]').evaluateAll(cards=>cards.map(card=>{
    const id=Number(card.dataset.starterSelect),box=n=>n.getBoundingClientRect();
    const meta=v5DexTrackerMeta(id),expected=V5DexDetail.defense(meta.types.map(t=>t.toUpperCase()));
    const groups=[[[4,2],'Weak'],[[.5,.25],'Resist'],[[0],'Immune']];
    const observed=[...card.querySelectorAll('[data-dex-type-matchups] .dex-match-line')];
    const typing=[...card.querySelectorAll('.dex-result-heading .dex-result-types [data-dex-type]')].map(x=>x.dataset.dexType);
    const issues=[];
    const matchup=card.querySelector('.dex-matchups-mini');
    const scale=Number(matchup?.style.getPropertyValue('--dex-match-scale'));
    if(Math.abs(box(card).height-183)>.5)issues.push('card footprint changed: '+box(card).height);
    if(!scale||scale>1||matchup.scrollHeight>matchup.clientHeight||matchup.scrollWidth>matchup.clientWidth)issues.push('matchups exceeded fixed space at scale '+scale);
    if(typing.join('/')!==meta.types.join('/'))issues.push('typing');
    const matchChips=[...matchup.querySelectorAll('.dex-type-chip')];
    if(new Set(matchChips.map(chip=>getComputedStyle(chip).fontSize)).size>1||matchChips.some(chip=>getComputedStyle(chip).justifyContent!=='center'||getComputedStyle(chip).alignItems!=='center'))issues.push('mismatched or off-center bubbles');
    for(const row of observed){
     const units=[...row.querySelectorAll('[data-dex-damage-multiplier]')];
     if(units.some((unit,i)=>i>0&&box(unit).top<box(units[i-1]).bottom-.25))issues.push('multipliers share a row');
    }
    if(observed.length!==3)issues.push('missing matchup rows');
    observed.forEach((row,i)=>{
     const [mults,label]=groups[i],title=row.querySelector('b');
     const target=mults.flatMap(m=>expected.find(r=>r.mult===m).types.map(t=>t.toLowerCase())).sort();
     if(title?.getAttribute('aria-label')!==({Weak:'Weaknesses',Resist:'Resistances',Immune:'Immunities'})[label])issues.push(label+' title');
     if(!target.length){if(!row.querySelector('.dex-match-none'))issues.push(label+' empty marker');return;}
     const chips=[...row.querySelectorAll('[data-dex-type]')],bounds=box(row),band=box(card.querySelector('.dex-matchups-mini'));
     if(chips.map(n=>n.dataset.dexType).sort().join('/')!==target.join('/'))issues.push(label+' chip identities');
     if(chips.some(n=>n.hidden||n.textContent.toLowerCase()!==n.dataset.dexType||parseFloat(getComputedStyle(n).fontSize)<8||box(n).width===0))issues.push(label+' hidden, abbreviated or tiny chip');
     if(bounds.top<band.top-.5||bounds.bottom>band.bottom+.5||band.left<box(card.querySelector('.dex-result-heading > span:first-child')).right-.5||band.bottom>box(card.querySelector('.dex-result-stats')).top+.5)issues.push(label+' matchup band overlaps card content');
     if(chips.some(n=>box(n).top<bounds.top-.5||box(n).bottom>bounds.bottom+.5||box(n).left<bounds.left-.5||box(n).right>bounds.right+.5))issues.push(label+' clipped or overlapping chip');
     if(row.querySelector('[data-dex-match-more]'))issues.push(label+' overflow still requires a tap');
     if(row.scrollWidth>row.clientWidth+1)issues.push(label+' horizontal overflow');

    });
    const side=card.querySelector('.dex-result-side'),egg=card.querySelector('[data-dex-result-eggs]'),ratios=card.querySelector('[data-dex-result-ratios]');
    const within=(n,container,tolerance=1)=>{if(!n||!container)return false;const r=box(n),c=box(container);return r.left>=c.left-tolerance&&r.right<=c.right+tolerance&&r.top>=c.top-tolerance&&r.bottom<=c.bottom+tolerance;};
    if(!within(egg,side)||Math.abs(box(card.querySelector('.dex-result-training')).top-box(egg).bottom)>6.5)issues.push('egg group outside the expanded side rail');
    if(!within(ratios,side))issues.push('gender label outside reserved side rail');
    if(egg&&(egg.scrollWidth>egg.clientWidth+1||egg.scrollHeight>egg.clientHeight+1))issues.push('egg group text clipped');
    if(ratios&&[...ratios.querySelectorAll(':scope > span')].some(n=>!within(n,side)))issues.push('gender ratio clipped');
    if(egg&&meta.groups.length&&!(egg.textContent||'').includes(meta.groups.join(' / ')))issues.push('egg group label mismatch');
    if(id===3){
     const ev=card.querySelector('[data-dex-result-ev] .dex-result-value');
     if(!ev||!(/SpA\s*\+2\s*·\s*SpD\s*\+1/).test(ev.textContent)||ev.scrollWidth>ev.clientWidth+1||!within(ev,card.querySelector('[data-dex-result-ev]'))||!within(ev,card.querySelector('.dex-result-training')))issues.push('Venusaur EV values clipped or missing');
    }
    const rank=card.querySelector('[data-dex-bst-rank]'),match=card.querySelector('[data-dex-type-matchups]');
    const tier=card.querySelector('.dex-result-tier'),heading=card.querySelector('.dex-result-heading');
    if(!within(rank,heading)||tier&&!within(tier,heading)||!match||box(rank).right>box(match).left+1||Math.abs(box(card.querySelector('.dex-result-stats')).top-box(card.querySelector('.dex-result-badges')).bottom)>5)issues.push('badges cross their reserved header');
    return {id,issues};
   }));
   for(const row of rows){a.ok(!ids.has(row.id),'duplicate ID '+row.id);ids.add(row.id);if(row.issues.length)bad.push(row);}
   if(pageNo<21)await page.locator('[data-starter-page="'+(pageNo+1)+'"]').click();
  }
  a.equal(ids.size,649);
  a.equal(bad.length,0,JSON.stringify({width,count:bad.length,examples:bad.slice(0,16)}));
  a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(width===390){
   const detail=await page.evaluate(async()=>{
    const seen=new Set(),issues=[];
    for(let i=0;i<names.length;i++){
     const id=i+1,types=v5DexTrackerMeta(id).types,combo=types.slice().sort().join('/');
     if(seen.has(combo))continue;
     seen.add(combo);
     if(!v5OpenRequestedSpecies(names[i])){issues.push({id,reason:'navigation'});continue;}
     const popup=document.querySelector('#starter-dex-popup[data-species="'+id+'"]');
     const header=popup?.querySelector('[data-dex-species-identity]');
     const rows=popup?.querySelector('[data-dex-combat] [data-dex-type-matchups]');
     const shown=header?[...header.querySelectorAll('[data-dex-type]')].map(n=>n.dataset.dexType):[];
     const expected=V5DexDetail.defense(types.map(t=>t.toUpperCase())).filter(r=>r.mult!==1).flatMap(r=>r.types.map(t=>[r.mult,t.toLowerCase()].join(':'))).sort();
     const actual=rows?[...rows.querySelectorAll('[data-dex-damage-multiplier] [data-dex-type]')].map(n=>[n.closest('[data-dex-damage-multiplier]').dataset.dexDamageMultiplier,n.dataset.dexType].join(':')).sort():[];
     if(shown.join('/')!==types.join('/')||actual.join('/')!==expected.join('/'))issues.push({id,reason:'detailed typings or matchups'});
     if(rows){const bounds=rows.getBoundingClientRect();if([...rows.querySelectorAll('[data-dex-type]')].some(n=>{const r=n.getBoundingClientRect();return n.textContent.toLowerCase()!==n.dataset.dexType||parseFloat(getComputedStyle(n).fontSize)<11||r.left<bounds.left-.5||r.right>bounds.right+.5;}))issues.push({id,reason:'detailed chip clipped or unreadable'});}
     if(seen.size%10===0)await new Promise(requestAnimationFrame);
    }
    return {count:seen.size,issues};
   });
   a.equal(detail.count,106);
   a.deepEqual(detail.issues,[]);
  }
  a.deepEqual(errors,[]);
  await page.close();console.log('Audited all 649 rendered cards and 289 chart cells at '+width+'px'+(width===390?' plus 106 detailed-card type combinations':''));
 }}finally{await b.close();server.close()}
})().catch(err=>{console.error(err);server.close();process.exitCode=1});
