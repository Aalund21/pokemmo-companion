const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),A=require('../v5-route-tools.js');
const rows=JSON.parse(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
const get=id=>require('../routes/'+id+'.json');
const areas=['kanto-route-13','kanto-route-19','kanto-silph-co','kanto-rocket-game-corner','hoenn-abandoned-ship','unova-twist-mountain','kanto-canyon-entrance','johto-route-27','johto-route-41'];
test('all nine source reviewed route records match the rebuilt shared data',()=>{A.validate(rows);for(const id of areas){const r=get(id);a.deepEqual(rows.find(x=>x.id===r.id),r)}});
test('generic Rocket identities use exact floor, reward and ordered levels; indistinguishable rows remain unknown',()=>{
 const silph=get('kanto-silph-co').trainers,rocket=get('kanto-rocket-game-corner').trainers;
 const matching=(ts,floor,reward,levels)=>ts.filter(t=>t.name.startsWith('Team Rocket Grunt')&&t.floor===floor&&t.listedReward===reward&&JSON.stringify(t.team.map(p=>p.level))===JSON.stringify(levels));
 const unique=matching(silph,'2F',800,[25,25,25,25,25]);a.equal(unique.length,1);a.deepEqual(unique[0].team.map(p=>p.species),['Zubat','Zubat','Zubat','Golbat','Raticate']);a.equal(unique[0].sourceTrainerName,'Team Rocket Grunt');a.match(unique[0].source,/oldid=61332$/);
 for(const [ts,floor,reward,lv] of [[silph,'5F',1056,[33]],[silph,'7F',928,[29,29]],[silph,'9F',896,[28,28,28]],[rocket,'B1F',672,[21,21]],[rocket,'B4F',736,[23,23,23]]]){
  const ambiguous=matching(ts,floor,reward,lv);a.equal(ambiguous.length,2);a.ok(ambiguous.every(t=>t.team.every(p=>p.species===null)));
 }
 const gr=matching(rocket,'B2F',544,[17,17,17,17,17]);a.equal(gr.length,1);a.deepEqual(gr[0].team.map(p=>p.species),['Grimer','Zubat','Zubat','Koffing','Raticate']);
});
test('source-unknown rematch eligibility and conditional seasonal availability stay unchanged',()=>{
 const johto=get('johto-route-27').trainers;const megan=johto.find(t=>t.name==='Ace Trainer Megan');a.match(megan.note,/no generic timer assumed/);a.ok(megan.rematchListed!==true);a.equal(megan.sourceTableRematchListed,undefined);a.deepEqual(megan.team.map(p=>p.species),['Meganium','Leafeon','Chikorita','Bayleef']);a.deepEqual(megan.sourcePriorLevels,[40,36,40,37]);const manford=johto.find(t=>t.name==='Black Belt Manford');a.ok(manford.rematchStages.some(s=>s.stage==='After Johto Elite Four'));
 const twist=get('unova-twist-mountain').trainers;for(const name of ['Hiker Neil','Black Belt Teppei','Worker Rich','Ace Trainer Jordan']){const card=twist.find(t=>t.name===name);a.match(card.note,/verify seasonal availability/);a.match(card.source,/oldid=65901$/);a.match(card.teamStatus,/not independently verified/);}
});
test('Abandoned Ship review keeps distinct rooms and rematch stages',()=>{
 const t=get('hoenn-abandoned-ship').trainers.find(t=>t.name==='Beauty Thalia');a.equal(t.floor,'1F West');a.deepEqual(t.team.map(p=>p.species),['Horsea','Wailmer']);a.deepEqual(t.rematchStages.map(s=>s.stage),['Rematch','Eight badges','Postgame']);a.deepEqual(t.rematchStages[2].team.map(p=>p.species),['Marshtomp','Kingdra','Milotic','Luvdisc','Wailord']);
});
