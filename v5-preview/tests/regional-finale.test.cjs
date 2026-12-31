const test=require('node:test'),assert=require('node:assert/strict'),F=require('../v5-regional-finale.js'),L=require('../v5-league-attempts.js');
const now=100000,run={id:'run',startedAt:1000},id='unova:pokemon-league',castle='unova:n-s-castle';
const league={id,region:'Unova',trainers:['shauntal-1','marshal-2','grimsley-3','caitlin'].map(x=>({id:'npc:'+id+':elite-four-'+x,name:x}))};
const castleRoute={id:castle,region:'Unova',trainers:['n','team-plasma-leader-ghetsis'].map(x=>({id:'npc:'+castle+':'+x,name:x}))};
const home={id:'unova:nuvema-town',region:'Unova',items:[{id:'super-rod',name:'Super Rod'}]};
const routes=[league,castleRoute,home];
function completed(){let h=[],at=2000;for(const [kind,opponent] of [['start',null],...L.definition(league).elite.map(x=>['victory',x])])h=L.apply(h,run,league,{kind,opponent,at,eventId:'e'+at++,note:'Reviewed',confirmed:true,rosterConfirmed:true},now);return h}
const castleEvidence=F.castleObjectives.map((objective,i)=>({runId:run.id,areaId:castle,objective,kind:i===0?'story-action':'trainer-victory',at:3000+i}));
const looker={runId:run.id,areaId:home.id,objective:F.lookerObjective,kind:'item-collected',source:'manual-reviewed-observation',at:3500};
const evidence=[...castleEvidence,looker];
const finish={at:4000,confirmed:true,storyComplete:true,evidence:'Reviewed regional story end'};
test('Unova Elite Four alone never qualifies for regional finale',()=>{
 const h=completed();
 assert.equal(F.status([],h,run,routes,'Unova',L,now).ready,false);
 for(let i=0;i<4;i++)assert.equal(F.status(evidence.filter((x,j)=>j!==i),h,run,routes,'Unova',L,now).ready,false);
 assert.throws(()=>F.candidate([],h,run,routes,'Unova',L,finish,now),/pending/);
 assert.equal(F.status(castleEvidence,h,run,routes,'Unova',L,now).ready,false);
 assert.equal(F.status(evidence,h,run,routes,'Unova',L,now).ready,true);
 for(const patch of [{runId:'other'},{at:2999},{at:now+1},{source:'imported'}])assert.equal(F.status([...castleEvidence,{...looker,...patch}],h,run,routes,'Unova',L,now).ready,false);
 assert.deepEqual(F.candidate(evidence,h,run,routes,'Unova',L,finish,now),{kind:'region',targetId:'Unova',at:4000,confirmed:true,confirmOpen:false,evidence:finish.evidence});
});
test('wrong-run, early, ambiguous or missing finale evidence stays pending',()=>{
 const h=completed();
 for(const patch of [{runId:'other'},{at:1999},{at:now+1},{kind:'item-collected'}])assert.equal(F.status([{...evidence[0],...patch},...evidence.slice(1)],h,run,routes,'Unova',L,now).ready,false);
 assert.equal(F.status([...evidence,evidence[0]],h,run,routes,'Unova',L,now).ready,false);
 assert.equal(F.status(evidence,h,run,[league],'Unova',L,now).ready,false);
 assert.equal(F.status([],[],run,[{id:'hoenn:ever-grande-city',region:'Hoenn',trainers:[]}],'Hoenn',L,now).rows[0].state,'reference-review');
 for(const patch of [{storyComplete:false},{confirmed:false},{at:3000}])assert.throws(()=>F.candidate(evidence,h,run,routes,'Unova',L,{...finish,...patch},now));
});


test('Ghetsis must follow both temporary capture and N in the same run',()=>{
 const h=completed();
 for(const [times,expected] of [[[3000,3100,3200],true],[[3100,3000,3200],false],[[3000,3200,3100],false],[[3200,3000,3100],false],[[3200,3100,3000],false],[[3000,3100,1999],false],[[3000,3200,3200],false]]){
 const events=[...castleEvidence.map((e,i)=>({...e,at:times[i]})),looker];
 assert.equal(F.status(events,h,run,routes,'Unova',L,now).ready,expected);
 if(!expected)assert.throws(()=>F.candidate(events,h,run,routes,'Unova',L,finish,now),/pending/);
 }
});

test('post-finale bedroom cue requires the actual newest reviewed defeat of Ghetsis',()=>{
 const h=completed(),marks=castleEvidence.map(x=>({...x,source:'manual-reviewed-observation',evidence:'Observed battle'}));
 const pending=(events=marks,r=run,a=h)=>F.homeReturnPending(events,a,r,routes,L,now);
 assert.equal(pending(),true);
 assert.equal(pending(marks,run,[]),false);
 assert.equal(pending(marks.slice(0,2)),false);
 assert.equal(pending([...marks,looker]),false);
 for(const patch of [{source:'imported'},{evidence:''},{runId:'another'},{at:now+1}])assert.equal(pending([...marks.slice(0,2),{...marks[2],...patch}]),false);
 assert.equal(pending([...marks,{...marks[0],kind:'item-collected',at:marks[2].at}]),false);
 assert.equal(pending([...marks,{...looker,objective:'other',at:marks[2].at+1}]),false);
 assert.equal(pending(marks,{...run,storyGuideVisits:[{runId:run.id,confirmed:true,at:marks[2].at+1}]}),false);
 assert.equal(pending([...marks,{...looker,runId:'another'}]),true);
});
