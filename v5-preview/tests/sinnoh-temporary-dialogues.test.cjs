'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),V=require('../v5-incremental-map-viewer.js'),{cases,fixture}=require('./sinnoh-temporary-dialogues-fixtures.cjs');
for(const c of cases){
 test(c.area+' shows the original story participants only during the exact active dialogue or release switch',()=>{
  const f=fixture(c),get=(g=f.goal)=>V.regionalDialogueSceneActors(f.directory,c.region||'Sinnoh',c.section,f.section,g,f.matcher,f.placements);
  const scene=get();assert(scene);assert.deepEqual(scene.active.map(m=>m.key),c.activeKeys||c.keys.slice(0,3));
  assert.match(scene.note,c.note?new RegExp(c.note):c.section==='40'?/Dawn or Lucas/:/no separate catches/);
  const inactive=get({...f.goal,id:'later'});assert.deepEqual(inactive.active,[]);assert.equal(inactive.all.length,3);
  assert.equal(V.regionalDialogueSceneActors(f.directory,'Johto',c.section,f.section,f.goal,f.matcher,f.placements),null);
  const m=f.section.markers[c.staleIndex??1];f.section.markers.push({...m});assert.deepEqual(get().active,[]);f.section.markers.pop();
  const old=m.graphics;m.graphics=999;assert.deepEqual(get().active,[]);m.graphics=old;
  f.section.complete_terrain=false;assert.equal(get(),null);
 });
}
