const test=require('node:test'),a=require('node:assert/strict'),seed=require('../reference/gym-rematch-roster-seed.json'),mirror=require('../v5-gym-roster-seed'),D=require('../v5-gym-roster-draft'),M=require('../v5-gym-roster-match');
test('browser seed matches source and recovered observations preserve exact matching',()=>{a.deepEqual(mirror,seed);for(const g of seed.gyms){const r=M.match(seed,g,D.recover([null,'???',g.variants[0].species[0]]).names);a.ok(r.candidateIds.includes(g.variants[0].id));a.equal(r.canAutoSelect,false)}const g=seed.gyms.find(g=>g.trainerId.includes('brycen'));a.deepEqual(M.match(seed,g,D.add(['Frost Rotom'],'rotom-frost').names).candidateIds,['brycen-1']);a.equal(M.match(seed,g,D.add(['Frost Rotom'],'Rotom').names).state,'no-known-match')});
test('generated gym roster mirror is deterministic, record-wise and exactly source-equivalent',()=>{
 const fs=require('node:fs'),{render}=require('../tools/sync-gym-roster-seed.cjs'),text=fs.readFileSync(require.resolve('../v5-gym-roster-seed.js'),'utf8');
 a.equal(render(seed),text);a.equal(JSON.stringify(mirror),JSON.stringify(seed));a.ok(Math.max(...text.split('\n').map(s=>s.length))<2000);
 const lines=text.split('\n');for(const g of seed.gyms)for(const v of g.variants)a.ok(lines.includes('    '+JSON.stringify(v))||lines.includes('    '+JSON.stringify(v)+','));
});
