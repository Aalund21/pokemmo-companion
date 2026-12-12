const test=require('node:test'),assert=require('node:assert/strict'),U=require('../v5-puzzle-walkthrough-ui.js'),P=require('../v5-puzzle-references.js');
test('Solaceon area reference displays six room-relative diagrams and optional resettable reading marks',()=>{
 const html=P.render('sinnoh:solaceon-ruins');
 assert.equal((html.match(/<svg /g)||[]).length,6);
 assert.equal((html.match(/type="checkbox"/g)||[]).length,7);
 assert.equal(html.includes('type="reset"'),true);assert.equal(html.includes('Not game progress'),true);
 assert.equal(html.includes('Schematic room: staircase in upper-right'),true);assert.equal(html.includes('↗'),false);
 assert.equal(U.roomDiagram({kind:'room-landmark',label:'upper-left',movement:['diagonal']}),'');
});
test('separate chamber objectives are not displayed as ordered steps; markup is escaped',()=>{
 const html=U.readingChecklist(P.reference('johto:ruins-of-alph').checkpoint,true);
 assert.equal(html.includes('<ul>'),true);assert.equal(html.includes('<ol>'),false);
 assert.equal(U.readingChecklist({steps:['<script>alert(1)</script>']}).includes('<script>'),false);
});
test('movement renderer separates cardinal tiles and forced landing, and highlights variable outcome checkpoints',()=>{
 const q={tracking:'manual-only',steps:[{instruction:'Walk',movementVerified:true,movement:[{direction:'up',count:2},{direction:'right',count:3}]},{instruction:'Cannon',manualAction:{manualOnly:true,trigger:'step-on',direction:'left',kind:'cannon',landmark:'Cannon A',forcedCrossing:true,outcomes:[{description:'Upper landing'}]},requiresObservationAfter:true}],alternatives:[],lockedSteps:[]};
 const html=U.renderWalkthrough(q);
 for(const phrase of ['↑ up 2 tiles','→ right 3 tiles','Step left onto the trigger','Game-controlled crossing','Upper landing','Stop and manually select'])assert.equal(html.includes(phrase),true);
 assert.equal(U.renderWalkthrough({...q,tracking:'live'}),'');
 assert.equal(U.renderWalkthrough({...q,steps:[{instruction:'Bad',movementVerified:true,movement:[{direction:'up-right',count:1}]}]}).includes('up-right'),false);
});
test('stale state, unknown configuration and manually reported goal are shown without automatic completion',()=>{
 const q={tracking:'manual-only',requiresObservation:true,staleObservation:true,steps:[],alternatives:[],lockedSteps:[]};
 const html=U.renderWalkthrough(q);assert.equal(html.includes('outdated'),true);assert.equal(html.includes('Select the actual current configuration'),true);
 assert.equal(U.renderWalkthrough({...q,observedCompletion:true}).includes('not independently verified'),true);
});
