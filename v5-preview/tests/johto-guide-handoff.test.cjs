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
 const first=n=>steps(n).find(x=>!x.done),handoff=(a,b)=>assert.equal(first(a)?.handoff?.id,'johto:'+b,JSON.stringify(first(a)));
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
 markFirst('route-36','route-36-sudowoodo');handoff('route-36','route-37');handoff('route-37','ecruteak-city');markFirst('ecruteak-city','ecruteak-rocket');markFirst('ecruteak-city','ecruteak-surf');handoff('ecruteak-city','burned-tower');markFirst('burned-tower','burned-tower-silver');markFirst('burned-tower','burned-tower-beasts');handoff('burned-tower','ecruteak-city');markFirst('ecruteak-city','johto-morty-win');assert.equal(next(run,'ecruteak-city',h),null);
 assert.equal(h.length,30);
});
