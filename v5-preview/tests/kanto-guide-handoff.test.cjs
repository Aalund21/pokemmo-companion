const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../v5-challenge.js'),R=require('../v5-route-tools.js'),A=require('../v5-story-evidence.js'),Ref=require('../reference/challenge-reference.json');
const routes=fs.readdirSync(path.join(__dirname,'../routes')).filter(x=>x.endsWith('.json')).map(x=>require(path.join(__dirname,'../routes',x)));
const route=n=>routes.find(x=>x.id==='kanto:'+n);
const refs=new Map([...Ref.objectives,...Ref.storyReviewCandidates].map(x=>[x.id,x]));
const bridge=['kanto-route24-rival','kanto-nugget-cale','kanto-nugget-ali','kanto-nugget-timmy','kanto-nugget-reli','kanto-nugget-ethan','kanto-nugget-rocket'];
const newRun=(mode='story',progression='flexible')=>C.newRun({id:'kanto-corridor',name:'Kanto corridor',mode,progression,at:Date.now()-60000});
function mark(history,run,id){
 const x=refs.get(id),r=routes.find(z=>z.id===x.areaId),at=run.startedAt+history.length+1;
 if(!x.targets.length){const q=C.guideActionTarget(r,JSON.stringify([r.id,'guide-action',id]));assert.ok(q);return A.record(history,run,r,R,C,{objective:q.key,at,confirmed:true,evidence:'Test of observed story action',kind:'story-action',result:q.result,actionCompleted:true});}
 const [kind,item]=x.targets[0];
 return A.record(history,run,r,R,C,{objective:JSON.stringify([r.id,kind,item]),at,confirmed:true,evidence:'Test of observed story outcome',kind:kind==='trainers'?'trainer-victory':'item-collected',result:kind==='trainers'?'victory':null,stage:kind==='trainers'?'story':null,actionCompleted:true});
}
function history(run,ids){return ids.reduce((h,id)=>mark(h,run,id),[])}
function plan(run,h){return C.storySequenceEvidence(run,'Kanto',routes,h,null,null)}
function next(run,n,h,exitBlock=null,override=null){return C.guideStoryHandoff(run,override||route(n),routes,plan(run,h),exitBlock)}
function destination(run,n,h,to,advisory){const q=next(run,n,h);assert.equal(q?.area.id,'kanto:'+to,n);assert.equal(q.advisory,advisory,n);return q}
test('Kanto reference additions bind exact existing trainer records and retain unknown classification',()=>{
 assert.deepEqual(Ref,require('../v5-challenge-reference.js'));const ids=[...bridge,'kanto-misty-win','kanto-surge-win'];
 for(const id of ids){const x=refs.get(id);assert.equal(x.classification,'unknown');assert.equal(x.kind,'battle');assert.equal(x.targets.length,1);assert.ok(x.sourceIds.every(s=>Ref.sources[s]));const hit=R.checkpoint(routes,JSON.stringify([x.areaId,...x.targets[0]]));assert.ok(hit?.entry);assert.equal(hit.entry.id,x.targets[0][1]);}
 const p=new Map(C.storyReferencePlan('Kanto',routes).map(x=>[x.id,x]));assert.ok([...p.values()].every(x=>x.sequenceStatus!=='order-review'));for(let i=1;i<bridge.length;i++)assert.ok(p.get(bridge[i]).previous.some(x=>x.id===bridge[i-1]));
 assert.ok(p.get('bill-ticket').previous.some(x=>x.id===bridge.at(-1)));
 assert.ok(!p.get('kanto-misty-win').previous.some(x=>x.id==='bill-ticket'));
});
test('Kanto bridge, Bill and Misty can be completed in either order without reversing the Route 4 ledge',()=>{
 const run=newRun();let h=history(run,['mt-moon-fossil-choice']);const before=JSON.stringify(h);
 destination(run,'mt-moon',h,'route-4',true);assert.match(destination(run,'route-4',h,'cerulean-city',true).note,/one-way/);
 destination(run,'cerulean-city',h,'route-24',true);assert.equal(next(run,'route-24',h),null);
 h=mark(h,run,'kanto-misty-win');destination(run,'cerulean-city',h,'route-24',true);
 for(const id of bridge.slice(0,-1))h=mark(h,run,id);assert.equal(next(run,'route-24',h),null);
 h=mark(h,run,bridge.at(-1));destination(run,'route-24',h,'route-25',true);
 assert.equal(next(run,'route-25',h),null);h=mark(h,run,'bill-ticket');destination(run,'route-25',h,'route-24',true);destination(run,'route-24',h,'cerulean-city',true);assert.equal(next(run,'cerulean-city',h),null);
 h=mark(h,run,'cerulean-rocket');destination(run,'cerulean-city',h,'route-5',false);assert.ok(h.length>JSON.parse(before).length);
 const billFirst=history(run,['mt-moon-fossil-choice',...bridge,'bill-ticket']);assert.equal(next(run,'cerulean-city',billFirst),null);
 const mistyReturn=mark(billFirst,run,'kanto-misty-win');assert.equal(next(run,'cerulean-city',mistyReturn),null);destination(run,'cerulean-city',mark(mistyReturn,run,'cerulean-rocket'),'route-5',false);
});
test('Kanto tunnel bypass, ship access and Cut handoff do not grant field permission or completion',()=>{
 for(const mode of ['story','rush','completion']){
  const run=newRun(mode),h=history(run,['mt-moon-fossil-choice','bill-ticket','kanto-misty-win','cerulean-rocket']),before=JSON.stringify(h);
  destination(run,'route-5',h,'underground-route-5-6',false);
  destination(run,'underground-route-5-6',h,'route-6',false);destination(run,'route-6',h,'vermilion-city',false);
  const ship=destination(run,'vermilion-city',h,'s-s-anne',true);assert.match(ship.note,/boarding is available/);assert.equal(next(run,'s-s-anne',h),null);
  const g=mark(h,run,'ss-anne-gary');assert.equal(next(run,'s-s-anne',g),null);
  const c=mark(g,run,'ss-anne-cut');destination(run,'s-s-anne',c,'vermilion-city',false);assert.equal(next(run,'vermilion-city',c),null);
  assert.equal(JSON.stringify(h),before);assert.equal(next(run,'vermilion-city',h,'Unresolved gate'),null);
  const invalid={...route('vermilion-city'),connections:route('vermilion-city').connections.map(e=>e.name==='S.S. Anne'?{...e,requires:['Surf']}:e)};assert.equal(next(run,'vermilion-city',h,null,invalid),null);
  const ambiguous={...route('route-5'),connections:[...route('route-5').connections,route('route-5').connections.find(e=>e.name==='Underground Route 5-6')]};assert.equal(next(run,'route-5',h,null,ambiguous),null);
 }
 const strict=newRun('story','strict'),h=history(strict,['mt-moon-fossil-choice','bill-ticket','kanto-misty-win','cerulean-rocket']);assert.equal(next(strict,'route-5',h),null);
});
test('actual Guide step rendering supports Mark done through the Cerulean and ship battles',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../v5-challenge-ui.js'),'utf8'),block=source.slice(source.indexOf('let guidePage=null'),source.indexOf('function activeGuide('));
 const profile={drafts:{storyEvidenceV5:[],leagueAttemptsV5:[]}},guideSteps=new Function('C','R','V5LeagueAttempts','V5RegionalFinale','V5StoryEvidence','V5ChallengeReference','V5Routes','V','access',block+'\nreturn guideSteps;')(C,R,null,null,A,Ref,routes,()=>profile,()=>null);
 const run=newRun();let h=history(run,['mt-moon-fossil-choice']);profile.drafts.storyEvidenceV5=h;
 const steps=n=>{const r=route(n),ctx=A.routingContext(h,run,r);return guideSteps(r,run,C.areaObjectives(ctx.run,r,ctx.checks,R,null),ctx,{pokemon:[]},{rows:[]})};
 const first=n=>steps(n).find(x=>!x.done),markFirst=(n,id)=>{const s=first(n),x=refs.get(id);assert.equal(s.action?.key,JSON.stringify([x.areaId,...x.targets[0]]),JSON.stringify(s));h=mark(h,run,id);profile.drafts.storyEvidenceV5=h};
 assert.equal(first('mt-moon').handoff?.id,'kanto:route-4');assert.equal(first('route-4').handoff?.id,'kanto:cerulean-city');
 assert.match(first('cerulean-city').title,/Misty/);markFirst('cerulean-city','kanto-misty-win');assert.equal(first('cerulean-city').handoff?.id,'kanto:route-24');
 for(const id of bridge)markFirst('route-24',id);assert.equal(first('route-24').handoff?.id,'kanto:route-25');
 markFirst('route-25','bill-ticket');assert.equal(first('route-25').handoff?.id,'kanto:route-24');
 markFirst('cerulean-city','cerulean-rocket');assert.equal(first('cerulean-city').handoff?.id,'kanto:route-5');
 assert.equal(first('vermilion-city').handoff?.id,'kanto:s-s-anne');markFirst('s-s-anne','ss-anne-gary');markFirst('s-s-anne','ss-anne-cut');
 assert.equal(first('s-s-anne').handoff?.id,'kanto:vermilion-city');markFirst('vermilion-city','kanto-surge-win');
 assert.equal(first('vermilion-city').handoff?.id,'kanto:route-6');
});
test('new Kanto run progresses from Pallet through the parcel return, forest and fossil choice',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../v5-challenge-ui.js'),'utf8'),block=source.slice(source.indexOf('let guidePage=null'),source.indexOf('function activeGuide('));
 const profile={drafts:{storyEvidenceV5:[],leagueAttemptsV5:[]}},guideSteps=new Function('C','R','V5LeagueAttempts','V5RegionalFinale','V5StoryEvidence','V5ChallengeReference','V5Routes','V','access',block+'\nreturn guideSteps;')(C,R,null,null,A,Ref,routes,()=>profile,()=>null);
 let run=newRun(),h=[];
 const steps=n=>{const r=route(n),ctx=A.routingContext(h,run,r);return guideSteps(r,run,C.areaObjectives(ctx.run,r,ctx.checks,R,null),ctx,{pokemon:[]},{rows:[]})};
 const first=n=>steps(n).find(x=>!x.done),markFirst=(n,id)=>{const s=first(n),x=refs.get(id);const key=x.targets.length?JSON.stringify([x.areaId,...x.targets[0]]):JSON.stringify([x.areaId,'guide-action',id]);assert.equal(s.action?.key,key,JSON.stringify(s));h=mark(h,run,id);profile.drafts.storyEvidenceV5=h};
 markFirst('pallet-town','pallet-starter');markFirst('pallet-town','pallet-first-rival');
 assert.equal(first('pallet-town').handoff?.id,'kanto:route-1');assert.equal(first('route-1').handoff?.id,'kanto:viridian-city');
 markFirst('viridian-city','viridian-parcel');assert.equal(first('viridian-city').handoff?.id,'kanto:route-1');assert.equal(first('route-1').handoff?.id,'kanto:pallet-town');
 assert.equal(first('pallet-town').parcelVisit,'parcel-return');const v=C.guidePalletParcelVisit(run,route('pallet-town'),plan(run,h));assert.equal(v.id,'parcel-return');
 run=C.recordStoryGuideVisit(run,route('pallet-town'),{stage:v.id,at:run.startedAt+h.length+1,confirmed:true,evidence:'Actual return'});
 markFirst('pallet-town','pallet-dex');assert.equal(first('pallet-town').handoff?.id,'kanto:route-1');
 assert.equal(first('route-1').handoff?.id,'kanto:viridian-city');assert.equal(first('viridian-city').handoff?.id,'kanto:route-2');assert.equal(first('route-2').handoff?.id,'kanto:viridian-forest');
 markFirst('viridian-forest','kanto-forest-north');assert.match(first('viridian-forest').note,/northern gate/);assert.equal(first('viridian-forest').handoff?.id,'kanto:route-2');assert.equal(first('route-2').handoff?.id,'kanto:pewter-city');
 markFirst('pewter-city','kanto-brock-win');assert.equal(first('pewter-city').handoff?.id,'kanto:route-3');assert.equal(first('route-3').handoff?.id,'kanto:mt-moon');
 assert.equal(steps('mt-moon').find(x=>x.title==='Choose one fossil').choiceActions.length,0);
 markFirst('mt-moon','kanto-mtmoon-fossil-nerd');assert.deepEqual(first('mt-moon').choiceActions.map(x=>x.label),['Dome Fossil','Helix Fossil']);
 h=mark(h,run,'mt-moon-fossil-choice');profile.drafts.storyEvidenceV5=h;assert.equal(first('mt-moon').handoff?.id,'kanto:route-4');
 assert.throws(()=>A.record(h,run,route('mt-moon'),R,C,{objective:JSON.stringify(['kanto:mt-moon','items','helix']),at:run.startedAt+h.length+1,confirmed:true,evidence:'Conflicting fossil',kind:'item-collected',actionCompleted:true}));
});
test('Surge to Fuji: actual rendered steps, two underground bypasses, optional Flash, separate ghost and rescue',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../v5-challenge-ui.js'),'utf8'),block=source.slice(source.indexOf('let guidePage=null'),source.indexOf('function activeGuide('));
 const profile={drafts:{storyEvidenceV5:[],leagueAttemptsV5:[]}},guideSteps=new Function('C','R','V5LeagueAttempts','V5RegionalFinale','V5StoryEvidence','V5ChallengeReference','V5Routes','V','access',block+'\nreturn guideSteps;')(C,R,null,null,A,Ref,routes,()=>profile,()=>null);
 const run=newRun();let h=history(run,['mt-moon-fossil-choice','bill-ticket','kanto-misty-win','cerulean-rocket','ss-anne-cut','kanto-surge-win']);profile.drafts.storyEvidenceV5=h;
 const steps=n=>{const r=route(n),ctx=A.routingContext(h,run,r);return guideSteps(r,run,C.areaObjectives(ctx.run,r,ctx.checks,R,null),ctx,{pokemon:[]},{rows:[]})};
 const first=n=>steps(n).find(x=>!x.done),handoff=(a,b)=>assert.equal(first(a)?.handoff?.id,'kanto:'+b,JSON.stringify(first(a)));
 const markFirst=(n,id)=>{const x=refs.get(id),key=x.targets.length?JSON.stringify([x.areaId,...x.targets[0]]):JSON.stringify([x.areaId,'guide-action',id]);assert.equal(first(n)?.action?.key,key,JSON.stringify(first(n)));h=mark(h,run,id);profile.drafts.storyEvidenceV5=h};
 for(const [a,b] of [['vermilion-city','route-6'],['route-6','underground-route-5-6'],['underground-route-5-6','route-5'],['route-5','cerulean-city'],['cerulean-city','route-9'],['route-9','route-10'],['route-10','rock-tunnel']])handoff(a,b);
 markFirst('rock-tunnel','kanto-rock-tunnel-cross');handoff('rock-tunnel','route-10');handoff('route-10','lavender-town');
 for(const [a,b] of [['lavender-town','route-8'],['route-8','underground-route-7-8'],['underground-route-7-8','route-7'],['route-7','celadon-city']])handoff(a,b);
 markFirst('celadon-city','kanto-erika-win');markFirst('celadon-city','celadon-tea');handoff('celadon-city','rocket-game-corner');
 markFirst('rocket-game-corner','kanto-hideout-guard');markFirst('rocket-game-corner','kanto-hideout-poster');markFirst('rocket-game-corner','hideout-lift-key');markFirst('rocket-game-corner','hideout-giovanni');markFirst('rocket-game-corner','hideout-scope');
 for(const [a,b] of [['rocket-game-corner','celadon-city'],['celadon-city','route-7'],['route-7','underground-route-7-8'],['underground-route-7-8','route-8'],['route-8','lavender-town'],['lavender-town','pokemon-tower']])handoff(a,b);
 markFirst('pokemon-tower','tower-gary');markFirst('pokemon-tower','tower-ghost');
 const target=refs.get('tower-rocket-rescue');
 for(const [kind,id] of target.targets){let key=JSON.stringify([target.areaId,kind,id]);assert.equal(first('pokemon-tower')?.action?.key,key,JSON.stringify(first('pokemon-tower')));h=A.record(h,run,route('pokemon-tower'),R,C,{objective:key,at:run.startedAt+h.length+1,confirmed:true,evidence:'Actual victory',kind:'trainer-victory',result:'victory',stage:'story',actionCompleted:true});profile.drafts.storyEvidenceV5=h;}
 handoff('pokemon-tower','lavender-town');assert.equal(first('pokemon-tower').scriptedHandoff,'tower-fuji');assert.match(first('pokemon-tower').note,/Speak to Mr. Fuji on 7F/);assert.equal(C.guideMapStepKey(route('pokemon-tower'),first('pokemon-tower')),JSON.stringify(['kanto:pokemon-tower','rooms','tower-fuji-rescue-scene']));assert.notEqual(plan(run,h).find(x=>x.id==='tower-fuji-flute').evidenceState,'observed');
 markFirst('lavender-town','tower-fuji-flute');handoff('lavender-town','route-12');
});
test('Kanto middle handoffs never assume Tea, Flash or Snorlax clearance and respect saved progress',()=>{
 const run=newRun(),h=history(run,['ss-anne-cut','kanto-surge-win']),copy=JSON.stringify(h);
 assert.equal(next(run,'route-11',h),null);assert.equal(next(run,'route-12',h),null);
 destination(run,'cerulean-city',h,'route-9',true);destination(run,'route-8',h,'underground-route-7-8',false);
 const changed={...route('cerulean-city'),connections:route('cerulean-city').connections.map(x=>x.name==='Route 9'?{...x,requires:['Surf']}:x)};
 assert.equal(next(run,'cerulean-city',h,null,changed),null);assert.equal(next(run,'rock-tunnel',h),null);
 const e=mark(h,run,'kanto-erika-win');destination(run,'celadon-city',e,'rocket-game-corner',false);
 const scope=mark(mark(e,run,'celadon-tea'),run,'hideout-scope');
 destination(run,'celadon-city',scope,'route-7',false);destination(run,'lavender-town',scope,'pokemon-tower',false);
 assert.equal(next(run,'pokemon-tower',scope),null);assert.equal(JSON.stringify(h),copy);
});
test('Fuji to Sabrina: exact independent Snorlax, Safari admission, two gifts, Tea clearance and Silph rescue',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../v5-challenge-ui.js'),'utf8'),block=source.slice(source.indexOf('let guidePage=null'),source.indexOf('function activeGuide('));
 const profile={drafts:{storyEvidenceV5:[],leagueAttemptsV5:[]}},guideSteps=new Function('C','R','V5LeagueAttempts','V5RegionalFinale','V5StoryEvidence','V5ChallengeReference','V5Routes','V','access',block+'\nreturn guideSteps;')(C,R,null,null,A,Ref,routes,()=>profile,()=>null);
 const run=newRun();let h=history(run,['ss-anne-cut','kanto-surge-win','celadon-tea','hideout-scope','kanto-erika-win','tower-fuji-flute']);
 const tower=refs.get('tower-rocket-rescue');for(const [kind,id] of tower.targets)h=A.record(h,run,route('pokemon-tower'),R,C,{objective:JSON.stringify([tower.areaId,kind,id]),at:run.startedAt+h.length+1,confirmed:true,evidence:'Actual victory',kind:'trainer-victory',result:'victory',stage:'story',actionCompleted:true});profile.drafts.storyEvidenceV5=h;
 const steps=n=>{const r=route(n),ctx=A.routingContext(h,run,r);return guideSteps(r,run,C.areaObjectives(ctx.run,r,ctx.checks,R,null),ctx,{pokemon:[]},{rows:[]})};
 const first=n=>steps(n).find(x=>!x.done),handoff=(a,b)=>assert.equal(first(a)?.handoff?.id,'kanto:'+b,JSON.stringify(first(a)));
 const markFirst=(n,id)=>{const x=refs.get(id),key=x.targets.length?JSON.stringify([x.areaId,...x.targets[0]]):JSON.stringify([x.areaId,'guide-action',id]);assert.equal(first(n)?.action?.key,key,JSON.stringify(first(n)));h=mark(h,run,id);profile.drafts.storyEvidenceV5=h};
 handoff('lavender-town','route-12');assert.equal(next(run,'route-12',h),null);
 markFirst('route-12','kanto-route12-snorlax');
 for(const [a,b] of [['route-12','route-13'],['route-13','route-14'],['route-14','route-15'],['route-15','fuchsia-city']])handoff(a,b);
 markFirst('fuchsia-city','kanto-koga-win');handoff('fuchsia-city','safari-zone');
 markFirst('safari-zone','safari-teeth');markFirst('safari-zone','safari-surf');handoff('safari-zone','fuchsia-city');
 markFirst('fuchsia-city','fuchsia-strength');
 for(const [a,b] of [['fuchsia-city','route-15'],['route-15','route-14'],['route-14','route-13'],['route-13','route-12'],['route-12','lavender-town'],['lavender-town','route-8']])handoff(a,b);
 assert.equal(next(run,'route-8',h),null);markFirst('route-8','kanto-route8-tea');handoff('route-8','saffron-city');handoff('saffron-city','silph-co');
 for(const id of ["silph-card-panel-out","silph-card-panel-back"])markFirst('silph-co',id);markFirst('silph-co','silph-card-key');
 for(const id of ["silph-card-exit-panel","silph-card-return-panel","silph-rival-panel"])markFirst('silph-co',id);markFirst('silph-co','silph-gary');markFirst('silph-co','silph-boardroom-panel');markFirst('silph-co','silph-giovanni');markFirst('silph-co','kanto-silph-master-ball');
 const completeSilph=h,silphKeys=new Set(["silph-card-panel-out", "silph-card-panel-back", "silph-card-exit-panel", "silph-card-return-panel", "silph-rival-panel", "silph-boardroom-panel"].map(id=>JSON.stringify(['kanto:silph-co','guide-action',id])));h=h.filter(x=>!silphKeys.has(x.objective));profile.drafts.storyEvidenceV5=h;assert.equal(h.length,completeSilph.length-6);handoff('silph-co','saffron-city');h=completeSilph;profile.drafts.storyEvidenceV5=h;
 handoff('silph-co','saffron-city');markFirst('saffron-city','kanto-sabrina-win');handoff('saffron-city','route-8');
});
test('Sabrina through Champion: sea and cave exits observed, Secret Key and last badges separate, single winning attempt',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../v5-challenge-ui.js'),'utf8'),block=source.slice(source.indexOf('let guidePage=null'),source.indexOf('function activeGuide('));
 const L=require('../v5-league-attempts.js'),F=require('../v5-regional-finale.js'),profile={drafts:{storyEvidenceV5:[],leagueAttemptsV5:[]}},guideSteps=new Function('C','R','V5LeagueAttempts','V5RegionalFinale','V5StoryEvidence','V5ChallengeReference','V5Routes','V','access',block+'\nreturn guideSteps;')(C,R,L,F,A,Ref,routes,()=>profile,()=>null);
 let run=newRun(),h=history(run,['pallet-starter','pallet-first-rival','viridian-parcel']);const v=C.guidePalletParcelVisit(run,route('pallet-town'),plan(run,h));run=C.recordStoryGuideVisit(run,route('pallet-town'),{stage:v.id,at:run.startedAt+h.length+1,confirmed:true,evidence:'Actual return'});h=['pallet-dex','kanto-brock-win','kanto-misty-win','ss-anne-cut','kanto-surge-win','celadon-tea','hideout-scope','kanto-erika-win','tower-fuji-flute','kanto-route12-snorlax','kanto-koga-win','safari-teeth','safari-surf','fuchsia-strength','kanto-route8-tea','silph-giovanni','kanto-sabrina-win'].reduce((acc,id)=>mark(acc,run,id),h);profile.drafts.storyEvidenceV5=h;
 const steps=n=>{const r=route(n),ctx=A.routingContext(h,run,r);return guideSteps(r,run,C.areaObjectives(ctx.run,r,ctx.checks,R,null),ctx,{pokemon:[]},{rows:[]})};
 const first=n=>steps(n).find(x=>!x.done),handoff=(a,b)=>assert.equal(first(a)?.handoff?.id,'kanto:'+b,JSON.stringify(first(a)));
 const markFirst=(n,id)=>{const x=refs.get(id),key=x.targets.length?JSON.stringify([x.areaId,...x.targets[0]]):JSON.stringify([x.areaId,'guide-action',id]);assert.equal(first(n)?.action?.key,key,JSON.stringify(first(n)));h=mark(h,run,id);profile.drafts.storyEvidenceV5=h};
 for(const [a,b] of [['saffron-city','route-8'],['route-8','lavender-town'],['lavender-town','route-12'],['route-12','route-13'],['route-13','route-14'],['route-14','route-15'],['route-15','fuchsia-city'],['fuchsia-city','route-19'],['route-19','route-20'],['route-20','seafoam-islands']])handoff(a,b);
 assert.equal(next(run,'seafoam-islands',h),null);markFirst('seafoam-islands','kanto-seafoam-cross');handoff('seafoam-islands','route-20');handoff('route-20','cinnabar-island');
 handoff('cinnabar-island','pokemon-mansion');for(const id of ["mansion-main-stairs","mansion-north-stairs","mansion-west-drop","mansion-basement-stairs"])markFirst('pokemon-mansion',id);markFirst('pokemon-mansion','mansion-secret-key');{const old=h,keys=new Set(["mansion-main-stairs","mansion-north-stairs","mansion-west-drop","mansion-basement-stairs"].map(id=>JSON.stringify(['kanto:pokemon-mansion','guide-action',id])));h=h.filter(x=>!keys.has(x.objective));profile.drafts.storyEvidenceV5=h;assert.equal(h.length,old.length-4);handoff('pokemon-mansion','cinnabar-island');h=old;profile.drafts.storyEvidenceV5=h;}handoff('pokemon-mansion','cinnabar-island');markFirst('cinnabar-island','kanto-blaine-win');
 for(const [a,b] of [['cinnabar-island','route-21'],['route-21','pallet-town'],['pallet-town','route-1'],['route-1','viridian-city']])handoff(a,b);
 markFirst('viridian-city','kanto-giovanni-win');handoff('viridian-city','route-22');markFirst('route-22','kanto-route22-rival');handoff('route-22','route-23');handoff('route-23','victory-road');
 for(const id of ["victory-road-first-ladder","victory-road-second-ladder","victory-road-boulder-drop","victory-road-return-ladder","victory-road-final-ladder"])markFirst('victory-road',id);markFirst('victory-road','kanto-victory-road-cross');{const old=h,keys=new Set(["victory-road-first-ladder","victory-road-second-ladder","victory-road-boulder-drop","victory-road-return-ladder","victory-road-final-ladder"].map(id=>JSON.stringify(['kanto:victory-road','guide-action',id])));h=h.filter(x=>!keys.has(x.objective));profile.drafts.storyEvidenceV5=h;assert.equal(h.length,old.length-5);handoff('victory-road','route-23');h=old;profile.drafts.storyEvidenceV5=h;}handoff('victory-road','route-23');handoff('route-23','indigo-plateau');
 const league=route('indigo-plateau');let attempts=[],at=run.startedAt+1000,i=0;
 function event(kind,opponent){attempts=L.apply(attempts,run,league,{kind,opponent,at:++at,eventId:'k-event-'+(++i),note:'Actual attempt event',confirmed:true,rosterConfirmed:true});profile.drafts.leagueAttemptsV5=attempts;}
 assert.equal(first('indigo-plateau').leagueEvent.kind,'start');event('start',null);
 const d=L.definition(league);event('victory',d.elite[0]);event('loss',d.elite[1]);assert.equal(first('indigo-plateau').leagueEvent.kind,'start');assert.equal(F.status(h,attempts,run,routes,'Kanto',L).ready,false);event('start',null);
 for(const id of [...d.elite,d.champion]){assert.equal(first('indigo-plateau').leagueEvent.opponent,id);event('victory',id)}
 assert.equal(F.status(h,attempts,run,routes,'Kanto',L).ready,true);assert.ok(steps('indigo-plateau').some(x=>x.done&&x.title==='Kanto storyline complete'));
});
