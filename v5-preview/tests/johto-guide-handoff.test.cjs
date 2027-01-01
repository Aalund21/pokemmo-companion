const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../v5-challenge.js'),R=require('../v5-route-tools.js'),A=require('../v5-story-evidence.js'),Ref=require('../reference/challenge-reference.json');
const routes=fs.readdirSync(path.join(__dirname,'../routes')).filter(x=>x.endsWith('.json')).map(x=>require(path.join(__dirname,'../routes',x)));
const route=n=>routes.find(x=>x.id==='johto:'+n),refs=new Map([...Ref.objectives,...Ref.storyReviewCandidates].map(x=>[x.id,x]));
const newRun=(mode='story')=>C.newRun({id:'johto-guide',name:'Johto Guide',mode,progression:'flexible',at:Date.now()-60000});
function mark(history,run,id){
 const x=refs.get(id),r=routes.find(z=>z.id===x.areaId),at=run.startedAt+history.length+1;
 if(!x.targets.length){const q=C.guideActionTarget(r,JSON.stringify([r.id,'guide-action',id]));assert.ok(q);return A.record(history,run,r,R,C,{objective:q.key,at,confirmed:true,evidence:'Observed story action',kind:'story-action',result:q.result,actionCompleted:true});}
 return x.targets.reduce((h,[kind,item])=>A.record(h,run,r,R,C,{objective:JSON.stringify([r.id,kind,item]),at:run.startedAt+h.length+1,confirmed:true,evidence:'Observed outcome',kind:kind==='trainers'?'trainer-victory':'item-collected',result:kind==='trainers'?'victory':null,stage:kind==='trainers'?'story':null,actionCompleted:true}),history)
}
const plan=(run,h)=>C.storySequenceEvidence(run,'Johto',routes,h,null,null);
function next(run,n,h,override=null,blocked=null){return C.guideStoryHandoff(run,override||route(n),routes,plan(run,h),blocked)}
test('Johto opening references are exact and handoffs preserve the return direction and field restrictions',()=>{
 assert.deepEqual(Ref,require('../v5-challenge-reference.js'));
 const run=newRun(),h=mark([],run,'elm-starter'),egg=mark(h,run,'route-30-egg');
 assert.equal(next(run,'route-30',h),null);assert.equal(next(run,'route-30',egg).area.id,'johto:cherrygrove-city');
 assert.equal(next(run,'route-29',egg),null);const rival=mark(egg,run,'johto-route29-rival');assert.equal(next(run,'route-29',rival).area.id,'johto:new-bark-town');
 const delivered=mark(rival,run,'elm-egg-delivery');assert.equal(next(run,'route-30',delivered).area.id,'johto:route-31');
 const tower=next(run,'violet-city',delivered);assert.equal(tower.area.id,'johto:sprout-tower');assert.equal(tower.advisory,true);
 const wrong={...route('violet-city'),connections:[...route('violet-city').connections,{name:'Sprout Tower',direction:'town entrance approach',requires:['Surf']}]};
 assert.equal(next(run,'violet-city',delivered,wrong),null);assert.equal(next(run,'violet-city',delivered,null,'blocked'),null);
 assert.equal(next(run,'ilex-forest',delivered),null);const cut=mark(delivered,run,'ilex-cut');assert.equal(next(run,'ilex-forest',cut).advisory,true);
 assert.equal(next(run,'route-36',delivered),null);
});
test('actual Johto Guide from Elm through Morty: separate eggs, radio quiz, badge dialogue, forest and tower',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../v5-challenge-ui.js'),'utf8'),block=source.slice(source.indexOf('let guidePage=null'),source.indexOf('function activeGuide('));
 const profile={drafts:{storyEvidenceV5:[],leagueAttemptsV5:[]}},guideSteps=new Function('C','R','V5LeagueAttempts','V5RegionalFinale','V5StoryEvidence','V5ChallengeReference','V5Routes','V','access',block+'\nreturn guideSteps;')(C,R,null,null,A,Ref,routes,()=>profile,()=>null);
 const run=newRun();let h=[];
 const steps=n=>{const r=route(n),ctx=A.routingContext(h,run,r);return guideSteps(r,run,C.areaObjectives(ctx.run,r,ctx.checks,R,null),ctx,{pokemon:[]},{rows:[]})};
 const first=n=>steps(n).find(x=>!x.done),handoff=(a,b)=>{const s=first(a);assert.equal(s?.handoff?.id,'johto:'+b,JSON.stringify(s));if(["violet-city>sprout-tower","ecruteak-city>burned-tower","goldenrod-city>goldenrod-radio-tower"].includes(a+'>'+b)){assert(s.advisoryHandoff);assert.equal(C.guideMapStepLocation(route(a),s).goal,JSON.stringify(['johto:'+a,'exits','handoff:johto:'+b]));}};
 const markFirst=(n,id)=>{const x=refs.get(id),key=x.targets.length?JSON.stringify([x.areaId,...x.targets[0]]):JSON.stringify([x.areaId,'guide-action',id]);assert.equal(first(n)?.action?.key,key,JSON.stringify(first(n)));h=mark(h,run,id);profile.drafts.storyEvidenceV5=h};
 markFirst('new-bark-town','elm-starter');markFirst('new-bark-town','elm-pokegear');handoff('new-bark-town','route-29');handoff('route-29','cherrygrove-city');
 markFirst('cherrygrove-city','cherrygrove-tour');markFirst('cherrygrove-city','cherrygrove-shoes');markFirst('cherrygrove-city','johto-cherrygrove-map');handoff('cherrygrove-city','route-30');
 markFirst('route-30','route-30-egg');handoff('route-30','cherrygrove-city');handoff('cherrygrove-city','route-29');markFirst('route-29','johto-route29-rival');handoff('route-29','new-bark-town');markFirst('new-bark-town','elm-egg-delivery');
 for(const [a,b] of [['new-bark-town','route-29'],['route-29','cherrygrove-city'],['cherrygrove-city','route-30'],['route-30','route-31'],['route-31','violet-city'],['violet-city','sprout-tower']])handoff(a,b);
 markFirst('sprout-tower','sprout-elder');markFirst('sprout-tower','sprout-flash');handoff('sprout-tower','violet-city');markFirst('violet-city','johto-falkner-win');markFirst('violet-city','johto-violet-egg');
 for(const [a,b] of [['violet-city','route-32'],['route-32','union-cave'],['union-cave','route-33'],['route-33','azalea-town']])handoff(a,b);
 markFirst('azalea-town','azalea-kurt');handoff('azalea-town','slowpoke-well');
 for(const [kind,id] of refs.get('slowpoke-rocket').targets){const r=route('slowpoke-well'),key=JSON.stringify([r.id,kind,id]);assert.equal(first('slowpoke-well')?.action?.key,key,JSON.stringify(first('slowpoke-well')));h=A.record(h,run,r,R,C,{objective:key,at:run.startedAt+h.length+1,confirmed:true,evidence:'Victory',kind:'trainer-victory',result:'victory',stage:'story',actionCompleted:true});profile.drafts.storyEvidenceV5=h;}
 handoff('slowpoke-well','azalea-town');markFirst('azalea-town','johto-bugsy-win');markFirst('azalea-town','azalea-silver');handoff('azalea-town','ilex-forest');markFirst('ilex-forest','ilex-cut');handoff('ilex-forest','route-34');handoff('route-34','goldenrod-city');
 markFirst('goldenrod-city','johto-radio-card');markFirst('goldenrod-city','johto-whitney-win');markFirst('goldenrod-city','johto-whitney-badge');markFirst('goldenrod-city','goldenrod-squirt');
 for(const [a,b] of [['goldenrod-city','route-35'],['route-35','national-park'],['national-park','route-36']])handoff(a,b);
 markFirst('route-36','route-36-sudowoodo');handoff('route-36','route-37');handoff('route-37','ecruteak-city');markFirst('ecruteak-city','ecruteak-rocket');markFirst('ecruteak-city','ecruteak-surf');handoff('ecruteak-city','burned-tower');markFirst('burned-tower','burned-tower-silver');markFirst('burned-tower','burned-tower-beasts');handoff('burned-tower','ecruteak-city');markFirst('ecruteak-city','johto-morty-win');handoff('ecruteak-city','route-38');
 assert.equal(h.length,30);
});
test('Morty to Pryce: actual lighthouse return, Surf-only sea route, two executives and separate signal and Whirlpool',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../v5-challenge-ui.js'),'utf8'),block=source.slice(source.indexOf('let guidePage=null'),source.indexOf('function activeGuide('));
 const profile={drafts:{storyEvidenceV5:[],leagueAttemptsV5:[]}},guideSteps=new Function('C','R','V5LeagueAttempts','V5RegionalFinale','V5StoryEvidence','V5ChallengeReference','V5Routes','V','access',block+'\nreturn guideSteps;')(C,R,null,null,A,Ref,routes,()=>profile,()=>null);
 let run=newRun(),h=['ecruteak-rocket','ecruteak-surf','burned-tower-silver','burned-tower-beasts','johto-morty-win'].reduce((acc,id)=>mark(acc,run,id),[]);profile.drafts.storyEvidenceV5=h;
 const steps=n=>{const r=route(n),ctx=A.routingContext(h,run,r);return guideSteps(r,run,C.areaObjectives(ctx.run,r,ctx.checks,R,null),ctx,{pokemon:[]},{rows:[]})};
 const first=n=>steps(n).find(x=>!x.done),handoff=(a,b)=>{const s=first(a);assert.equal(s?.handoff?.id,'johto:'+b,JSON.stringify(s));if(["violet-city>sprout-tower","ecruteak-city>burned-tower","goldenrod-city>goldenrod-radio-tower"].includes(a+'>'+b)){assert(s.advisoryHandoff);assert.equal(C.guideMapStepLocation(route(a),s).goal,JSON.stringify(['johto:'+a,'exits','handoff:johto:'+b]));}};
 const markFirst=(n,id)=>{const x=refs.get(id),key=x.targets.length?JSON.stringify([x.areaId,...x.targets[0]]):JSON.stringify([x.areaId,'guide-action',id]);assert.equal(first(n)?.action?.key,key,JSON.stringify(first(n)));h=mark(h,run,id);profile.drafts.storyEvidenceV5=h};
 for(const [a,b] of [['ecruteak-city','route-38'],['route-38','route-39'],['route-39','olivine-city'],['olivine-city','glitter-lighthouse']])handoff(a,b);
 markFirst('glitter-lighthouse','lighthouse-jasmine');handoff('glitter-lighthouse','olivine-city');handoff('olivine-city','route-40');handoff('route-40','route-41');handoff('route-41','cianwood-city');
 const both={...route('route-41'),connections:route('route-41').connections.map(e=>e.name==='Cianwood City'?{...e,requires:['Surf','Whirlpool']}:e)};
 assert.equal(next(run,'route-41',h,both),null);
 markFirst('cianwood-city','cianwood-medicine');markFirst('cianwood-city','johto-chuck-win');markFirst('cianwood-city','johto-fly');
 for(const [a,b] of [['cianwood-city','route-41'],['route-41','route-40'],['route-40','olivine-city'],['olivine-city','glitter-lighthouse']])handoff(a,b);
 assert.equal(first('glitter-lighthouse').johtoVisit,'medicine-return');const visit=C.guideJohtoReturnVisit(run,route('glitter-lighthouse'),plan(run,h));
 run=C.recordStoryGuideVisit(run,route('glitter-lighthouse'),{stage:visit.id,at:run.startedAt+h.length+1,confirmed:true,evidence:'Actual return'});
 markFirst('glitter-lighthouse','lighthouse-medicine-delivery');handoff('glitter-lighthouse','olivine-city');markFirst('olivine-city','johto-jasmine-win');
 for(const [a,b] of [['olivine-city','route-39'],['route-39','route-38'],['route-38','ecruteak-city'],['ecruteak-city','route-42']])handoff(a,b);
 markFirst('route-42','route42-strength');handoff('route-42','mahogany-town');handoff('mahogany-town','route-43');handoff('route-43','lake-of-rage');
 markFirst('lake-of-rage','johto-rage-boss');markFirst('lake-of-rage','rage-lance');handoff('lake-of-rage','route-43');handoff('route-43','mahogany-town');handoff('mahogany-town','team-rocket-hq');
 markFirst('team-rocket-hq','hq-passwords');markFirst('team-rocket-hq','johto-hq-petrel');markFirst('team-rocket-hq','johto-hq-ariana');markFirst('team-rocket-hq','hq-signal');markFirst('team-rocket-hq','hq-whirlpool');
 handoff('team-rocket-hq','mahogany-town');markFirst('mahogany-town','johto-pryce-win');handoff('mahogany-town','route-42');
 assert.equal(h.length,20);
});
test('Pryce to Lance: Radio keys, Rising Badge, actual Kimono return and complete boss, single winning League attempt',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../v5-challenge-ui.js'),'utf8'),block=source.slice(source.indexOf('let guidePage=null'),source.indexOf('function activeGuide('));
 const L=require('../v5-league-attempts.js'),F=require('../v5-regional-finale.js'),profile={drafts:{storyEvidenceV5:[],leagueAttemptsV5:[]}},guideSteps=new Function('C','R','V5LeagueAttempts','V5RegionalFinale','V5StoryEvidence','V5ChallengeReference','V5Routes','V','access',block+'\nreturn guideSteps;')(C,R,L,F,A,Ref,routes,()=>profile,()=>null);
 let run=newRun(),h=['elm-starter','elm-pokegear','cherrygrove-tour','cherrygrove-shoes','johto-cherrygrove-map','route-30-egg','johto-route29-rival','elm-egg-delivery','johto-falkner-win','johto-violet-egg','johto-bugsy-win','johto-jasmine-win','ecruteak-rocket','ecruteak-surf','burned-tower-silver','burned-tower-beasts','johto-morty-win','johto-radio-card','johto-whitney-win','johto-whitney-badge','goldenrod-squirt','route-36-sudowoodo','lighthouse-jasmine','cianwood-medicine','johto-chuck-win','hq-passwords','johto-hq-petrel','johto-hq-ariana','hq-signal','hq-whirlpool','johto-pryce-win','rage-lance','route42-strength'].reduce((acc,id)=>mark(acc,run,id),[]);profile.drafts.storyEvidenceV5=h;const initialMarks=h.length;
 const steps=n=>{const r=route(n),ctx=A.routingContext(h,run,r);return guideSteps(r,run,C.areaObjectives(ctx.run,r,ctx.checks,R,null),ctx,{pokemon:[]},{rows:[]})};
 const first=n=>steps(n).find(x=>!x.done),handoff=(a,b)=>{const s=first(a);assert.equal(s?.handoff?.id,'johto:'+b,JSON.stringify(s));if(["violet-city>sprout-tower","ecruteak-city>burned-tower","goldenrod-city>goldenrod-radio-tower","route-44>ice-path","ice-path>blackthorn-city","blackthorn-city>dragon-s-den","goldenrod-radio-tower>goldenrod-city","goldenrod-city>goldenrod-tunnel","goldenrod-tunnel>goldenrod-city","dragon-s-den>blackthorn-city","ecruteak-city>bellchime-trail","bellchime-trail>bell-tower","bellchime-trail>ecruteak-city","bell-tower>bellchime-trail","route-46>route-29"].includes(a+'>'+b)){assert(s.advisoryHandoff);assert.equal(C.guideMapStepLocation(route(a),s).goal,JSON.stringify(['johto:'+a,'exits','handoff:johto:'+b]));}};
 const markFirst=(n,id)=>{const x=refs.get(id),key=x.targets.length?JSON.stringify([x.areaId,...x.targets[0]]):JSON.stringify([x.areaId,'guide-action',id]);assert.equal(first(n)?.action?.key,key,JSON.stringify(first(n)));h=mark(h,run,id);profile.drafts.storyEvidenceV5=h};
 const visit=(n,id)=>{assert.equal(first(n)?.johtoVisit,id,JSON.stringify(first(n)));const v=C.guideJohtoReturnVisit(run,route(n),plan(run,h));run=C.recordStoryGuideVisit(run,route(n),{stage:v.id,at:run.startedAt+h.length+1,confirmed:true,evidence:'Actual return'});};
 for(const [a,b] of [['mahogany-town','route-42'],['route-42','ecruteak-city'],['ecruteak-city','route-37'],['route-37','route-36'],['route-36','national-park'],['national-park','route-35'],['route-35','goldenrod-city']])handoff(a,b);
 visit('goldenrod-city','rocket-takeover');assert.deepEqual(C.guideMapStepLocation(route('goldenrod-city'),first('goldenrod-city')),{area:'Goldenrod Tunnel',goal:JSON.stringify(['johto:goldenrod-tunnel','npcs','interaction:johto:goldenrod-tunnel:rocket-uniform-grunt']),crossArea:true});markFirst('goldenrod-city','radio-disguise');handoff('goldenrod-city','goldenrod-radio-tower');
 for(const id of ["johto-radio-first-up-1","johto-radio-first-up-2","johto-radio-first-up-3","johto-radio-first-up-4"])markFirst('goldenrod-radio-tower',id);markFirst('goldenrod-radio-tower','radio-petrel');markFirst('goldenrod-radio-tower','johto-basement-key');handoff('goldenrod-radio-tower','goldenrod-city');handoff('goldenrod-city','goldenrod-tunnel');
 for(const id of ["johto-tunnel-basement-stairs"])markFirst('goldenrod-tunnel',id);markFirst('goldenrod-tunnel','johto-tunnel-rival');for(const id of ["johto-tunnel-warehouse-door"])markFirst('goldenrod-tunnel',id);markFirst('goldenrod-tunnel','johto-tunnel-card');handoff('goldenrod-tunnel','goldenrod-city');handoff('goldenrod-city','goldenrod-radio-tower');
 for(const id of ["johto-radio-return-up-1","johto-radio-return-up-2","johto-radio-return-east"])markFirst('goldenrod-radio-tower',id);markFirst('goldenrod-radio-tower','johto-radio-proton');for(const id of ["johto-radio-east-up-5"])markFirst('goldenrod-radio-tower',id);markFirst('goldenrod-radio-tower','johto-radio-ariana');markFirst('goldenrod-radio-tower','radio-archer');markFirst('goldenrod-radio-tower','johto-rainbow-wing');
 for(const [a,b] of [['goldenrod-radio-tower','goldenrod-city'],['goldenrod-city','route-35'],['route-35','national-park'],['national-park','route-36'],['route-36','route-37'],['route-37','ecruteak-city'],['ecruteak-city','route-42'],['route-42','mahogany-town'],['mahogany-town','route-44'],['route-44','ice-path']])handoff(a,b);
 markFirst('ice-path','johto-waterfall');for(const id of ["johto-ice-first-ladder","johto-ice-boulder-ladder","johto-ice-center-ladder","johto-ice-east-ladder","johto-ice-return-b1","johto-ice-final-ladder"])markFirst('ice-path',id);markFirst('ice-path','johto-ice-kimono');handoff('ice-path','blackthorn-city');markFirst('blackthorn-city','johto-clair-win');handoff('blackthorn-city','dragon-s-den');markFirst('dragon-s-den','dragon-den-trial');markFirst('dragon-s-den','johto-rising-badge');
 for(const [a,b] of [['dragon-s-den','blackthorn-city'],['blackthorn-city','route-45'],['route-45','route-46'],['route-46','route-29'],['route-29','new-bark-town']])handoff(a,b);
 const masterKey=JSON.stringify(['johto:new-bark-town','items','elm-master-ball']);
 assert.ok(!A.routingContext(h,run,route('new-bark-town')).blockedObjectives.some(x=>x.key===masterKey));
 const withoutWhitney=h.filter(x=>!x.objective.includes('johto-whitney-badge'));
 assert.ok(A.routingContext(withoutWhitney,run,route('new-bark-town')).blockedObjectives.some(x=>x.key===masterKey));
 markFirst('new-bark-town','johto-elm-master');for(const [a,b] of [['new-bark-town','route-29'],['route-29','cherrygrove-city'],['cherrygrove-city','route-30'],['route-30','route-31'],['route-31','violet-city'],['violet-city','route-36'],['route-36','route-37'],['route-37','ecruteak-city']])handoff(a,b);
 visit('ecruteak-city','kimono-finale');markFirst('ecruteak-city','johto-kimono-sequence');markFirst('ecruteak-city','ecruteak-clear-bell');handoff('ecruteak-city','bellchime-trail');handoff('bellchime-trail','bell-tower');for(const id of ["bell-tower-up-1f","bell-tower-up-2f","bell-tower-up-3f","bell-tower-up-4f","bell-tower-up-5f","bell-tower-up-6f","bell-tower-up-7f","bell-tower-8f-south-panel","bell-tower-9f-west-panel","bell-tower-8f-central-panel","bell-tower-up-9f","bell-tower-up-10f"])markFirst('bell-tower',id);markFirst('bell-tower','bell-tower-ho-oh');
 for(const [a,b] of [['bell-tower','bellchime-trail'],['bellchime-trail','ecruteak-city'],['ecruteak-city','route-37'],['route-37','route-36'],['route-36','violet-city'],['violet-city','route-31'],['route-31','route-30'],['route-30','cherrygrove-city'],['cherrygrove-city','route-29'],['route-29','new-bark-town'],['new-bark-town','route-27'],['route-27','tohjo-falls']])handoff(a,b);
 markFirst('tohjo-falls','johto-tohjo-cross');for(const [a,b] of [['tohjo-falls','route-27'],['route-27','route-26'],['route-26','pokemon-league-reception-gate'],['pokemon-league-reception-gate','victory-road']])handoff(a,b);
 markFirst('victory-road','johto-rock-climb');markFirst('victory-road','johto-league-rival');handoff('victory-road','indigo-plateau');
 assert.equal(h.length-initialMarks,49);
 // Older saves with the later story observations retain those observations;
 // adding reference stairs must not require replaying completed takeover or cave segments.
 const newPassageIds=new Set(["johto-radio-first-up-1","johto-radio-first-up-2","johto-radio-first-up-3","johto-radio-first-up-4","johto-tunnel-basement-stairs","johto-tunnel-warehouse-door","johto-radio-return-up-1","johto-radio-return-up-2","johto-radio-return-east","johto-radio-east-up-5","johto-ice-first-ladder","johto-ice-boulder-ladder","johto-ice-center-ladder","johto-ice-east-ladder","johto-ice-return-b1","johto-ice-final-ladder"]);
 const completed=h;h=h.filter(event=>{const key=JSON.parse(event.objective);return !newPassageIds.has(key[2]);});profile.drafts.storyEvidenceV5=h;
 for(const area of ['goldenrod-radio-tower','goldenrod-tunnel','ice-path'])assert(!steps(area).some(step=>!step.done&&step.keys?.some(k=>newPassageIds.has(JSON.parse(k)[2]))));
 assert.equal(h.length,completed.length-16);h=completed;profile.drafts.storyEvidenceV5=h;
 const league=route('indigo-plateau');let attempts=[],at=run.startedAt+1000,i=0;
 function event(kind,opponent){attempts=L.apply(attempts,run,league,{kind,opponent,at:++at,eventId:'j-event-'+(++i),note:'Actual attempt event',confirmed:true,rosterConfirmed:true});profile.drafts.leagueAttemptsV5=attempts;}
 assert.equal(first('indigo-plateau').leagueEvent.kind,'start');event('start',null);const d=L.definition(league);event('victory',d.elite[0]);event('loss',d.elite[1]);assert.equal(first('indigo-plateau').leagueEvent.kind,'start');assert.equal(F.status(h,attempts,run,routes,'Johto',L).ready,false);event('start',null);
 for(const id of [...d.elite,d.champion]){assert.equal(first('indigo-plateau').leagueEvent.opponent,id);event('victory',id)}
 assert.equal(F.status(h,attempts,run,routes,'Johto',L).ready,true);assert.ok(steps('indigo-plateau').some(x=>x.done&&x.title==='Johto storyline complete'));
});
