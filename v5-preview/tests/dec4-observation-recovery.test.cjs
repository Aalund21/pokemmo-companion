const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),A=require('../v5-route-tools.js');
const E=require('../v5-reviewed-route-evidence.js');
const rows=new Function(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+';return V5Routes;')();
test('Recovered December observations remain reference-only and canonical mirrors agree',()=>{
 const active=JSON.parse(JSON.stringify(rows));E.apply(active);
 for(const id of ["nuvema-town","route-1","accumula-town","route-6","route-8"]){const row=require('../routes/unova-'+id+'.json');a.deepEqual(rows.find(r=>r.id===row.id),row);const e=active.find(r=>r.id===row.id).gameplayEvidence;a.equal(row.gameplayEvidence,undefined);a.match(e.coordinateStatus,/no tile coordinates or routable collision inferred/);a.ok(e.observations.every(o=>o.start<=o.end&&o.clip.startsWith('Dec4-evidence-')));a.equal(row.map.coordinates,null);a.equal(A.summary([row],{}).trainersDone,0);}
 const b=require('../routes/unova-route-8.json').trainers.find(t=>t.id==='npc:unova:route-8:rival-bianca');a.match(b.note,/no victory/);a.match(b.note,/not independent proof/);a.equal(b.teamVariants.length,3);a.match(b.rewardStatus,/verify in game/);
});
