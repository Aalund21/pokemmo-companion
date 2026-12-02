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
