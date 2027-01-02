const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-league-reference.js'),h=require('../reference/hoenn-first-story-league.json'),u=require('../reference/unova-first-story-league.json');
test('browser reference mirrors exact existing first-story packs and only exact applicable areas',()=>{
 for(const id of [h.place.approachAreaId,h.place.throughAreaId])a.deepEqual(R.lookup(id),h);
 for(const id of Object.values(u.areas))a.deepEqual(R.lookup(id),u);
 a.equal(R.lookup('hoenn:pokemon-league'),null);a.equal(R.lookup('kanto:indigo-plateau'),null);a.equal(R.lookup('unova:route-1'),null);
});
test('returned packs do not mutate source reference or turn on runtime credits',()=>{
 const q=R.lookup(u.areas.castle);q.runtimeEnabled=true;q.castleStory[0].credit.permanentOwned=true;
 a.equal(R.lookup(u.areas.castle).runtimeEnabled,false);a.equal(R.lookup(u.areas.castle).castleStory[0].credit.permanentOwned,false);
 a.equal(R.lookup(h.place.approachAreaId).progression.runtimePolicy,'reference-only-until-reviewed');
});
test('read-only wrapper renders without active run and preserves existing output',()=>{
 const fs=require('node:fs'),path=require('node:path'),src=fs.readFileSync(path.join(__dirname,'../v5-league-reference-ui.js'),'utf8'),state={ui:{routeLibraryV5:{id:h.place.approachAreaId}},drafts:{}},before=JSON.stringify(state),renderers={'Route library':()=>'<base>','Playthrough':()=>'<run>'};
 new Function('V5LeagueReference','V5Routes','V','renderers','esc','card','L','document',src)(R,[{id:h.place.approachAreaId},{id:u.areas.castle}],()=>state,renderers,String,(t,b)=>t+b,(url,t)=>t,{addEventListener(){}});
 const out=renderers['Route library']();a.ok(out.startsWith('<base>'));a.ok(out.includes('Wallace'));a.ok(out.includes('Team not reviewed'));a.equal(JSON.stringify(state),before);
 state.ui.routeLibraryV5.id=u.areas.castle;const castle=renderers['Route library']();a.ok(castle.includes('Team Plasma Grunt'));a.ok(castle.includes('Temporary Zekrom'));a.equal(renderers.Playthrough(),'<run>');
});

test('navigation only links unique canonical areas and exact first-story trainer IDs',()=>{
 const route=(id,trainers=[])=>({id,name:id,trainers}),tr=id=>({id,name:id}),league=route(u.areas.league,u.eliteFour.npcIds.map(tr)),castle=route(u.areas.castle,u.castleStory.filter(x=>x.npcId).map(x=>tr(x.npcId))),approach=route(u.areas.approach);
 const rs=[league,castle,approach],rows=R.navigation(u.areas.castle,rs);
 a.equal(rows.filter(x=>x.kind==='area').length,3);a.equal(rows.filter(x=>x.kind==='trainer').length,6);
 a.ok(rows.some(x=>x.current&&x.areaId===castle.id));
 a.equal(rows.find(x=>x.trainerId===castle.trainers[0].id).key,JSON.stringify([castle.id,'trainers',castle.trainers[0].id]));
 a.equal(R.navigation('unova:route-1',rs).length,0);
 a.equal(R.navigation(castle.id,[...rs,castle]).length,0);
 const dup={...league,trainers:[...league.trainers,league.trainers[0]]};a.equal(R.navigation(castle.id,[dup,castle,approach]).filter(x=>x.kind==='trainer').length,5);
 const unresolved={...castle,trainers:castle.trainers.map(t=>({...t,stageUnresolved:true}))};a.equal(R.navigation(league.id,[league,unresolved,approach]).filter(x=>x.kind==='trainer').length,4);
 const hoenn=[route(h.place.approachAreaId),route(h.place.throughAreaId),route('hoenn:pokemon-league',[tr('wallace')])];a.equal(R.navigation(h.place.approachAreaId,hoenn).length,2);a.ok(R.navigation(h.place.approachAreaId,hoenn).every(x=>x.kind==='area'));
});
test('navigation click validates current context before opening exact existing reference',()=>{
 const fs=require('node:fs'),path=require('node:path'),src=fs.readFileSync(path.join(__dirname,'../v5-league-reference-ui.js'),'utf8'),r={id:u.areas.league,name:'League',trainers:u.eliteFour.npcIds.map(id=>({id,name:id}))},c={id:u.areas.castle,name:'Castle',trainers:[]},state={ui:{routeLibraryV5:{id:r.id}},drafts:{}},renderers={'Route library':()=>''},calls=[];let listener;
 new Function('V5LeagueReference','V5Routes','V','renderers','esc','card','L','document','window','sub',src)(R,[r,c],()=>state,renderers,String,(t,b)=>t+b,(url,t)=>t,{addEventListener(_,fn){listener=fn}},{v5OpenAreaReference:id=>calls.push(id),v5OpenAreaCheckpoint:key=>calls.push(key)},'Route library');
 const click=target=>listener({target:{closest:()=>({dataset:{leagueReferenceLink:JSON.stringify(target)}})}});
 click(['area',c.id,null]);click(['trainer',r.id,r.trainers[0].id]);click(['area','unova:route-1',null]);click(['trainer',c.id,r.trainers[0].id]);click(['area',r.id,null]);
 a.deepEqual(calls,[c.id,JSON.stringify([r.id,'trainers',r.trainers[0].id])]);
 state.ui.routeLibraryV5.id='unova:route-1';click(['area',c.id,null]);a.equal(calls.length,2);
});
test('League reference generator preserves runtime and emits exact reviewed source packs',()=>{
 const fs=require('node:fs'),{render,sourcePacks}=require('../tools/sync-league-reference.cjs'),text=fs.readFileSync(require.resolve('../v5-league-reference.js'),'utf8'),packs=sourcePacks();
 a.equal(render(text,packs),text);a.deepEqual(packs,{hoenn:h,unova:u});
 a.equal(JSON.stringify(R.lookup(h.place.approachAreaId)),JSON.stringify(h));
 a.equal(JSON.stringify(R.lookup(u.areas.castle)),JSON.stringify(u));
 a.throws(()=>render(text.replace('// BEGIN GENERATED LEAGUE PACKS','// missing'),packs),/one generated/);
 a.ok(Math.max(...text.split('\n').map(l=>l.length))<2000);
});
