const test=require('node:test'),assert=require('node:assert/strict'),C=require('../v5-community.js');
const now=Date.UTC(2026,11,2,20),start=now-3600000,end=now+3600000;
const event=(kind,extra={})=>C.event({id:'event',version:1,kind,division:'solo',period:'week',start,end,...extra});
const entry=(e,id,extra={})=>C.registration(e,{entryId:id,alias:id,members:[id],consent:true,...extra},[],start);
const cand=(e,a,id,extra={})=>C.candidate(e,a,{id,member:a.members[0],evidenceKey:id,confirmed:true,achievedAt:now,...extra},[],now);
test('UTC windows have exclusive end, stable Monday start and calendar month rollover',()=>{
 assert.deepEqual(C.windowFor('week',now),{start:Date.UTC(2026,10,30),end:Date.UTC(2026,11,7)});
 assert.deepEqual(C.windowFor('month',now),{start:Date.UTC(2026,11,1),end:Date.UTC(2027,0,1)});
 assert.deepEqual(C.windowFor('all',now),{start:1,end:null});
 const e=event('shiny'),a=entry(e,'a');
 assert.throws(()=>cand(e,a,'x',{count:1,achievedAt:end}));
 assert.throws(()=>C.registration(e,{entryId:'b',alias:'B',members:['b'],consent:true},[],end));
});
test('only reviewed eligible distinct species enter reproducible target draw',()=>{
 const p=[{speciesId:16,eligible:true,confirmed:true,source:'Reviewed'},{speciesId:19,eligible:true,confirmed:true,source:'Reviewed'},{speciesId:25,eligible:true,confirmed:false,source:'Unreviewed'}];
 const q=C.drawTarget(p,42);assert.deepEqual(q.pool,[16,19]);assert.deepEqual(C.drawTarget([...p].reverse(),42),q);assert.throws(()=>C.drawTarget([p[2]],42));
});
test('exact roster divisions, separate consent, duplicate evidence and pending-only candidates',()=>{
 const e=event('profit'),a=entry(e,'a');
 assert.throws(()=>cand(e,a,'x',{amount:500}));
 const q=cand(e,a,'x',{amount:500,scoreConsent:true});assert.equal(q.state,'pending');
 assert.throws(()=>C.candidate(e,a,{id:'y',member:'a',evidenceKey:'x',confirmed:true,scoreConsent:true,amount:500,achievedAt:now},[q],now));
 assert.deepEqual(C.rankVerified(e,[{...a,status:'verified'}],[q],1),[]);
 const duo=event('shiny',{division:'duo'});
 assert.throws(()=>entry(duo,'a'));
 const d=entry(duo,'a',{members:['a','b']});assert.equal(d.members.length,2);
 assert.throws(()=>C.registration(duo,{entryId:'c',alias:'C',members:['b','c'],consent:true},[d],now));
});
test('perfect breeding score ranks first achievement ahead of later perfect and rejects invalid provenance input',()=>{
 const e=event('breeding',{speciesId:133}),a=entry(e,'a'),b=entry(e,'b'),c=entry(e,'c'),iv=[31,31,31,31,31,31];
 const f={speciesId:133,ivs:iv,fromScratch:true};
 const x=cand(e,a,'x',{...f,achievedAt:now-2}),y=cand(e,b,'y',{...f,achievedAt:now-1}),z=cand(e,c,'z',{...f,ivs:[31,31,31,31,31,30]});
 assert.equal(x.value,186);assert.throws(()=>cand(e,a,'bad',{...f,fromScratch:false}));assert.throws(()=>cand(e,a,'bad',{...f,ivs:[32,31,31,31,31,31]}));
 const ranking=C.rankVerified(e,[a,b,c].map(x=>({...x,status:'verified'})),[y,z,x].map(x=>({...x,state:'verified'})),1);
 assert.deepEqual(ranking.map(x=>[x.entryId,x.score]),[['a',186],['b',186],['c',185]]);
});
test('alpha discovery credits one unique spawn and verified evidence only',()=>{
 const e=event('alpha-discovery'),a=entry(e,'a'),b=entry(e,'b');
 const x=cand(e,a,'x',{count:1,spawnKey:'spawn',achievedAt:now-1}),y=cand(e,b,'y',{count:1,spawnKey:'spawn'});
 const q=C.rankVerified(e,[a,b].map(x=>({...x,status:'verified'})),[y,x].map(x=>({...x,state:'verified'})),1);
 assert.equal(q.length,1);assert.equal(q[0].entryId,'a');assert.throws(()=>cand(e,a,'z',{count:2,spawnKey:'other'}));
});
test('unknown evidence is pending; breach is permanent and same character cannot restart',()=>{
 const f={id:'attempt',character:'char',runId:'run',rulesKey:'strict',freshConfirmed:true,consent:true};
 const a=C.rankedStart(f,[],start);const b=C.rankedReview(a,{key:'review',result:'unknown',reason:'Missing evidence',confirmed:true},now);assert.equal(b.state,'pending');
 const c=C.checkRules(b,'flexible',now);assert.equal(c.state,'disqualified');
 assert.equal(C.checkRules(c,'strict',now).state,'disqualified');
 assert.equal(C.rankedReview(c,{key:'later',result:'compliant',reason:'Other action compliant',confirmed:true},now).state,'disqualified');
 assert.throws(()=>C.rankedStart({...f,id:'new-attempt'},[c],now));
 assert.equal(C.rankedStart({...f,id:'new-attempt',character:'new-char'},[c],now).state,'pending');
});
test('report drafts reject duplicates, control characters and local spam without automatic publication',()=>{
 const f={id:'r',target:'johto:route-30',category:'map',description:'Wrong entrance',confirmed:true};
 const a=C.reportCandidate(f,[],now);assert.equal(a.state,'local-draft');
 assert.throws(()=>C.reportCandidate({...f,id:'r2',description:' wrong   entrance '},[a],now));
 assert.throws(()=>C.reportCandidate({...f,id:'r2',description:'bad\ntext'},[],now));
 let history=[a];for(let i=1;i<5;i++)history.push(C.reportCandidate({...f,id:'r'+i,description:'Specific issue '+i},history,now));
 assert.throws(()=>C.reportCandidate({...f,id:'six',description:'Sixth issue'},history,now));
});

test('monthly gym competitions and permanent records deduplicate verified actions across seasons',()=>{
 assert.equal(C.catalog.rematches.period,'week');assert.deepEqual(C.periodsFor('rematches'),['week','month','all']);assert.deepEqual(C.periodsFor('shiny'),['week','month','all']);
 const a={account:'a',kind:'rematches',actionKey:'gym1',at:now,value:1,state:'verified'},old={...a,actionKey:'old',at:Date.UTC(2026,10,5)},pending={...a,actionKey:'pending',state:'pending'},other={...a,account:'b',actionKey:'other'};
 const rows=[a,{...a,eventId:'season2'},old,pending,other,{...a,kind:'dex',actionKey:'dex1',speciesId:16},{...a,kind:'dex',actionKey:'dex2',speciesId:16},{...a,kind:'profit',actionKey:'p1',value:-500},{...a,kind:'profit',actionKey:'p2',value:1000}];
 const q=C.careerTotals(rows,'a',{now});assert.equal(q.totals.rematches.value,2);assert.equal(q.totals.dex.value,1);assert.equal(q.totals.profit.value,500);
 assert.equal(C.careerTotals(rows,'a',{period:'month',now}).totals.rematches.value,1);
 assert.equal(C.careerTotals([...rows,{...a,value:2}],'a',{now}).totals.rematches.value,1);
});
test('showcase is private, capped, and preview omits personal identifiers and optional fields',()=>{
 const names=Array.from({length:649},(_,i)=>'Species '+(i+1)),f={id:'p1',speciesId:133,variant:'shiny',origin:'bred',alpha:'no',nature:'Jolly',ivs:[31,31,31,31,31,31],caption:'Favorite',confirmed:true,object_id:'private'};
 const card=C.showcaseCard(f,names,now);assert.equal(card.visibility,'private');assert.equal(card.object_id,undefined);
 const cards=C.saveShowcase([],card),q=C.showcasePreview(cards,['p1'])[0];assert.equal(q.ivs,null);assert.equal(q.origin,null);assert.equal(q.caption,'');assert.equal(q.id,undefined);
 assert.deepEqual(C.showcasePreview(cards,['p1'],{showIVs:true})[0].ivs,f.ivs);
 assert.throws(()=>C.showcasePreview(cards,['p1','p1']));assert.throws(()=>C.showcaseCard({...f,ivs:[31]},names,now));
});
test('local monthly and career gym totals count saved victories once and ignore trainer or future records',()=>{
 const gym='gym:Kanto:0',kind=id=>id.startsWith('gym:')?'gym':'trainer',old=Date.UTC(2026,10,5);
 const history=[{endedAt:now,battles:[{kind:'gym',opponent:gym,at:now-1},{kind:'gym',opponent:gym,at:old},{kind:'trainer',opponent:'npc:1',at:now}]}];
 const events=[{kind:'victory',source:'reviewed-local-log',targetId:gym,at:now-1},{kind:'victory',source:'reviewed-local-log',targetId:gym,at:now+1}];
 assert.deepEqual(C.localGymTotals(history,events,kind,now),{week:1,month:1,all:2,earliest:old});
});

test('all competition types have weekly and monthly windows except longer collection, with career boards retained',()=>{
 for(const k of Object.keys(C.catalog)){assert.equal(C.periodsFor(k).includes('month'),true);assert.equal(C.periodsFor(k).includes('week'),k!=='dex')}
 assert.deepEqual(C.periodsFor('dex'),['month','season','all']);
 assert.throws(()=>event('dex'));
 const e=event('dex',{period:'month'}),a=entry(e,'existing-character');
 const x=cand(e,a,'new-catch',{speciesId:16,count:1,ot:true,origin:'catch'});
 assert.equal(x.speciesId,16);assert.throws(()=>cand(e,a,'purchased',{speciesId:16,count:1,ot:true,origin:'trade'}));
 const y=cand(e,a,'repeat',{speciesId:16,count:1,ot:true,origin:'catch'}),z=cand(e,a,'different',{speciesId:19,count:1,ot:true,origin:'catch'});
 const q=C.rankVerified(e,[{...a,status:'verified'}],[x,y,z].map(x=>({...x,state:'verified'})),1);
 assert.equal(q[0].score,2);
});
test('timed OT collection reuses main-character history, excludes old captures and deduplicates repeats',()=>{
 const names=Array.from({length:649},(_,i)=>'Species '+(i+1)),f={id:'first',speciesId:16,caughtAt:now-10,source:'reviewed-ot-summary',ot:true,confirmed:true};
 const a=C.dexCatch(f,names,now),b=C.dexCatch({...f,id:'old',caughtAt:Date.UTC(2026,10,3)},names,now),c=C.dexCatch({...f,id:'repeat',caughtAt:now-5},names,now);
 const logs=[{kind:'catch',targetId:'16',at:now-10,source:'reviewed-local-log',key:JSON.stringify(['catch','16',now-10])},{kind:'catch',targetId:'19',at:now,source:'reviewed-local-log',key:JSON.stringify(['catch','19',now])}];
 const p=[{kind:'evolution',species:20,at:now,ot:true,source:'reviewed personal observation'},{kind:'catch',species:25,at:now,ot:false,source:'reviewed personal observation'}];
 const h=C.localDexHistory([a,b,c],p,logs,[],names,now);
 assert.equal(h.length,4);const q=C.dexWindow(h,{now});assert.equal(q.count,2);assert.equal(q.rows[0].caughtAt,now-10);
 assert.equal(C.dexWindow(h,{now,startAt:now-6}).count,2);
 assert.equal(C.dexWindow(h,{now,eligibleIds:[19]}).count,1);
 assert.equal(C.dexWindow(h,{now:Date.UTC(2027,0,1)}).count,0);
 assert.equal(C.dexWindow(h,{period:'all',now:Date.UTC(2027,0,1)}).count,2);
 assert.throws(()=>C.dexCatch({...f,ot:false},names,now));assert.throws(()=>C.dexCatch({...f,caughtAt:now+1},names,now));
});
test('showcase detail view preserves selected stats, moves and ribbons without exposing hidden fields',()=>{
 const names=Array.from({length:649},(_,i)=>'Species '+(i+1)),f={id:'p1',speciesId:133,variant:'shiny',origin:'bred',alpha:'no',nature:'Jolly',confirmed:true,details:{level:100,ability:'Run Away',moves:['Tackle'],ribbons:['Champion Ribbon'],stats:[200,150,150,150,150,150],evs:[252,252,6,0,0,0],owner:'private'}};
 const x=C.showcaseCard(f,names,now);assert.equal(x.details.owner,undefined);
 assert.equal(C.showcasePreview([x],['p1'])[0].details,null);
 const y=C.showcasePreview([x],['p1'],{showDetails:true})[0];assert.deepEqual(y.details.ribbons,['Champion Ribbon']);assert.equal(y.details.level,100);assert.equal(y.ivs,null);
 assert.throws(()=>C.showcaseCard({...f,details:{evs:[252,252,252,0,0,0]}},names,now));
});

test('weekly target rotation admits week 13, never repeats on same reset and pauses without an eligible immediate target',()=>{
 const week=604800000,reset=Date.UTC(2026,11,7),base={speciesId:133,confirmed:true,eligible:true,source:'Reviewed synthetic opportunity',availableFrom:reset-week*20,availableUntil:reset+week*2,unconditional:true,directCatch:true,breedable:true,genders:['male','female'],natures:['Timid','Jolly']},opts={seed:42,start:reset,end:reset+week};
 const history=[{kind:'hunt',start:reset-11*week,speciesId:133}];
 assert.equal(C.rotationTarget([base],history,opts).state,'paused');
 const allowed=C.rotationTarget([base],[{...history[0],start:reset-12*week}],opts);
 assert.equal(allowed.speciesId,133);assert.equal(base.genders.includes(allowed.gender),true);assert.equal(base.natures.includes(allowed.nature),true);
 assert.equal(C.rotationTarget([base],[{...history[0],start:reset}],opts).state,'locked');
 for(const change of [{availableFrom:reset+1},{availableUntil:reset+week-1},{unconditional:false},{confirmed:false},{genders:['male','genderless']}]){
 assert.equal(C.rotationTarget([{...base,...change}],[],opts).state,'paused');
 }
 const genderless=C.rotationTarget([{...base,genders:['genderless']}],[],opts);assert.equal(genderless.gender,null);
 assert.equal(C.rotationTarget([{...base,breedable:false}],[],{...opts,kind:'breeding'}).state,'paused');
 assert.deepEqual(C.eligibleDexPool([base,{...base,speciesId:16,availableFrom:reset+1,unconditional:false},{...base,speciesId:19,availableFrom:reset+week},{...base,speciesId:20,directCatch:false}],reset,reset+week),[16,133]);
});
test('target nature and gender requirements and fixed attainable dex pool are enforced',()=>{
 const e=event('target',{speciesId:133,nature:'Timid',gender:'female'}),a=entry(e,'a');
 assert.throws(()=>cand(e,a,'wrong',{speciesId:133,nature:'Timid',gender:'male'}));
 assert.throws(()=>cand(e,a,'wrong2',{speciesId:133,nature:'Jolly',gender:'female'}));
 assert.equal(cand(e,a,'good',{speciesId:133,nature:'Timid',gender:'female'}).value,1);
 const d=event('dex',{period:'month',eligibleIds:[16]}),b=entry(d,'a');
 assert.throws(()=>cand(d,b,'out',{speciesId:19,count:1,ot:true,origin:'catch'}));
 assert.equal(cand(d,b,'in',{speciesId:16,count:1,ot:true,origin:'catch'}).value,1);
 assert.equal(C.periodsFor('target').includes('all'),true);assert.equal(C.periodsFor('breeding').includes('all'),true);
});
test('story calendar rotates one featured challenge, keeps speedrun permanent and records elapsed completion for all scopes',()=>{
 const m=C.storySchedule(now),next=C.storySchedule(m.end);
 assert.equal(m.permanent,'speedrun');assert.equal(next.active,m.next);assert.notEqual(m.active,next.active);
 const f={id:'attempt',character:'char',runId:'run',rulesKey:'strict',scope:'Kanto',startedAt:start-1000,freshConfirmed:true,consent:true};
 const a=C.rankedStart(f,[],start);
 assert.equal(C.rankedTiming(a,now).elapsedMs,now-start+1000);
 const fin={finishedAt:now-1,confirmed:true,allRequirementsMet:true,rulesKey:'strict',evidence:'Synthetic reviewed finish'};
 assert.throws(()=>C.rankedFinish(a,{...fin,allRequirementsMet:false},now));
 assert.throws(()=>C.rankedFinish(a,{...fin,finishedAt:now+1},now));
 const b=C.rankedFinish(a,fin,now);assert.equal(b.elapsedMs,now-1-(start-1000));assert.equal(C.rankedTiming(b,now+10000).elapsedMs,b.elapsedMs);assert.equal(b.state,'pending');
 assert.throws(()=>C.rankedFinish(b,fin,now));assert.equal(C.checkRules(b,'practice',now),b);
 const e=event('playthrough',{rulesKey:'strict',scope:'Kanto',start:start-2000}),en=entry(e,'a');
 const row=C.storyTimeCandidate(e,en,b,{id:'finish',member:'a',evidenceKey:'finish',confirmed:true},[],now);
 assert.equal(row.value,b.elapsedMs);assert.equal(row.state,'pending');
 assert.throws(()=>C.storyTimeCandidate({...e,scope:'Johto'},en,b,{confirmed:true},[],now));
});
test('Master Ball applause is unique, reversible, cannot self-vote or react to private cards',()=>{
 const f={viewer:'viewer',owner:'owner',card:'card',visible:true,authenticated:true};
 assert.throws(()=>C.toggleReaction([],{...f,viewer:'owner'},now));assert.throws(()=>C.toggleReaction([],{...f,visible:false},now));
 const a=C.toggleReaction([],f,now);assert.equal(C.reactionCount(a,'owner','card'),1);
 assert.throws(()=>C.toggleReaction(a,f,now));
 const b=C.toggleReaction(a,f,now+1000);assert.equal(C.reactionCount(b,'owner','card'),0);
 assert.equal(C.reactionCount(C.toggleReaction(b,f,now+2000),'owner','card'),1);
});

test('ladder selection keeps valid UTC periods and exact roster sizes without treating them as entries',()=>{
 const L=require('../v5-community.js');
 const now=Date.UTC(2026,11,9);
 const initial=L.ladderSelection(undefined,now);
 assert.equal(initial.kind,'playthrough');
 assert.deepEqual(L.ladderSelection(null,now),initial);
 assert.equal(initial.period,'all');
 assert.deepEqual(initial.sizes,[1]);
 const party=L.ladderSelection({kind:'dex',period:'week',size:'4'},now);
 assert.equal(party.period,'month');
 assert.equal(party.size,4);
 assert.deepEqual(party.window,{start:Date.UTC(2026,11,1),end:Date.UTC(2027,0,1)});
 assert.equal(L.ladderSelection({kind:'playthrough',size:4},now).size,1);
 assert.equal(L.ladderSelection({kind:'rematches',period:'week',size:6},now).size,1);
 assert.equal(L.ladderSelection({kind:'__proto__'},now).kind,'playthrough');
 assert.equal(Object.hasOwn(party,'rank'),false);
});

test('private hunt journal progress counts dated entries, not public scores or eggs as wild encounters',()=>{
 const J=require('../v5-hunt-journal.js'),now=Date.UTC(2026,11,9,12),start=Date.UTC(2026,11,7),fields={species:'Pikachu',area:'Synthetic',method:'horde5'};
 let j=J.start(J.initial(),fields,start-10000);
 j=J.log(j,{quantity:2,outcome:'caught'},start-1);
 j=J.log(j,{quantity:3,outcome:'caught'},start);
 j=J.log(j,{quantity:1,outcome:'fled'},start+1);
 j=J.log(j,{quantity:2,outcome:'fainted'},start+2);
 j=J.finish(j,'archived',start+3);
 j=J.start(j,{...fields,method:'egg'},start+4);
 j=J.log(j,{quantity:4,outcome:'hatched'},start+5);
 j=J.finish(j,'completed',start+6);
 j=J.start(j,{...fields,method:'single'},start+7);
 j=J.log(j,{quantity:2,outcome:'none'},start+8);
 j=J.log(j,{quantity:1,outcome:'caught'},now+1);
 assert.deepEqual(C.localHuntTotals(j,{period:'week',now}),{caught:1,hatched:1,fled:1,fainted:1,encounters:32,battles:8,eggs:4});
 assert.equal(C.localHuntTotals(j,{period:'month',now}).caught,2);
 assert.equal(C.localHuntTotals(J.initial(),{period:'all',now}).encounters,0);
 assert.equal(Object.hasOwn(C.localHuntTotals(j,{period:'week',now}),'rank'),false);
 assert.throws(()=>C.localHuntTotals(null,{period:'week',now}));
});

test('private berry and Alpha action totals exclude estimates, non-catches, conflicting and out-of-period evidence',()=>{
 const now=Date.UTC(2026,11,9),start=Date.UTC(2026,11,7),farm={kind:'harvest',source:'reviewed personal action',at:start,quantity:125,batchId:'bed-1'};
 const rows=[farm,{...farm},{...farm,batchId:'bed-2',quantity:0},{...farm,batchId:'bed-3',quantity:20},{...farm,batchId:'bed-3',quantity:21},{...farm,batchId:'bed-4',at:start-1},{...farm,batchId:'bed-5',at:now+1},{...farm,batchId:'bed-6',kind:'loss'},{...farm,batchId:'bed-7',source:'estimate'}];
 assert.deepEqual(C.localActionTotals(rows,{kind:'farming',period:'week',now}),{total:125,actions:2,conflicts:1});
 const alpha={kind:'catch',source:'reviewed personal observation',at:start,species:25,ot:true,alpha:true,shiny:false};
 const captures=[alpha,{...alpha},{...alpha,species:26,at:start+1},{...alpha,species:26,at:start+1,ot:false},{...alpha,species:27,kind:'evolution'},{...alpha,species:28,kind:'seen'},{...alpha,species:29,ot:false},{...alpha,species:30,alpha:false},{...alpha,species:31,at:start-1},{...alpha,species:32,at:now+1},{...alpha,species:33,source:'imported flag'}];
 assert.deepEqual(C.localActionTotals(captures,{kind:'alpha-catch',period:'week',now}),{total:1,actions:1,conflicts:1});
 assert.equal(C.localActionTotals(captures,{kind:'alpha-catch',period:'month',now}).total,2);
 assert.throws(()=>C.localActionTotals(null,{kind:'farming',now}));
 assert.throws(()=>C.localActionTotals([],{kind:'alpha-best',now}));
});

test('private trading net excludes unrelated income, duplicate conflicts and out-of-period records',()=>{
 const now=Date.UTC(2026,11,9),start=Date.UTC(2026,11,7),r={id:'t1',cat:'Trading',at:start,amount:500};
 const rows=[r,{...r},{...r,id:'t2',amount:-200},{...r,id:'t3',cat:'Gym',amount:9000},{...r,id:'t4',amount:100},{...r,id:'t4',amount:200},{...r,id:'t5',at:start-1},{...r,id:'t6',at:now+1},{...r,id:'t7',amount:1.5},{...r,id:'t8',amount:-100},{...r,id:'t8',at:start-1,amount:-100}];
 assert.deepEqual(C.localTradingNet(rows,{period:'week',now}),{net:300,records:2,conflicts:3});
 assert.equal(C.localTradingNet(rows,{period:'month',now}).net,800);
 assert.deepEqual(C.localTradingNet([{...r,amount:-700}],{period:'all',now}),{net:-700,records:1,conflicts:0});
 assert.equal(Object.hasOwn(C.localTradingNet(rows,{period:'week',now}),'sales'),false);
 assert.throws(()=>C.localTradingNet(null,{now}));
});

test('imported GTL volumes reuse reviewed records, preserve unknown fees, and exclude conflicting identities',()=>{
 const E=require('../v5-evidence.js'),now=Date.UTC(2026,11,9),at=Date.UTC(2026,11,7),items=[{id:1,name:'Leppa Berry'}],make=(side,total,time=at,reference=null,fee=null)=>{
  const row=E.reviewTrade({side,label:'Leppa Berry',quantity:2,amount:total,basis:'total'},{confirmed:true,quantity:2,basis:'total',at:new Date(time).toISOString(),fee,reference},items,[],now);
  return E.appendTrade([],row).rows[0];
 };
 const buy=make('buy',1000),sell=make('sell',1800,at+1,null,100),old=make('sell',500,at-1),conflict=make('buy',200,at+2),ambiguous=make('sell',300,at+3),other=make('sell',300,at+3,'distinct-ref');
 const rows=[buy,{...buy},sell,old,conflict,{...conflict,fee:4},ambiguous,other,{...sell,key:'bad',total:999}, {...sell,key:'manual',source:'manual'}];
 const v=C.localImportedMarketVolume(rows,{period:'week',now});
 assert.deepEqual(v,{sales:1800,purchases:1000,saleCount:1,purchaseCount:1,knownFees:100,unknownFees:1,conflicts:4});
 assert.equal(C.localImportedMarketVolume(rows,{period:'month',now}).sales,2300);
 assert.equal(C.localImportedMarketVolume([make('sell',300,at,'a'),make('sell',300,at,'b')],{period:'week',now}).sales,600);
 assert.deepEqual(C.localImportedMarketVolume([],{period:'all',now}),{sales:0,purchases:0,saleCount:0,purchaseCount:0,knownFees:0,unknownFees:0,conflicts:0});
 assert.equal(Object.hasOwn(v,'profit'),false);
 assert.throws(()=>C.localImportedMarketVolume(null,{now}));
});
