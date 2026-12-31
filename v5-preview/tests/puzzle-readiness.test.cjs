const test=require('node:test'),assert=require('node:assert/strict'),Q=require('../v5-puzzle-readiness.js'),icirrus=require('../routes/unova-icirrus-city.json');
const route=(id,name,region)=>({id,name,region});
test('Icirrus real puzzle evidence is reviewed first without an immediate new capture request',()=>{
 const q=Q.inspect(icirrus);assert.equal(q.observationCount,9);assert.equal(q.status,'puzzle-evidence-available');assert.equal(q.tasks[0].kind,'existing-evidence-review');assert.equal(q.tasks[0].newCapture,false);assert.equal(q.exactSolutionVerified,false);assert.equal(q.phases.length,1);assert.equal(q.tasks.filter(x=>x.newCapture).every(x=>x.conditional),true);
});
test('first-visit and badge bypass checks remain separate and conditional',()=>{
 const q=Q.inspect(route('kanto:saffron-city','Saffron City','Kanto'));assert.equal(q.bypassListed,true);assert.equal(q.tasks.filter(x=>x.newCapture).map(x=>x.phase).join(','),'first-visit,revisit');
 const d=Q.inspect(route('hoenn:abandoned-ship','Abandoned Ship','Hoenn'));assert.equal(d.sourceCheckpoints,true);assert.equal(d.tasks.some(x=>x.phase==='first-visit'),false);
});
test('queue prioritizes existing evidence and does not treat checkpoint guides as complete solutions',()=>{
 const ship=route('hoenn:abandoned-ship','Abandoned Ship','Hoenn'),gym=route('kanto:saffron-city','Saffron City','Kanto'),q=Q.queue([gym,ship,icirrus]);
 assert.equal(q.total,3);assert.equal(q.rows[0].id,icirrus.id);assert.equal(q.rows[1].id,ship.id);assert.equal(q.sourceCheckpoints,3);assert.equal(q.rows.find(x=>x.id===gym.id).sourceCheckpoints,true);assert.equal(q.rows.find(x=>x.id===gym.id).exactSolutionVerified,false);assert.equal(q.rows[0].sourceCheckpoints,true);assert.equal(q.rows[0].observationCount,9);assert.equal(q.existingEvidence,1);assert.equal(q.verifiedSolutions,0);assert.equal(Q.queue([ship,ship]).total,0);
});
test('only indexed areas show readiness and markup exposes actual area navigation',()=>{
 assert.equal(Q.areaPanel(route('unknown','Unknown','Kanto')),'');assert.equal(Q.areaPanel(icirrus).includes('new footage is conditional'),true);
 const html=Q.overview([icirrus]);assert.equal(html.includes('data-library-route="unova:icirrus-city"'),true);assert.equal(html.includes('0 verified exact solutions'),true);
});
