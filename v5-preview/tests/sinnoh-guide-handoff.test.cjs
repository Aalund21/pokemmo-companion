const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Ref=require('../reference/challenge-reference.json'),C=require('../v5-challenge.js'),R=require('../v5-route-tools.js'),A=require('../v5-story-evidence.js'),L=require('../v5-league-attempts.js'),F=require('../v5-regional-finale.js');
const routes=fs.readdirSync(path.join(__dirname,'../routes')).filter(x=>/^sinnoh-.*\.json$/.test(x)).map(x=>require(path.join(__dirname,'../routes',x)));
const route=n=>routes.find(x=>x.id==='sinnoh:'+n),refs=new Map([...Ref.objectives,...Ref.storyReviewCandidates].map(x=>[x.id,x]));
test('Sinnoh Guide through Cynthia follows the full storyline with explicit return visits and consecutive League wins',()=>{
 assert.deepEqual(Ref,require('../v5-challenge-reference.js'));
 const source=fs.readFileSync(path.join(__dirname,'../v5-challenge-ui.js'),'utf8'),block=source.slice(source.indexOf('let guidePage=null'),source.indexOf('function activeGuide('));
 const profile={drafts:{storyEvidenceV5:[],leagueAttemptsV5:[]}},guideSteps=new Function('C','R','V5LeagueAttempts','V5RegionalFinale','V5StoryEvidence','V5ChallengeReference','V5Routes','V','access',block+'\nreturn guideSteps;')(C,R,L,F,A,Ref,routes,()=>profile,()=>null);
 let run=C.newRun({id:'sinnoh-guide',name:'Sinnoh Guide',mode:'story',progression:'flexible',at:Date.now()-60000}),h=[],t=run.startedAt;
 const steps=n=>{const r=route(n),ctx=A.routingContext(h,run,r);return guideSteps(r,run,C.areaObjectives(ctx.run,r,ctx.checks,R,null),ctx,{pokemon:[]},{rows:[]})};
 const first=n=>steps(n).find(x=>!x.done),handoff=(a,b,travel=false)=>{const s=first(a);assert.equal(s?.handoff?.id,'sinnoh:'+b,JSON.stringify(s));assert.equal(Boolean(s.travelHandoff),travel);};
 const mark=(n,id,index=0)=>{const x=refs.get(id),r=route(n),target=x.targets[index],key=target?JSON.stringify([r.id,...target]):JSON.stringify([r.id,'guide-action',id]),q=target?null:C.guideActionTarget(r,key);
  assert.equal(first(n)?.action?.key,key,JSON.stringify({n,id,first:first(n),steps:steps(n).map(v=>[v.title,v.done,v.action])}));
  h=A.record(h,run,r,R,C,{objective:key,at:++t,confirmed:true,evidence:'Observed outcome',kind:target?target[0]==='trainers'?'trainer-victory':'item-collected':'story-action',result:target?.[0]==='trainers'?'victory':q?.result??null,stage:target?.[0]==='trainers'?'story':null,actionCompleted:true});profile.drafts.storyEvidenceV5=h;
 };

 function visit(n,id){assert.equal(first(n)?.sinnohVisit,id,JSON.stringify(first(n)));run=C.recordStoryGuideVisit(run,route(n),{stage:id,at:++t,confirmed:true,evidence:'Actual return'});if(n==='veilstone-city'&&id==='after-veilstone-gym'){const g=JSON.stringify(['sinnoh:veilstone-city','rooms','veilstone-dex-grunts-scene']),k=JSON.stringify(['sinnoh:veilstone-city','trainers','npc:sinnoh:veilstone-city:gym-leader-maylene']);assert.equal(C.guideSinnohMayleneMapPrior(run,route(n),g,h,t+1),k);assert.equal(C.guideSinnohMayleneMapPrior(run,route(n),g,h.filter(x=>x.objective!==k),t+1),null);}if(n==='twinleaf-town'&&id==='after-rowan')assert.equal(C.guideSinnohParcelReturnArrival(run,route(n),JSON.stringify(['sinnoh:twinleaf-town','rooms','sinnoh-parcel']),h,t+1),true);}
 for(const event of require('./sinnoh-guide-scenario.json')){
  if(event.action==='mark'&&event.id==='sinnoh-byron-win'){const goal=JSON.stringify(['sinnoh:canalave-city','trainers','npc:sinnoh:canalave-city:gym-leader-byron']);assert.equal(C.guideSinnohIronReturnReference(run,route(event.area),goal,h,t+1),true);assert.equal(C.guideSinnohIronReturnReference(run,route(event.area),goal,h.filter(x=>x.areaId!=='sinnoh:iron-island'),t+1),false);}
  if(event.action==='mark')mark(event.area,event.id,event.index);
  else if(event.action==='handoff')handoff(event.area,event.next,event.travel);
  else if(event.action==='visit')visit(event.area,event.id);
  else assert.fail('Unknown scenario action');
 }
 assert.equal(h.length,101);
 const fullHqHistory=h,hqKeys=new Set(["warehouse-east-stairs", "warehouse-up-b1f", "warehouse-west-panel", "warehouse-next-panel", "warehouse-up-1f", "warehouse-2f-west-panel", "warehouse-down-2f", "warehouse-down-to-key", "hq-enter-2f", "hq-meeting-panel", "hq-hall-west-panel", "hq-rest-room-stairs", "hq-3f-west-panel", "hq-cyrus-stairs", "hq-lab-panel", "hq-control-room-door"].map(id=>JSON.stringify([refs.get(id).areaId,'guide-action',id])));
 h=h.filter(x=>!hqKeys.has(x.objective));profile.drafts.storyEvidenceV5=h;assert.equal(h.length,85);
 handoff('galactic-warehouse','veilstone-city');handoff('team-galactic-hq','veilstone-city');
 h=fullHqHistory;profile.drafts.storyEvidenceV5=h;
 const league=route('pokemon-league'),d=L.definition(league);let attempts=[],i=0;
 function event(kind,opponent){attempts=L.apply(attempts,run,league,{kind,opponent,at:++t,eventId:'sinnoh-event-'+(++i),note:'Actual attempt event',confirmed:true,rosterConfirmed:true});profile.drafts.leagueAttemptsV5=attempts;}
 assert.equal(first('pokemon-league').leagueEvent.kind,'start');event('start',null);event('victory',d.elite[0]);event('loss',d.elite[1]);assert.equal(first('pokemon-league').leagueEvent.kind,'start');assert.equal(F.status(h,attempts,run,routes,'Sinnoh',L).ready,false);event('start',null);
 for(const id of [...d.elite,d.champion]){assert.equal(first('pokemon-league').leagueEvent.opponent,id);event('victory',id)}
 assert.equal(F.status(h,attempts,run,routes,'Sinnoh',L).ready,true);assert.ok(steps('pokemon-league').some(x=>x.done&&x.title==='Sinnoh storyline complete'));
});
