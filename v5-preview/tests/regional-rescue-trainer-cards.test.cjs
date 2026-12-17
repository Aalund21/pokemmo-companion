'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createReferenceIndex}=require('../beta-npc-references.cjs');
test('Johto and Hoenn rescues show battle context without claiming gifts or exact map links',()=>{
 const read=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 for(const [area,region,boss,pattern,group,count] of [
  ['Slowpoke Well','Johto','proton',/Kurt.*Grunts.*Bugsy/,/:grunt-[123]$/,3],
  ['Weather Institute','Hoenn','aqua-admin-shelly',/Shelly upstairs.*Castform gift.*not a battle payout/,/:team-aqua-grunt-/,5],
 ]){
  const ref=read(area,region), leaders=ref.trainers.filter(t=>t.id.endsWith(':'+boss));
  assert.equal(leaders.length,1);
  assert.match(leaders[0].location,pattern);
  assert.match(leaders[0].source,/187806/);
  const grunts=ref.trainers.filter(t=>group.test(t.id));
  assert.equal(grunts.length,count);
  assert.ok(grunts.every(t=>/first-story|story rescue/.test(t.location)));
  assert.ok(grunts.every(t=>!Object.values(ref.scriptLinks).includes(t.id)));
  if(region==='Hoenn')assert.ok(ref.gifts.some(g=>g.name==='Castform'));
 }
});
