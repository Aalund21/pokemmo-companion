const test=require('node:test'),assert=require('node:assert/strict'),P=require('../v5-puzzle-evidence.js'),icirrus=require('../routes/unova-icirrus-city.json');
test('actual existing Icirrus evidence projects three sections, four mechanism observations and five movement episodes',()=>{
 const q=P.guide(icirrus);
 assert.equal(q.status,'partial-evidence');assert.equal(q.sections.length,3);assert.equal(q.observationCount,9);
 assert.equal(q.sections.map(x=>x.section).join(','),'Ice section A,Ice section B,Ice section C');
 assert.equal(q.sections.reduce((n,x)=>n+x.rotationsObserved,0),3);
 assert.equal(q.solutionVerified,false);assert.equal(q.routable,false);assert.equal(q.privateOnly,true);
 const observations=q.sections.flatMap(s=>s.sequences.flat());
 const approach=observations.find(x=>x.id==='gym-b-switch');
 assert.equal(approach.rotationObserved,false);assert.equal(approach.instruction,null);
 assert.equal(observations.every(x=>x.instruction===null&&!Object.hasOwn(x,'clip')&&!Object.hasOwn(x,'start')),true);
});
test('first-visit evidence is not reused as a post-completion configuration',()=>{
 const q=P.guide(icirrus,'After gym completion');
 assert.equal(q.status,'no-reviewed-observations');assert.equal(q.observationCount,0);
 assert.equal(P.catalog([icirrus],'After gym completion').length,0);
 assert.throws(()=>P.guide(icirrus,'unknown'));
});
test('different recordings are kept separate and cross-type duplicate IDs cannot create an action',()=>{
 const p=icirrus.gameplayEvidence.puzzleObservations[0],m=icirrus.gameplayEvidence.movementEpisodes[0];
 const changed={...icirrus,gameplayEvidence:{...icirrus.gameplayEvidence,puzzleObservations:[p],movementEpisodes:[{...m,clip:'synthetic-separate-recording'}]}};
 assert.equal(P.guide(changed).sections[0].sequences.length,2);
 const dupe={...changed,gameplayEvidence:{...changed.gameplayEvidence,movementEpisodes:[{...m,id:p.id}]}};
 assert.equal(P.guide(dupe).observationCount,0);
 assert.equal(P.catalog([icirrus,icirrus]).length,0);
});
test('unvalidated observations cannot become solutions',()=>{
 const p=icirrus.gameplayEvidence.puzzleObservations[0];
 const changed={...icirrus,gameplayEvidence:{...icirrus.gameplayEvidence,puzzleObservations:[{...p,section:'unknown'}],movementEpisodes:[]}};
 assert.equal(P.guide(changed).observationCount,0);assert.equal(P.catalog([changed]).length,0);
});

test('private puzzle reference renders phase, section, unknown state and escaped evidence without source clip names',()=>{
 const html=P.renderGuide(icirrus);
 assert.equal(html.includes('Puzzle guide — reviewed observations'),true);
 assert.equal(html.includes('Ice section C'),true);
 assert.equal(html.includes('Approach observed; rotation not established'),true);
 assert.equal(html.includes('not a complete solution'),true);
 assert.equal(html.includes('After gym completion'),false);
 assert.equal(html.includes(icirrus.gameplayEvidence.puzzleObservations[0].clip),false);
 const p=icirrus.gameplayEvidence.puzzleObservations[0];
 const changed={...icirrus,gameplayEvidence:{...icirrus.gameplayEvidence,puzzleObservations:[{...p,position:'<img src=x onerror=alert(1)>'}],movementEpisodes:[]}};
 const escaped=P.renderGuide(changed);assert.equal(escaped.includes('<img src=x'),false);assert.equal(escaped.includes('&lt;img src=x'),true);
 assert.equal(P.renderGuide({...icirrus,gameplayEvidence:{...icirrus.gameplayEvidence,puzzleObservations:[],movementEpisodes:[]}}),'');
});
