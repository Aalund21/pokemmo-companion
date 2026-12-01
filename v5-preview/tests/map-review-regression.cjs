// Synthetic map review regression suite. No private maps or game artwork.
// Run from the repository root: node v5-preview/tests/map-review-regression.cjs
function run(A,T,R,S){
 const results=[],test=(name,fn)=>{try{fn();results.push({name,passed:true})}catch(e){results.push({name,passed:false,error:e.message})}},ok=(v,m='Assertion failed')=>{if(!v)throw Error(m)},eq=(a,b)=>ok(JSON.stringify(a)===JSON.stringify(b),JSON.stringify(a)+' != '+JSON.stringify(b)),reject=fn=>{let caught=false;try{fn()}catch{caught=true}ok(caught,'Expected rejection')};
 const route={id:'unova:relic-castle',region:'Unova',name:'Relic Castle',items:[],trainers:[],connections:[]};
 const g={...T.create(3,2),revision:'r1',cells:['unknown','unknown','walk','unknown','walk','unknown']};
 const map={id:'map',region:'Unova',title:'Relic Castle',floor:'B1F',width:144,height:96,tileGrid:g,markers:[]};
 const queue=A.recordedReviewQueue([route],[map],T,R,{}),task=queue.rows.find(x=>x.kind==='terrain-review');
 const input={id:task.id,signature:A.reviewTaskSignature(task,[map]),confirmed:true,state:'Evidence reviewed',note:'Fixture: terrain remains unknown'};
 const records=A.saveReviewDecision(queue,[map],[],input,100);
 const payload=d=>({format:'pokemmo-v5-profile',version:1,trainer:'Fixture',createdAt:'2026-12-01T00:00:00Z',profile:{checks:{},dex:{},custom:[],v4:{drafts:d}},official:{}});
 test('recorded basement chronology is not a passage graph',()=>{const x=A.recordingFloorReview(route.id);eq(x.coverage.filter(z=>z.observed).map(z=>z.zone),['B1F','B2F','B3F','B4F','B5F']);eq(x.windows.length,4);ok(x.windows.every(w=>!w.passageVerified&&!w.reverseVerified&&w.tile===null));eq(A.gameplaySections(route).edges,[])});
 test('exact region and floor only; invalid and partial grids remain unresolved',()=>{const wrong={...map,id:'wrong',region:'Hoenn'},alias={...map,id:'alias',floor:'Basement 2'},q=A.recordedZoneReadiness([route],[map,wrong,alias],T);eq(q.summary.withMaps,1);eq(q.summary.withClassifiedGrid,0);eq(q.rows.find(x=>x.zone==='B1F').status,'Terrain classification pending');ok(q.rows.every(x=>!x.routeVerified))});
 test('unknown terrain spans and four passage tasks',()=>{eq(task.spans,[{row:1,from:1,to:2},{row:2,from:1,to:1},{row:2,from:3,to:3}]);eq(queue.counts['passage-review'],4);eq(queue.counts['source-review'],5);eq(new Set(queue.rows.map(x=>x.id)).size,queue.rows.length)});
 test('saved evidence review does not remove task or modify grid',()=>{ok(A.reviewDecisionRows(queue,[map],records).rows.find(x=>x.id===task.id).current);eq(g.cells[0],'unknown');ok(queue.rows.includes(task))});
 test('same-revision terrain edit invalidates review',()=>{const m={...map,tileGrid:{...g,cells:['walk',...g.cells.slice(1)]}};eq(A.reviewDecisionRows(queue,[m],records).stale,1);reject(()=>A.saveReviewDecision(queue,[m],records,input,200))});
 test('archived records exported and only explicitly removed',()=>{eq(A.reviewDecisionExport({rows:[]},[map],records).archived.length,1);reject(()=>A.removeArchivedReview(queue,[map],records,task.id,true));reject(()=>A.removeArchivedReview({rows:[]},[map],records,task.id,false));eq(A.removeArchivedReview({rows:[]},[map],records,task.id,true),[])});
 test('backup JSON round trip retains review note and issues atlas advisory',()=>{const p=JSON.parse(JSON.stringify(payload({recordedMapReviewsV5:records}))),q=S.restorePreflight(p);eq(q.issues,[]);eq(q.counts.mapReviews,1);ok(q.advisories.some(x=>x.code.includes('private atlas imagery')));eq(p.profile.v4.drafts.recordedMapReviewsV5,records)});
 test('corrupt backup review records rejected; legacy backup compatible',()=>{for(const bad of [[...records,...records],[{...records[0],signature:'bad'}],[{...records[0],state:'Route verified'}]])ok(S.restorePreflight(payload({recordedMapReviewsV5:bad})).issues.some(x=>x.code.includes('map review')));eq(S.restorePreflight(payload({})).issues,[])});
 return results;
}
if(require.main===module){const results=run(require('../v5-atlas.js'),require('../v5-tile-path.js'),require('../v5-route-tools.js'),require('../v5-sync-review.js'));for(const r of results)console.log((r.passed?'PASS ':'FAIL ')+r.name+(r.error?' — '+r.error:''));if(results.some(r=>!r.passed))process.exitCode=1;}
module.exports=run;
