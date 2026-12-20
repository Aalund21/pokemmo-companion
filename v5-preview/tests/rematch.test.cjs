const test=require('node:test'),assert=require('node:assert/strict'),r=require('../v5-rematch.js');
const H=3600000,start=100*H,trainer={id:'npc:one',region:'Unova'},gym={id:'gym:Unova:1',region:'Unova'},others=['npc:two','npc:three','npc:four','npc:five','gym:Kanto:0'],ids=[trainer.id,gym.id,...others,'gym:Unova:0','e4:Unova','frontier','gym','trainer'];
const log=(a,n=5)=>({[a.id]:{last:start},...Object.fromEntries(others.slice(0,n).map((id,i)=>[id,{last:start+(i+1)*60000}]))});
test('six hours and five other eligible wins both required',()=>{assert.equal(r.evaluate(trainer,log(trainer),ids,{},start+6*H-1).ready,false);assert.equal(r.evaluate(trainer,log(trainer,4),ids,{},start+6*H).gate,1);assert.equal(r.evaluate(trainer,log(trainer),ids,{},start+6*H).ready,true)});
test('gym needs regional Elite Four and 18 hours',()=>{assert.equal(r.evaluate(gym,log(gym),ids,{},start+18*H).locked,true);assert.equal(r.evaluate(gym,log(gym),ids,{Kanto:true},start+18*H).ready,false);assert.equal(r.evaluate(gym,log(gym),ids,{Unova:true},start+18*H-1).ready,false);assert.equal(r.evaluate(gym,log(gym),ids,{Unova:true},start+18*H).ready,true)});
test('ignore composite, other activities, duplicate IDs, and future wins',()=>{let l=log(trainer,2);for(const id of ['gym:Unova:0','e4:Unova','frontier','gym','trainer'])l[id]={last:start+H};l[others[2]]={last:start+7*H};assert.equal(r.evaluate(trainer,l,[...ids,others[0]],{},start+6*H).gate,3)});
test('manual override cannot shorten official cooldown; unlogged is unknown',()=>{let l=log(trainer);l[trainer.id].override=start+H;assert.equal(r.evaluate(trainer,l,ids,{},start+H).ready,false);assert.equal(r.evaluate(trainer,{},ids,{},start+6*H).gate,null);assert.equal(r.evaluate(trainer,{},ids,{},start+6*H).ready,false)});
test('three Striaton opponents are independent',()=>{for(const id of ['gym:Unova:striaton-cilan','gym:Unova:striaton-chili','gym:Unova:striaton-cress'])assert.equal(r.kind(id),'gym');assert.equal(r.kind('gym:Unova:0'),null)});

test('source trainer registration requires confirmation workflow and prevents duplicate or ambiguous records',()=>{
 const route={id:'r',region:'Hoenn',name:'Route 104',source:{url:'https://example.com'}},trainer={id:'npc:hoenn:route-104:cindy',name:'Lady Cindy',rematchListed:true,listedReward:476};
 let p=r.registration(route,trainer,[]);assert.equal(p.status,'Not registered');assert.equal(p.activity.id,trainer.id);assert.equal(p.activity.hours,6);assert.equal(p.activity.last,undefined);assert.equal(p.activity.reward,undefined);assert.equal(p.activity.routeCheckpoint,JSON.stringify(['r','trainers',trainer.id]));
 assert.equal(r.evaluate(p.activity,{},[p.activity.id],{},start).ready,false);
 assert.equal(r.registration(route,trainer,[p.activity]).status,'Registered');assert.equal(r.registration(route,trainer,[{...p.activity,id:'npc:custom:old'}]).status,'Possible existing record');
 assert.equal(r.registration(route,trainer,[{...p.activity,id:'npc:custom:old',location:'Unknown'}]).status,'Review same-name records');
 assert.equal(r.registration(route,trainer,[{...p.activity,region:'Kanto',id:'npc:custom:old'}]).status,'Not registered');
 assert.throws(()=>r.registration(route,{...trainer,rematchListed:false},[]));
});

test('mixed route checks distinct eligible opponents and never mutates records',()=>{
 const all=[trainer,gym,...others.map(id=>({id,region:'Kanto'}))],records=log(trainer),before=JSON.stringify(records);
 const q=r.routeReview([trainer.id,...others],all,records,{},start+6*H);
 assert.equal(q.cycleSufficient,false); // Kanto gym region not unlocked
 assert.equal(q.locked,1);assert.equal(q.rows[0].ready,false);assert.equal(q.rows[0].gate,1);assert.equal(JSON.stringify(records),before);
 assert.equal(r.routeReview([trainer.id,...others],all,records,{Kanto:true},start+18*H).cycleSufficient,true);
 assert.throws(()=>r.routeReview([trainer.id,trainer.id],all,records,{},start+6*H));
 assert.throws(()=>r.routeReview(['e4:Unova'],all,records,{},start+6*H));
});
test('unlogged route opponents do not count as simulated victories',()=>{
 const all=[trainer,...others.map(id=>({id,region:'Kanto'}))],records={[trainer.id]:{last:start}};
 const q=r.routeReview([...others,trainer.id],all,records,{Kanto:true},start+18*H);
 assert.equal(q.unknown,5);assert.equal(q.rows[5].gate,5);assert.equal(q.rows[5].ready,false);
});
test('recording actual victory uses explicit timestamp without shortening other timers',()=>{
 const old=log(trainer),at=start+7*H,updated=r.recordWin(trainer,old,at,at+1);
 assert.equal(updated[trainer.id].last,at);assert.equal(updated[trainer.id].override,0);assert.equal(old[trainer.id].last,start);
 assert.equal(updated[others[0]],old[others[0]]);
 assert.throws(()=>r.recordWin(trainer,old,at+2,at+1));assert.throws(()=>r.recordWin({id:'e4:Unova'},old,at,at+1));
});

test('regional unlocks follow exact storyline checkpoints without requiring duplicate manual input',()=>{
 const data={Kanto:{story:['Other','Defeat Elite Four and Champion']},Johto:{story:['Defeat Elite Four and Champion']},Unova:{story:['Complete initial Pokémon League and N’s Castle storyline','Defeat Champion in rematch']},Hoenn:{story:['Other']}};
 const checks={'Kanto:story1':true,'Johto:gym7':true,'Unova:story1':true},manual={Hoenn:true};
 const rows=r.regionalUnlocks(data,checks,manual);
 assert.deepEqual(r.unlockFlags(rows),{Kanto:true,Johto:false,Unova:false,Hoenn:true});
 assert.equal(rows.Kanto.source,'Storyline completion');assert.equal(rows.Hoenn.source,'Manual Elite Four confirmation');
 assert.equal(r.regionalUnlocks(data,{'Unova:story0':true},{}).Unova.unlocked,true);
 assert.equal(r.regionalUnlocks(data,{},{}).Kanto.unlocked,false);
 assert.equal(r.regionalUnlocks(data,{},{}).Hoenn.storyKey,null);
});
test('eligible gym IDs require their own region unlock, while normal trainers do not',()=>{
 const all=[trainer,gym,{id:'gym:Kanto:0',region:'Kanto'},{id:'npc:excluded',eligible:false},{id:'e4:Unova',region:'Unova'}];
 assert.deepEqual(r.eligibleOpponentIds(all,{Kanto:true}),[trainer.id,'gym:Kanto:0']);
 assert.deepEqual(r.eligibleOpponentIds(all,{}),[trainer.id]);
 assert.deepEqual(r.eligibleOpponentIds(all,{Unova:true,Kanto:true}),[trainer.id,gym.id,'gym:Kanto:0']);
});

test('ready shortlist distinguishes unlocks, missing logs, cooldowns, other wins and ready opponents',()=>{
 const all=[{...trainer,name:'One'},{...gym,name:'Gym'},...others.map((id,i)=>({id,name:'Other '+i,region:'Kanto'})),{id:'npc:unknown',name:'Unknown',region:'Hoenn'},{id:'npc:blocked',name:'Blocked',region:'Johto'}];
 const records={...log(trainer),['npc:blocked']:{last:start+6*H},[gym.id]:{last:start}},now=start+6*H;
 const q=r.readyOpponents(all,records,{Kanto:true},{state:'all'},now);
 assert.equal(q.rows.find(x=>x.activity.id===trainer.id).state,'ready');
 assert.equal(q.rows.find(x=>x.activity.id===gym.id).state,'locked');
 assert.equal(q.rows.find(x=>x.activity.id==='npc:unknown').state,'unknown');
 assert.equal(q.rows.find(x=>x.activity.id==='npc:blocked').state,'cooldown');
 assert.deepEqual(r.readyOpponents(all,records,{Kanto:true},{state:'ready',region:'Unova'},now).rows.map(x=>x.activity.id),[trainer.id]);
});
test('rematch source handoff distinguishes reviewed checkpoint and unconfirmed exact-name candidate',()=>{
 const routes=[{id:'r',name:'Route 3',region:'Unova',trainers:[{id:'npc:one',name:'One',rematchListed:true}]}],a={...trainer,name:'One',location:'Route 3'},key=JSON.stringify(['r','trainers','npc:one']),tools={checkpoint:(rs,k)=>k===key?{kind:'trainers',route:rs[0],entry:rs[0].trainers[0],key}:null};
 assert.equal(r.opponentReference(a,routes,tools).candidate,key);
 assert.equal(r.opponentReference(a,routes,tools).target,null);
 assert.equal(r.opponentReference({...a,routeCheckpoint:key},routes,tools).target.key,key);
 assert.equal(r.opponentReference({...a,routeCheckpoint:'bad'},routes,tools).target,null);
 assert.equal(r.opponentReference({...a,region:'Kanto'},routes,tools).area,null);
});

test('run tracking uses actual gross, full elapsed duration, and explicit costs',()=>{
 const a={...trainer,name:'One'},b={id:'npc:two',region:'Unova',name:'Two'},startAt=start,now=start+40*60000;
 let run=r.runStart('a','Test loop',startAt,'amulet',now);
 run=r.runBattle(run,a,{at:start+5*60000,gross:1200,battleMinutes:3},now);
 run=r.runBattle(run,b,{at:start+12*60000,gross:1800,battleMinutes:4},now);
 assert.equal(r.runMetrics(run).net,null);
 const done=r.runFinish(run,{at:start+20*60000,travel:100,healing:50,bonus:300,other:50},now);
 assert.deepEqual(r.runMetrics(done),{gross:3000,battleMinutes:7,elapsed:20,cost:500,net:2500,perHour:7500,overheadMinutes:13});
 assert.equal(run.endedAt,null);
 assert.throws(()=>r.runBattle(run,a,{at:start+15*60000,gross:1200,battleMinutes:1},now));
 assert.throws(()=>r.runFinish(run,{at:start+20*60000,travel:'',healing:0,bonus:0,other:0},now));
});
test('projection requires samples for every opponent and matching payout conditions',()=>{
 const a={...trainer,name:'One'},b={id:'npc:two',region:'Unova',name:'Two'},now=start+60*60000;
 const make=(id,bonus,gross)=>r.runFinish(r.runBattle(r.runStart(id,'Run',start,bonus,now),a,{at:start+5*60000,gross,battleMinutes:4},now),{at:start+10*60000,travel:0,healing:0,bonus:0,other:0},now);
 const history=[make('a','none',1000),make('b','none',2000),make('c','amulet',3000)];
 const q=r.runProjection([a.id],history,'none',6,100);
 assert.equal(q.rows[0].samples,2);assert.equal(q.gross,1500);assert.equal(q.net,1400);assert.equal(q.perHour,8400);
 assert.equal(r.runProjection([a.id,b.id],history,'none',6,100).perHour,null);
 assert.equal(r.runProjection([a.id],history,'none','','').net,null);
 assert.equal(r.runProjection([a.id],history,'amulet',6,0).gross,3000);
});
test('run logs reject impossible timing, missing payouts, and non-rematch opponents',()=>{
 const now=start+20*60000,run=r.runStart('a','Run',start,'none',now),a={...trainer,name:'One'};
 assert.throws(()=>r.runBattle(run,a,{at:start+60000,gross:500,battleMinutes:10},now));
 assert.throws(()=>r.runBattle(run,a,{at:start+60000,gross:'',battleMinutes:1},now));
 assert.throws(()=>r.runBattle(run,{id:'e4:Unova'},{at:start+60000,gross:500,battleMinutes:1},now));
 assert.throws(()=>r.runBattle(run,a,{at:now+1,gross:500,battleMinutes:1},now));
});

test('recommendations use observed payouts, group recorded locations, and respect time budget and unlocks',()=>{
 const a={...trainer,name:'A',location:'Route 3'},b={id:'npc:two',name:'B',region:'Unova',location:'Route 3'},c={id:'npc:three',name:'C',region:'Unova',location:'Route 4'},g={...gym,name:'Gym',location:'Route 3'},u={id:'npc:unknown',name:'Unknown',region:'Unova'},now=start+30*H;
 const all=[a,b,c,g,u,...Array.from({length:5},(_,i)=>({id:'npc:gate'+i,region:'Unova',name:'Gate '+i}))];
 const records=Object.fromEntries([a,b,c,g].map(x=>[x.id,{last:start}]));
 for(let i=0;i<5;i++)records['npc:gate'+i]={last:start+60000*(i+1)};
 const runs=[{endedAt:start+H,bonus:'none',battles:[{opponent:a.id,gross:1000,battleMinutes:2},{opponent:b.id,gross:900,battleMinutes:2},{opponent:c.id,gross:600,battleMinutes:2},{opponent:g.id,gross:10000,battleMinutes:1}]}];
 const f={region:'Unova',bonus:'none',budgetMinutes:10,changeMinutes:3,reserveMinutes:2,expenses:100,startLocation:'Route 3'};
 const before=JSON.stringify(records),q=r.recommendRun(all,records,{},runs,f,now);
 assert.deepEqual(q.rows.map(x=>x.id),[a.id,b.id]);assert.equal(q.elapsed,6);assert.equal(q.gross,1900);assert.equal(q.net,1800);assert.equal(q.perHour,18000);
 assert.equal(q.unobserved.includes(u.id),true);assert.equal(q.rows.some(x=>x.id===g.id),false);assert.equal(JSON.stringify(records),before);
 assert.equal(r.recommendRun(all,records,{Unova:true},runs,f,now).rows[0].id,g.id);
 assert.equal(r.recommendRun(all,records,{},runs,{...f,bonus:'amulet'},now).rows.length,0);
 assert.throws(()=>r.recommendRun(all,records,{},runs,{...f,changeMinutes:''},now));
});
test('reserve cannot manufacture cooldown readiness and unknown locations are distinct stops',()=>{
 const a={...trainer,name:'A'},b={id:'npc:two',region:'Unova',name:'B'},now=start+6*H-60000;
 const all=[a,b,...Array.from({length:5},(_,i)=>({id:'npc:gate'+i,region:'Unova',name:'Gate '+i}))],records={[a.id]:{last:start},[b.id]:{last:start}};
 for(let i=0;i<5;i++)records['npc:gate'+i]={last:start+60000*(i+1)};
 const runs=[{endedAt:start+H,bonus:'none',battles:[{opponent:a.id,gross:1000,battleMinutes:2},{opponent:b.id,gross:900,battleMinutes:2}]}];
 const f={budgetMinutes:15,changeMinutes:0,reserveMinutes:5,expenses:0};
 assert.equal(r.recommendRun(all,records,{},runs,f,now).rows.length,0);
 const q=r.recommendRun(all,records,{},runs,{...f,changeMinutes:2},now+60000);
 assert.deepEqual(q.rows.map(x=>x.travelMinutes),[2,2]);assert.equal(q.elapsed,13);
});
test('bonus comparison never fills missing sample coverage or unknown expenses',()=>{
 const id=trainer.id,runs=[{endedAt:start+H,bonus:'none',battles:[{opponent:id,gross:1000,battleMinutes:5}]},{endedAt:start+H,bonus:'amulet',battles:[{opponent:id,gross:1500,battleMinutes:5}]}];
 const rows=r.compareRunBonuses([id],runs,{none:{overhead:5,cost:0},amulet:{overhead:5,cost:600}});
 assert.equal(rows[0].perHour,6000);assert.equal(rows[1].perHour,5400);assert.equal(rows[2].perHour,null);
 assert.equal(r.compareRunBonuses([id],runs,{}).find(x=>x.bonus==='none').net,null);
});

test('play-along snapshots loop and only counts wins inside session; skipping is reversible',()=>{
 const a={...trainer,name:'A'},b={id:'npc:two',region:'Unova',name:'B'},ids=[a.id,b.id],all=[a,b],t=start+H,session=r.playStart(ids,all,t);
 ids.reverse();assert.deepEqual(session.ids,[a.id,b.id]);
 const records={[a.id]:{last:t-1},[b.id]:{last:t+1000}};
 const q=r.playReview(session,all,records,{},t+2000);
 assert.equal(q.won,1);assert.equal(q.current.id,a.id);
 const skip=r.playSkip(session,a.id);
 assert.equal(r.playReview(skip,all,records,{},t+2000).current,null);
 assert.equal(r.playReview(r.playSkip(skip,a.id,true),all,records,{},t+2000).current.id,a.id);
 assert.equal(session.skipped.length,0);
 assert.equal(r.playReview(session,all,{[a.id]:{last:t+3000}}, {},t+2000).won,0);
 assert.throws(()=>r.playStart([a.id,a.id],all,t));
});
test('travel review distinguishes same area, missing access, unresolved chains and checked chains',()=>{
 const a={id:'a'},b={id:'b'},routes=[a,b],tools={referencePath:(rs,from,to,opts)=>opts.available===null||opts.available.includes('Surf')?{status:'Source-listed chain',required:['Surf'],steps:[{from,to,requires:['Surf']}]}:{status:'No sourced chain',required:[],steps:[]}};
 assert.equal(r.travelReview(a,a,routes,tools).status,'Same area — local path still required');
 assert.equal(r.travelReview(a,null,routes,tools).status,'Area identity unresolved');
 assert.equal(r.travelReview(a,b,routes,tools).status,'Source chain — field access not evaluated');
 assert.equal(r.travelReview(a,b,routes,tools,[]).status,'No chain with confirmed field access / reviewed transitions');
 assert.equal(r.travelReview(a,b,routes,tools,['Surf']).status,'Source chain with listed field access — verify story gates');
});

test('historical rematch logging cannot replace a newer timer without explicit correction',()=>{
 const at=start+7*H,old={...log(trainer),[trainer.id]:{last:at,override:at+24*H,note:'keep'}},earlier=at-H,now=at+1;
 assert.equal(r.recordWin(trainer,old,at,now),old);
 assert.throws(()=>r.recordWin(trainer,old,earlier,now),/newer victory/);
 assert.throws(()=>r.recordWin(trainer,old,earlier,now,{confirmCorrection:true,expectedLast:earlier}),/newer victory/);
 assert.throws(()=>r.recordWin(trainer,old,earlier,now,{expectedLast:at}),/newer victory/);
 const fixed=r.recordWin(trainer,old,earlier,now,{confirmCorrection:true,expectedLast:at});
 assert.equal(fixed[trainer.id].last,earlier);
 assert.equal(fixed[trainer.id].override,0);
 assert.equal(fixed[trainer.id].note,'keep');
 assert.equal(fixed[others[0]],old[others[0]]);
 assert.equal(old[trainer.id].last,at);
 assert.equal(old[trainer.id].override,at+24*H);
});

test('league reference opponents never enter ordinary six-hour trainer cooldowns or other-win gates',()=>{const ids=['npc:kanto:indigo-plateau:elite-four-lorelei','npc:johto:indigo-plateau:champion-lance','npc:hoenn:ever-grande-city:elite-four-drake','npc:sinnoh:pokemon-league:champion-cynthia','npc:unova:pokemon-league:champion-alder'];for(const id of ids){assert.equal(r.kind(id),null);assert.throws(()=>r.registration({region:'Hoenn',name:'League'},{id,name:'League opponent',rematchListed:true},[]));}assert.equal(r.kind('npc:unova:undella-town:cynthia'),'trainer');const list=[trainer,...ids.map(id=>({id,region:'Hoenn'}))];assert.deepEqual(r.eligibleOpponentIds(list,{}),[trainer.id]);const records={[trainer.id]:{last:start},...Object.fromEntries(ids.map(id=>[id,{last:start+H}]))};assert.equal(r.evaluate(trainer,records,list.map(x=>x.id),{},start+6*H).gate,5);});

test('fixed-time readiness shares one win history without changing eligibility boundaries',()=>{
 const now=start+18*H,clock={Unova:true};
 const records=Object.assign(Object.create({'npc:inherited':{last:start+H}}),log(gym),{
  [trainer.id]:{last:start,override:now+1},'npc:tie':{last:start},'npc:at-now':{last:now},
  'npc:future':{last:now+1},'gym:Unova:0':{last:start+H},'npc:bad-date':{last:'unknown'}
 });
 const eligible=[...ids,...Object.keys(records),'npc:inherited',others[0]];
 let scans=0;
 const counted={*[Symbol.iterator](){scans++;yield* eligible}};
 const lookup=r.createReadinessReader(records,counted,clock,now);
 const activities=[gym,trainer,...eligible.filter(id=>r.kind(id)).map(id=>({id,region:'Kanto'}))];
 for(const activity of activities)assert.deepEqual(lookup(activity),r.evaluate(activity,records,eligible,clock,now));
 assert.equal(scans,1);
 assert.equal(lookup(trainer).next,now+1);
 assert.equal(lookup({id:'npc:at-now',region:'Kanto'}).gate,5);
 const after={...records,'npc:future':{last:now}};
 assert.deepEqual(r.createReadinessReader(after,eligible,clock,now)(gym),r.evaluate(gym,after,eligible,clock,now));
});
