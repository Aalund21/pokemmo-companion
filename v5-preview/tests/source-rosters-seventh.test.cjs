const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),A=require('../v5-route-tools.js');
const rows=JSON.parse(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
const get=id=>require('../routes/'+id+'.json');
const areas=['unova-dreamyard','unova-route-4','unova-route-3','unova-cold-storage','unova-castelia-city','unova-dragonspiral-tower','unova-undella-town','unova-victory-road','unova-route-10','unova-route-6','unova-route-8'];
test('all eleven revised Unova source records match the browser data bundle',()=>{A.validate(rows);for(const id of areas){const r=get(id);a.deepEqual(rows.find(x=>x.id===r.id),r)}});
test('ambiguous Plasma grunts remain unknown instead of being assigned source table order',()=>{
 const y=get('unova-dreamyard').trainers.filter(t=>t.name==='Team Plasma Grunt');a.equal(y.length,2);a.ok(y.every(t=>t.team.every(p=>!p.species)));
 const d=get('unova-cold-storage').trainers.filter(t=>t.name==='Team Plasma Grunt'&&t.floor==='Storage Container');a.ok(d.filter(t=>t.listedReward===960).every(t=>t.team.every(p=>!p.species)));
 const tower=get('unova-dragonspiral-tower').trainers;for(const floor of ['4F','6F']){const same=tower.filter(t=>t.name==='Team Plasma Grunt'&&t.floor===floor&&t.listedReward===1360);a.ok(same.length>1);a.ok(same.every(t=>t.team.every(p=>!p.species)))}
 const source= get('unova-castelia-city').trainers.find(t=>t.name==='Team Plasma Grunt'&&t.floor==='Gym Street');a.deepEqual(source.team.map(p=>p.species),['Sandile','Sandile']);a.match(source.location,/before challenging Burgh/);a.match(source.source,/oldid=67226$/);
});
test('historical unordered composition remains distinct from exact source order and stage',()=>{
 const r=get('unova-route-8').trainers.find(t=>t.name==='Pokémon Ranger Lewis');a.deepEqual(r.team.map(p=>p.species),['Cubchoo','Palpitoad','Maractus']);a.ok(r.note.includes('Cubchoo, Maractus, Palpitoad'));a.match(r.source,/oldid=60932$/);
 const w=get('unova-cold-storage').trainers.find(t=>t.name==='Worker Ryan');a.deepEqual(w.team.map(p=>p.species),['Vanillite','Timburr','Timburr']);a.deepEqual(w.team.map(p=>p.level),[24,23,23]);a.match(w.note,/not exact slot pairing or current roster/);
 const g=get('unova-dragonspiral-tower').trainers.find(t=>t.name==='Ace Trainer Jamie');const r8=g.rematchStages.find(s=>s.stage==='8 Badges');a.deepEqual(r8.team.map(p=>p.species),['Gigalith','Leavanny','Jellicent','Darmanitan','Beartic','Krookodile']);a.equal(g.floor,'Exterior');
});
test('Undella villa source teams do not imply generic rematch eligibility',()=>{
 const t=get('unova-undella-town').trainers.find(t=>t.name==='The Riches Draco');a.equal(t.floor,'Riches villa');a.deepEqual(t.team.map(p=>p.species),['Buizel']);a.equal(t.rematchListed,false);a.match(t.source,/oldid=69467$/);
 const c=get('unova-castelia-city').trainers.find(t=>t.name==='Janitor Geoff');a.deepEqual(c.team.map(p=>p.species),['Trubbish','Trubbish']);a.equal(c.floor,'55F');
});
