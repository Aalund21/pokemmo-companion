#!/usr/bin/env node
'use strict';
// Manual release QA only: node patches/qa/unova-finale-order.cjs /path/to/candidate/v5-preview/v5-regional-finale.js
// First observed on f227e23bde61da7fc6452f4e001d869d8342fe4e. Tracking: #5.
// The two ordering permutations are verifier compatibility tests, not claims about gameplay.
const path=require('node:path');
if(process.argv.length!==3) throw Error('Pass the path to the candidate regional finale module');
const results=((F)=>{
  const run={id:'synthetic-unova',startedAt:1};
  const region='Unova', castle='unova:n-s-castle', trainer=id=>({id:JSON.parse(id)[2]});
  const routes=[{id:F.leagueAreas.Unova,region},{id:castle,region,trainers:F.castleObjectives.slice(1).map(trainer)}];
  const league={definition:()=>({status:'reviewed-roster'}),completed:()=>({endedAt:10})};
  const cases=[
    ['capture, N, then Ghetsis',[20,30,40],true],
    ['N then capture, then Ghetsis (no assertion about retry mechanics)',[30,20,40],true],
    ['Ghetsis before N',[20,40,30],false],
    ['Ghetsis before capture',[40,20,30],false],
    ['Ghetsis before both',[50,40,30],false],
    ['Ghetsis before League completion',[20,30,9],false],
  ];
  return cases.map(([label,times,expected])=>{
    const events=F.castleObjectives.map((objective,i)=>({runId:run.id,areaId:castle,objective,kind:i===0?'story-action':'trainer-victory',at:times[i]}));
    const actual=F.status(events,[],run,routes,region,league,100).ready;
    return {label,expected,actual};
  });
})(require(path.resolve(process.argv[2])));
for(const row of results) console.log(`${row.expected===row.actual?'PASS':'FAIL'}: ${row.label} · expected ready=${row.expected}, got ${row.actual}`);
process.exitCode=results.some(row=>row.expected!==row.actual)?1:0;
