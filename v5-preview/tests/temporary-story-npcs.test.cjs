'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),Q=require('../v5-map-npc-card.js'),U=require('./unova-room-appearance-fixtures.cjs'),R=require('./regional-room-appearance-fixtures.cjs');
test('all five regions can render temporary scene figures only on exact original source cells',()=>{
 let unova=0;for(const row of U.groups){const f=U.fixture(row),actors=Q.unovaRoomAppearanceActors(f.goal,f.proof,[f.other,f.view],f.view,'v122'),placements=Q.temporaryStoryActorPlacements(actors,f.view,'Unova');
 for(const p of placements){assert(actors.includes(p.actor));assert.equal(p.x,p.actor.x*32);assert.equal(p.y,p.actor.y*32)}unova+=placements.length;}
 assert(unova>0);
 const regions=new Set();let regional=0;
 for(const row of R.cases){const f=R.fixture(row),actors=Q.regionalRoomAppearanceActors(f.goal,f.proof,f.id,f.s,f.unit),placements=Q.temporaryStoryActorPlacements(actors,f.s,f.region,f.unit);
 for(const p of placements){assert(actors.includes(p.actor));assert.equal(p.x,p.actor.x-f.s.bounds[0]*f.unit+.5);assert.equal(p.y,p.actor.z-f.s.bounds[1]*f.unit+.5)}
 if(placements.length)regions.add(f.region);regional+=placements.length;
 }
 assert.deepEqual([...regions].sort(),['Hoenn','Johto','Kanto','Sinnoh']);console.log('Exact original-scene sprite staging references (not PokeMMO verified positions)',unova,regional);
});
test('ambiguous, absent, out-of-bounds or invalid sprite staging stays appearance-only',()=>{
 const f=U.fixture(U.groups[0]),actors=Q.unovaRoomAppearanceActors(f.goal,f.proof,[f.other,f.view],f.view,'v122'),m=actors[0];assert(m);assert(Q.temporaryStoryActorPlacements([m],f.view,'Unova').length);
 assert.equal(Q.temporaryStoryActorPlacements([m],f.other,'Unova').length,0);
 for(const bad of [{...m,sprite:-1},{...m,sw:0},{...m,x:-1},{...m,x:.1234}]){
  const v={...f.view,markers:f.view.markers.map(n=>n===m?bad:n)};
  assert.equal(Q.temporaryStoryActorPlacements([bad],v,'Unova').length,0);
 }
 assert.equal(Q.temporaryStoryActorPlacements([m],{...f.view,markers:[...f.view.markers,{...m,key:'competing',type:'actor'}]},'Unova').length,0);
 assert.equal(Q.temporaryStoryActorPlacements([m],{...f.view,markers:[...f.view.markers,m]},'Unova').length,0);
 const regional=R.fixture(R.cases[0]),r=Q.regionalRoomAppearanceActors(regional.goal,regional.proof,regional.id,regional.s,regional.unit)[0];assert(r);
 assert.equal(Q.temporaryStoryActorPlacements([r],{...regional.s,complete_terrain:false},regional.region,regional.unit).length,0);
 assert.equal(Q.temporaryStoryActorPlacements([r],{...regional.s,cells:[]},regional.region,regional.unit).length,0);
});
