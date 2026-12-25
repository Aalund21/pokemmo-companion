const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),A=require('../v5-route-tools.js');
const rows=JSON.parse(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
const get=id=>require('../routes/'+id+'.json');
const areas=['johto-goldenrod-tunnel','johto-team-rocket-hq','kanto-route-15','hoenn-route-103','kanto-viridian-forest','hoenn-route-128','kanto-pattern-bush','hoenn-jagged-pass','kanto-route-14','kanto-mt-moon','kanto-pokemon-tower','sinnoh-route-223','johto-route-35','johto-route-32'];
test('fourteen revised source records remain identical to browser route data',()=>{A.validate(rows);for(const id of areas){const r=get(id);a.deepEqual(rows.find(x=>x.id===r.id),r)}});
test('Goldenrod Tunnel and Rocket HQ generic cards never use table order as identity',()=>{
 const tunnel=get('johto-goldenrod-tunnel').trainers,hq=get('johto-team-rocket-hq').trainers;
 const boss=tunnel.find(t=>t.name==='Burglar Orson');a.deepEqual(boss.team.map(p=>p.species),['Ponyta','Growlithe','Weezing']);a.equal(boss.floor,'B2F');
 const w=tunnel.find(t=>t.name==='Team Rocket Grunt'&&t.floor==='Warehouse'&&t.listedReward===960);a.deepEqual(w.team.map(p=>p.species),['Raticate','Golbat']);a.match(w.source,/oldid=54854$/);
 const indistinct=hq.filter(t=>t.name.startsWith('Team Rocket Grunt')&&t.floor==='B1F');a.ok(indistinct.length>3);a.ok(indistinct.every(t=>t.team.every(p=>!p.species)));
 const exact=hq.find(t=>t.name==='Team Rocket Grunt A'&&t.floor==='B2F');a.deepEqual(exact.team.map(p=>p.species),['Venonat','Venonat']);a.equal(exact.sourceTableSection,'Basement 2F');
});
test('unresolved Johto Route 32 stages stay separate from duplicate Canyon Entrance source',()=>{
 const johto=get('johto-route-32'),kanto=get('kanto-canyon-entrance');
 const albert=johto.trainers.find(t=>t.name==='Youngster Albert');a.deepEqual(albert.team.map(p=>p.species),['Zubat','Rattata']);a.equal(albert.stageUnresolved,true);a.equal(albert.rematchListed,null);a.match(albert.teamStatus,/battle stage unresolved/);
 const liz=johto.trainers.find(t=>t.name==='Picnicker Liz');a.equal(liz.team[0].species,'Nidoran♀');a.equal(liz.stageUnresolved,true);
 for(const name of ['Aroma Lady Miah','Juggler Mason','Pokémon Ranger Nicolas','Pokémon Ranger Madeline','Young Couple Eve & Jon']){
  const fake=johto.trainers.find(t=>t.name===name),actual=kanto.trainers.find(t=>t.name===name);a.ok(fake.stageUnresolved);a.match(fake.notes,/duplicates the Canyon Entrance row/);a.ok(fake.team.every(p=>p.species===null));a.ok(actual.team.every(p=>p.species));a.deepEqual(fake.team.map(p=>p.level),actual.team.map(p=>p.level));
 }
});
test('anomalous postgame payout remains unknown, prior stage identity retained',()=>{
 const t=get('hoenn-route-103').trainers.find(t=>t.name==='Pokéfan Miguel'),post=t.rematchStages.find(s=>s.stage==='Postgame');
 a.deepEqual(post.team.map(p=>p.species),['Blaziken','Swampert','Delcatty','Sceptile']);a.equal(post.listedReward,null);a.match(post.rewardStatus,/anomalous 25/);a.ok(post.sourceTableRewardUnresolved);
 a.equal(t.rematchStages[0].stage,'After Norman');a.match(t.rematchStages[0].source,/oldid=69697$/);
});
