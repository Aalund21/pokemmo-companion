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
 new Function('V5LeagueReference','V5Routes','V','renderers','esc','card','L',src)(R,[{id:h.place.approachAreaId},{id:u.areas.castle}],()=>state,renderers,String,(t,b)=>t+b,(url,t)=>t);
 const out=renderers['Route library']();a.ok(out.startsWith('<base>'));a.ok(out.includes('Wallace'));a.ok(out.includes('Team not reviewed'));a.equal(JSON.stringify(state),before);
 state.ui.routeLibraryV5.id=u.areas.castle;const castle=renderers['Route library']();a.ok(castle.includes('Team Plasma Grunt'));a.ok(castle.includes('Temporary Zekrom'));a.equal(renderers.Playthrough(),'<run>');
});
