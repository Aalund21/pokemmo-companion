const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-route-tools.js'),fs=require('node:fs'),path=require('node:path');
const routes=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
const cases=[["Rival Cheren","unova:nuvema-town","npc:unova:nuvema-town:cheren-first",7],["N","unova:accumula-town","npc:unova:accumula-n",5],["Gary","kanto:pallet-town","npc:kanto:pallet-gary-first",8],["Rival Silver","johto:azalea-town","npc:johto:azalea-town:silver",4],["Rival Barry","sinnoh:route-201","npc:sinnoh:route-201:rival-barry",5],["Rival Brendan / May","hoenn:route-103","npc:hoenn:route-103:rival",4],["Wally","hoenn:mauville-city","npc:hoenn:mauville-city:wally-first",2],["Boss Giovanni","kanto:rocket-game-corner","npc:kanto:rocket-game-corner:boss-giovanni-14",2]];
test('all explicit story appearance groups resolve against bundled area and trainer identities',()=>{
 for(const [label,r,t,n] of cases){const rows=R.trainerStoryAppearances(routes,r,t);a.equal(rows.length,n);a.equal(rows.filter(x=>x.current).length,1);a.ok(rows.every(x=>x.character===label&&x.source.startsWith('https://')));for(const x of rows)a.equal(R.trainerStoryAppearances(routes,x.routeId,x.trainerId).length,n);}
});
test('same area optional and required Gary battles remain independently selectable',()=>{
 const rows=R.trainerStoryAppearances(routes,'kanto:route-22','npc:kanto:route-22:gary-early'),pair=rows.filter(x=>x.routeId==='kanto:route-22');a.equal(pair.length,2);a.equal(pair[0].current,true);a.equal(pair[1].current,false);a.ok(pair[0].checkpoint.includes('Optional'));a.ok(pair[1].checkpoint.includes('Required'));
});
test('unknown stage, same-name generic trainers, malformed or duplicate identities cannot create links',()=>{
 a.deepEqual(R.trainerStoryAppearances(routes,'sinnoh:survival-area','npc:sinnoh:survival-area:rival-barry'),[]);
 a.deepEqual(R.trainerStoryAppearances(routes,'hoenn:route-126','npc:hoenn:route-126:swimmer-barry'),[]);
 const r=routes.find(x=>x.id==='unova:nacrene-city'),t=r.trainers.find(x=>x.name==='N');
 for(const trainer of [{...t,stageUnresolved:true},{...t,identityUnknown:true},{...t,name:'Other'}]){
 const next=routes.map(x=>x===r?{...r,trainers:r.trainers.map(x=>x===t?trainer:x)}:x);a.deepEqual(R.trainerStoryAppearances(next,r.id,t.id),[]);}
 a.deepEqual(R.trainerStoryAppearances([...routes,r],r.id,t.id),[]);
 const next=routes.map(x=>x===r?{...r,trainers:[...r.trainers,{...t,name:'Other'}]}:x);a.deepEqual(R.trainerStoryAppearances(next,r.id,t.id),[]);
});
