const rewardFixture=require('./helpers/route-reward-fixture.cjs');
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),A=require('../v5-route-tools.js');
const root=path.join(__dirname,'..'),rows=JSON.parse(fs.readFileSync(path.join(root,'v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
const gym=[["kanto:viridian-city","earthquake","Gym leader (identity unrecorded)"],["hoenn:petalburg-city","norman-facade","Leader Norman"],["kanto:pewter-city","brock-tomb","Leader Brock"],["sinnoh:oreburgh-city","roark-stealth","Leader Roark"],["johto:violet-city","falkner-roost","Leader Falkner"],["hoenn:rustboro-city","roxanne-tomb","Leader Roxanne"],["johto:azalea-town","uturn","Leader Bugsy"],["hoenn:mauville-city","shock-wave","Leader Wattson"],["kanto:cerulean-city","water-pulse","Leader Misty"],["sinnoh:eterna-city","grass-knot","Leader Gardenia"],["johto:goldenrod-city","attract","Leader Whitney"],["unova:nimbasa-city","volt","Leader Elesa"],["hoenn:fortree-city","aerial","Leader Winona"],["johto:ecruteak-city","shadow","Leader Morty"],["johto:olivine-city","iron","Leader Jasmine"],["sinnoh:hearthome-city","shadow","Leader Fantina"],["johto:mahogany-town","snow","Leader Pryce"],["hoenn:mossdeep-city","calm","Leaders Tate and Liza"]];
test('18 exact gym rewards retain one existing card and story-stage metadata per item',()=>{
 for(const [area,id] of gym){const r=rows.find(x=>x.id===area),item=r.items.find(x=>x.id===id),cards=A.npcInteractionCards(r).filter(n=>n.linked.some(i=>i.id===id));a.equal(cards.length,1,area+'/'+id);a.equal(A.sourceRewardCondition(r,id).stage,'gym-story');a.equal(A.completion(r,'items',item,{}).done,false);}
 const r=rows.find(x=>x.id==='hoenn:mauville-city');a.equal(A.sourceRewardCondition(r,'basement'),null);a.equal(A.sourceRewardCondition(r,'thunderbolt'),null);
});
test('group conditions and unresolved Devon Goods never turn checklist victories into collection',()=>{
 for(const [area,id,count,consecutive,links] of [['hoenn:slateport-city','full-heal',3,true,0],['kanto:route-24','nugget',5,false,5],['unova:castelia-city','amulet',3,false,3],['hoenn:route-111','macho-brace',4,true,4],['hoenn:rusturf-tunnel','goods',1,false,0]]){
  const r=rows.find(x=>x.id===area),i=r.items.find(x=>x.id===id),q=A.sourceRewardCondition(r,id),checks=Object.fromEntries(r.trainers.map(t=>[JSON.stringify([area,'trainers',t.id]),true]));a.equal(q.count,count);a.equal(q.consecutive,consecutive);a.equal(A.battleRewardPrerequisites(r,id,checks).flatMap(x=>x.trainers).length,links);a.equal(A.completion(r,'items',i,checks).done,false);a.equal(A.sourceRewardCondition({...r,items:r.items.map(x=>x.id===id?{...x,location:'changed'}:x)},id),null);
 }
});
test('source condition and existing battle links render together',()=>{
 const panel=rewardFixture({A:A,checks:()=>({}),esc:String,L:(u,t)=>t}).battleRewardPanel;
 const r=rows.find(x=>x.id==='kanto:route-24');a.match(panel(r,{id:'nugget'}),/5 listed battle wins/);a.match(panel(r,{id:'nugget'}),/Bug Catcher Cale/);a.match(panel(rows.find(x=>x.id==='hoenn:slateport-city'),{id:'full-heal'}),/3 consecutive listed battle wins/);a.match(panel(rows.find(x=>x.id==='hoenn:rusturf-tunnel'),{id:'goods'}),/stage is unresolved/);
});
