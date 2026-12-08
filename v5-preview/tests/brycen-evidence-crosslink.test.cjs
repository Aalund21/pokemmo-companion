const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const ui=fs.readFileSync(require.resolve('../v5-route-library-ui.js'),'utf8'),route=require('../routes/unova-icirrus-city.json');
const start=ui.indexOf('function brycenEvidencePair('),end=ui.indexOf('function trainerStoryLinks(',start);
const {pair,panel}=new Function('esc','L',ui.slice(start,end)+';return {pair:brycenEvidencePair,panel:brycenEvidencePanel};')(String,(url,label)=>label);
const [observed,reference]=route.trainers;
test('exact Brycen records agree in species and levels but differ in order',()=>{
 const q=pair(route,observed);a.equal(q.compositionMatches,true);a.equal(q.orderMatches,false);a.equal(q.otherId,reference.id);a.equal(q.rematchCount,5);a.equal(pair(route,reference).otherId,observed.id);
 a.match(panel(route,observed),/listed order differs/);a.match(panel(route,reference),/not gameplay-confirmed/);a.match(panel(route,observed),/5 listed rematches/);
});
test('comparison fails closed on source drift and duplicate identity; conflicts remain visible',()=>{
 a.equal(pair({...route,trainers:[observed,reference,reference]},observed),null);
 a.equal(pair({...route,trainers:[observed,{...reference,source:'changed'}]},observed),null);
 a.equal(pair({...route,id:'other'},observed),null);
 const changed={...route,trainers:[observed,{...reference,team:reference.team.map((p,i)=>i===0?{...p,level:99}:p)}]};a.equal(pair(changed,observed).compositionMatches,false);a.match(panel(changed,observed),/species or levels differ/);
});
test('both preparation branches and full roster link the separate evidence records',()=>{a.equal((ui.match(/\+brycenEvidencePanel\(r,t\)\+/g)||[]).length,3);});
