const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-route-tools.js'),H=require('../v5-hm-reference.js'),fs=require('node:fs'),path=require('node:path');
const routes=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
const r=id=>routes.find(x=>x.id===id);
test('historical NPC recovery preserves stable current IDs and unique linked collectibles',()=>{
 const cases=[
 ['hoenn:fortree-city','interaction:hoenn:fortree-city:plusle-trader',[]],
 ['johto:ice-path','interaction:johto:ice-path:kimono-girl',[]],
 ['sinnoh:iron-island','interaction:sinnoh:iron-island:riley',['riley-riolu-egg']],
 ['unova:dreamyard','interaction:unova:dreamyard:early-monkey-giver',['early-monkey-gift']],
 ['kanto:saffron-city','interaction:kanto:saffron-city:dojo-reward',['dojo-hitmonlee','dojo-hitmonchan']],
 ['kanto:celadon-city','interaction-derived:kanto:celadon-city:tea-woman',['tea']],
 ['kanto:celadon-city','interaction-derived:kanto:celadon-city:restaurant-man',['coin-case']],
 ['kanto:saffron-city','interaction-derived:kanto:saffron-city:mr-psychic',['psychic']],
 ['johto:violet-city','interaction-derived:johto:violet-city:onix-trade',['trade-persim']],
 ['hoenn:weather-institute','interaction-derived:hoenn:weather-institute:scientist',['castform']],
 ['unova:route-18','interaction-derived:unova:route-18:ranger',['larvesta-egg']]
 ];
 for(const [area,id,items] of cases){const cards=R.npcInteractionCards(r(area)),hits=cards.filter(x=>x.id===id);a.equal(hits.length,1,id);a.deepEqual(hits[0].linked.map(x=>x.id),items,id);a.ok(hits[0].source);a.equal(hits[0].unresolved.length,0);for(const item of items)a.equal(cards.filter(c=>c.linked.some(x=>x.id===item)).length,1,item);}
 const role=r('unova:dreamyard').npcs.find(x=>x.id.endsWith(':early-monkey-giver')).role;
 for(const pair of ['Snivy → Panpour','Tepig → Pansage','Oshawott → Pansear'])a.ok(role.includes(pair));
 const onix=R.npcTradeReferences(routes,'johto:violet-city').filter(x=>x.output==='Onix');a.equal(onix.length,1);a.equal(onix[0].input,'Bellsprout');a.equal(onix[0].held,'Persim Berry');a.ok(r('johto:violet-city').navigationNotes.some(n=>n.includes('southwest of the Pokémon Center')&&n.includes('not a second trade')));
});
test('all eight historical gym shortcuts are source-linked and only for revisits',()=>{
 for(const [id,badge] of Object.entries({'kanto:celadon-city':'Rainbow','kanto:saffron-city':'Marsh','kanto:fuchsia-city':'Soul','hoenn:petalburg-city':'Balance','hoenn:lavaridge-town':'Heat','hoenn:mossdeep-city':'Mind','hoenn:sootopolis-city':'Rain','hoenn:fortree-city':'Feather'})){
 const area=r(id);a.equal(area.navigationNotes.filter(n=>n.startsWith('Gym revisit shortcut:')&&n.includes('after earning the '+badge+' Badge')&&n.includes('does not replace the first-visit approach')).length,1,id);a.ok(area.source.changes.includes('/199536-'),id);}
});
test('historical encounter and HM notes do not assert live availability or geometry',()=>{
 for(const [id,term] of [['hoenn:sky-pillar',/2F and 4F/],['sinnoh:great-marsh',/semi-random daily/],['sinnoh:trophy-garden',/semi-random daily/],['johto:safari-zone',/not guaranteed current/],['kanto:altering-cave',/temporarily removed/],['hoenn:altering-cave-hoenn',/temporarily removed/],['unova:twist-mountain',/cave-based Dusk Ball bonus/],['sinnoh:lake-verity',/low-water section/]]){a.ok(r(id).navigationNotes.some(n=>term.test(n)),id);a.equal(r(id).map.coordinates,null,id);}
 const flash=H.list('Johto').find(x=>x.ability==='Flash');a.match(flash.location,/Sprout Tower 3F/);a.equal(flash.badge,null);a.equal(H.draft('Johto','Flash').confirmed,false);
 const smash=r('sinnoh:oreburgh-gate').items.find(x=>x.id==='rock-smash');a.equal(smash.floor,'1F');a.equal(smash.requirementsUnknown,undefined);a.equal(R.requirementStatus(smash,[]).status,'Listed field access met');a.match(smash.note,/Earlier wiki table listed B1F/);a.match(smash.note,/current exact tile not independently verified/);a.ok(r('sinnoh:oreburgh-gate').navigationNotes.some(n=>n.includes('before the gym')));
});

test('historical Dojo roster, exclusive gift and hidden checkpoint stay distinct',()=>{
 const saffron=r('kanto:saffron-city'),gifts=saffron.items.filter(x=>x.choiceGroup==='saffron-dojo-gift');
 a.equal(gifts.length,2);a.equal(saffron.trainers.filter(x=>x.floor==='Fighting Dojo').length,5);
 a.ok(saffron.trainers.find(x=>x.name==='Black Belt Koichi').team.some(x=>x.species==='Hitmontop'));
 const checks=R.setCompletion(saffron,'items',gifts[0].id,{},true);a.ok(R.completion(saffron,'items',gifts[1],checks).excluded);
 a.equal(R.requirementStatus(r('unova:dreamyard').items.find(x=>x.id==='early-monkey-gift'),[]).status,'Listed field access met');
 a.equal(r('sinnoh:iron-island').items.find(x=>x.id==='hidden-iron-plate').kind,'hidden');
});

test('historical supplemental NPC references preserve existing derived IDs and do not certify access',()=>{
 const cases=[['kanto:celadon-city','tea-woman','76529'],['kanto:celadon-city','restaurant-man','119855'],['kanto:saffron-city','mr-psychic','7Q2IsEWH8zQ'],['hoenn:weather-institute','scientist','76529'],['unova:route-18','ranger','1631132']];
 for(const [area,suffix,source] of cases){const route=r(area),id='interaction-derived:'+area+':'+suffix,rows=R.npcInteractionCards(route).filter(x=>x.id===id);a.equal(rows.length,1);a.equal(rows[0].derived,true);a.ok(rows[0].source.includes(source));a.match(rows[0].verification,/no current gameplay/);a.equal(R.npcInteractionCards({...route,source:{...route.source,url:'https://example.invalid'}}).some(x=>x.id===id),false);}
});
