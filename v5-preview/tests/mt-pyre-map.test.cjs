const test=require('node:test'),assert=require('node:assert/strict'),M=require('../v5-built-in-area-maps.js');
const route=require('../routes/hoenn-mt-pyre.json'),id=route.id;
test('Mt. Pyre map resolves only the canonical area and defaults to first indoor floor',()=>{
 assert.equal(M.available(id,null,route),true);assert.equal(M.available(id),false);
 assert.equal(M.available(id,null,{id:'hoenn:route-122'}),false);
 assert.equal(M.activeRoom(id,'invalid',null,route).id,'pyre-1f');
 assert.equal(M.room(id,'summit',null,route),null);
 assert.equal(M.render(id,{},null,{id:'hoenn:route-122'}),'');
});
test('Six indoor floors retain independent reference panel sizes, markings and item scope',()=>{
 const expectedHoles=[0,1,2,2,2,1];
 for(let i=1;i<=6;i++){
  const selected='pyre-'+i+'f',v=M.activeRoom(id,selected,null,route),p=route.visualMapEvidence.panelDetails[i-1];
  const h=M.render(id,{selected},null,route),plain=M.render(id,{selected,landmarks:false},null,route);
  assert.equal(v.id,selected);assert.equal(v.size*16,p.width);assert.equal(v.size*16,p.height);
  assert.ok(h.includes('viewBox="0 0 '+p.width+' '+p.height+'"'));
  assert.ok(h.includes('object '+p.imageObject));
  assert.ok(h.includes('data-builtin-room="'+selected+'" aria-pressed="true"'));
  assert.equal((h.match(/data-pyre-feature="dark-floor-symbol"/g)||[]).length,expectedHoles[i-1]);
  assert.equal((h.match(/data-pyre-feature="grave-symbol"/g)||[]).length,v.graves.reduce((n,[y,a,b])=>n+b-a+1,0));
  assert.ok(v.graves.every(([y,a,b])=>y>=0&&y<v.size&&a>=0&&b>=a&&b<v.size));
  assert.ok([...v.floor,...v.walls,...v.stairs,...v.doors].every(([x,y,w,h])=>x>=0&&y>=0&&w>0&&h>0&&x+w<=v.size&&y+h<=v.size));
  assert.deepEqual(h.match(/data-pyre-feature[^>]*>/g),plain.match(/data-pyre-feature[^>]*>/g));
  assert.ok(!plain.includes('<ol>'));assert.ok(h.includes('<ol>'));
  assert.ok(h.includes(route.items.find(x=>x.floor===v.name).name));
  assert.doesNotMatch(h,/<img|blob:|Magma Emblem|Rare Candy/);
  assert.match(h,/Exterior and summit are not included/);assert.match(h,/no copied source artwork or tile routing/i);
 }
});
test('Existing maps do not acquire Mt. Pyre features',()=>{
 for(const id of ['unova:anville-town','hoenn:mirage-tower','unova:route-8']){
  assert.doesNotMatch(M.render(id,{},null,{id}),/data-pyre-feature/);
 }
});
